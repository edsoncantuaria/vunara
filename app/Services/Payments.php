<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Real providers chosen by env: Mercado Pago, Stripe or Pix (BR Code
 * generated locally, settled by the PSP signed webhook). No stub default:
 * without credentials the charge fails visibly.
 */
class Payments
{
    public static function provider(): string
    {
        return config('vunara.payment_provider', 'pix');
    }

    public static function isConfigured(): bool
    {
        return match (self::provider()) {
            'pix' => (bool) config('vunara.pix.key'),
            'stripe' => (bool) config('vunara.stripe.secret_key'),
            'mercadopago' => (bool) config('vunara.mercadopago.access_token'),
            default => false,
        };
    }

    /** Start a charge for $amountCents (full or partial) on the invoice. */
    public static function charge(Invoice $invoice, int $amountCents, int $installments): array
    {
        $installments = max(1, min(12, $installments));
        $invoice->installments = $installments;
        $provider = self::provider();
        $invoice->provider = $provider;

        if ($provider === 'pix') {
            if (! config('vunara.pix.key')) {
                throw new RuntimeException('PIX_KEY não configurada no servidor.');
            }
            $invoice->pix_payload = self::pixPayload($amountCents, 'VUNARA'.$invoice->id);
            $invoice->provider_ref = 'VUNARA'.$invoice->id;
            $invoice->save();

            return ['provider' => 'pix', 'pix_payload' => $invoice->pix_payload];
        }
        if ($provider === 'stripe') {
            $key = config('vunara.stripe.secret_key');
            if (! $key) {
                throw new RuntimeException('STRIPE_SECRET_KEY não configurada no servidor.');
            }
            $res = Http::withToken($key)->asForm()->post('https://api.stripe.com/v1/checkout/sessions', [
                'mode' => 'payment',
                'success_url' => url('/app?paid=1'),
                'cancel_url' => url('/app'),
                'client_reference_id' => (string) $invoice->id,
                'line_items[0][price_data][currency]' => 'brl',
                'line_items[0][price_data][unit_amount]' => $amountCents,
                'line_items[0][price_data][product_data][name]' => $invoice->description,
                'line_items[0][quantity]' => 1,
                'payment_method_options[card][installments][enabled]' => 'true',
            ]);
            if (! $res->successful()) {
                throw new RuntimeException('Stripe recusou a cobrança: '.$res->json('error.message', $res->status()));
            }
            $invoice->provider_ref = $res->json('id');
            $invoice->save();

            return ['provider' => 'stripe', 'checkout_url' => $res->json('url')];
        }
        if ($provider === 'mercadopago') {
            $token = config('vunara.mercadopago.access_token');
            if (! $token) {
                throw new RuntimeException('MERCADOPAGO_ACCESS_TOKEN não configurado no servidor.');
            }
            $res = Http::withToken($token)->post('https://api.mercadopago.com/checkout/preferences', [
                'items' => [['title' => $invoice->description, 'quantity' => 1, 'unit_price' => $amountCents / 100, 'currency_id' => 'BRL']],
                'external_reference' => (string) $invoice->id,
                'payment_methods' => ['installments' => $installments],
                'back_urls' => ['success' => url('/app?paid=1')],
            ]);
            if (! $res->successful()) {
                throw new RuntimeException('Mercado Pago recusou a cobrança: '.$res->status());
            }
            $invoice->provider_ref = $res->json('id');
            $invoice->save();

            return ['provider' => 'mercadopago', 'checkout_url' => $res->json('init_point')];
        }
        throw new RuntimeException('PAYMENT_PROVIDER desconhecido: '.$provider);
    }

    /** Settle money received (webhook or manual confirmation at the desk). */
    public static function settle(Invoice $invoice, int $amountCents, string $method, ?string $ref = null): Payment
    {
        return DB::transaction(function () use ($invoice, $amountCents, $method, $ref) {
            $invoice = Invoice::lockForUpdate()->findOrFail($invoice->id);
            if ($ref) {
                $existing = Payment::where('invoice_id', $invoice->id)->where('provider_ref', $ref)->first();
                if ($existing) {
                    return $existing;
                }
            }
            if ($invoice->status === 'cancelled') {
                throw new RuntimeException('Fatura cancelada não aceita novos pagamentos.');
            }
            $amount = min($amountCents, $invoice->balanceCents());
            $payment = Payment::create([
                'invoice_id' => $invoice->id, 'amount_cents' => $amount,
                'method' => $method, 'provider' => $invoice->provider, 'provider_ref' => $ref,
            ]);
            $invoice->paid_cents += $amount;
            $invoice->refreshStatus();
            $invoice->save();

            return $payment;
        });
    }

    /** Pix copia-e-cola (EMV BR Code) with CRC16. */
    public static function pixPayload(int $amountCents, string $txid): string
    {
        $field = fn (string $id, string $value) => $id.str_pad((string) strlen($value), 2, '0', STR_PAD_LEFT).$value;
        $merchant = $field('00', 'br.gov.bcb.pix').$field('01', (string) config('vunara.pix.key'));
        $payload = $field('00', '01').$field('26', $merchant)
            .$field('52', '0000').$field('53', '986')
            .$field('54', number_format($amountCents / 100, 2, '.', ''))
            .$field('58', 'BR')
            .$field('59', substr((string) config('vunara.pix.receiver_name', 'VUNARA'), 0, 25))
            .$field('60', substr((string) config('vunara.pix.receiver_city', 'SAO PAULO'), 0, 15))
            .$field('62', $field('05', substr($txid, 0, 25)))
            .'6304';
        $crc = 0xFFFF;
        foreach (str_split($payload) as $char) {
            $crc ^= ord($char) << 8;
            for ($i = 0; $i < 8; $i++) {
                $crc = ($crc & 0x8000) ? (($crc << 1) ^ 0x1021) : ($crc << 1);
                $crc &= 0xFFFF;
            }
        }

        return $payload.strtoupper(str_pad(dechex($crc), 4, '0', STR_PAD_LEFT));
    }
}

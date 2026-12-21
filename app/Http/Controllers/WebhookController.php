<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Services\Payments;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

/** Provider webhooks: signature verified before any money settles. */
class WebhookController extends Controller
{
    public function pix(Request $request)
    {
        $secret = config('vunara.pix.webhook_secret');
        if (! $secret || ! hash_equals(hash_hmac('sha256', $request->getContent(), $secret), (string) $request->header('X-Vunara-Signature'))) {
            return response()->json(['error' => 'assinatura inválida'], 401);
        }
        $invoice = Invoice::where('provider_ref', $request->input('txid'))->first();
        if (! $invoice) {
            return response()->json(['error' => 'fatura não encontrada'], 404);
        }
        Payments::settle($invoice, (int) round(((float) $request->input('valor')) * 100), 'pix', $request->input('endToEndId'));

        return response()->json(['ok' => true]);
    }

    public function stripe(Request $request)
    {
        $secret = config('vunara.stripe.webhook_secret');
        $header = (string) $request->header('Stripe-Signature');
        $parts = collect(explode(',', $header))->mapWithKeys(function ($p) {
            [$k, $v] = array_pad(explode('=', $p, 2), 2, '');

            return [$k => $v];
        });
        $expected = hash_hmac('sha256', ($parts['t'] ?? '').'.'.$request->getContent(), (string) $secret);
        if (! $secret || ! hash_equals($expected, (string) ($parts['v1'] ?? ''))) {
            return response()->json(['error' => 'assinatura inválida'], 401);
        }
        if ($request->input('type') === 'checkout.session.completed') {
            $session = $request->input('data.object');
            $invoice = Invoice::find($session['client_reference_id'] ?? null);
            if ($invoice) {
                Payments::settle($invoice, (int) ($session['amount_total'] ?? 0), 'cartao', $session['id'] ?? null);
            }
        }

        return response()->json(['ok' => true]);
    }

    public function mercadopago(Request $request)
    {
        $secret = config('vunara.mercadopago.webhook_secret');
        $dataId = (string) $request->input('data.id');
        $manifest = 'id:'.$dataId.';request-id:'.$request->header('x-request-id').';ts:'.explode(',', (string) $request->header('x-signature'))[0].';';
        // x-signature arrives as "ts=...,v1=..."; rebuild the signed manifest.
        $sig = collect(explode(',', (string) $request->header('x-signature')))->mapWithKeys(function ($p) {
            [$k, $v] = array_pad(explode('=', trim($p), 2), 2, '');

            return [$k => $v];
        });
        $manifest = 'id:'.$dataId.';request-id:'.$request->header('x-request-id').';ts:'.($sig['ts'] ?? '').';';
        if (! $secret || ! hash_equals(hash_hmac('sha256', $manifest, $secret), (string) ($sig['v1'] ?? ''))) {
            return response()->json(['error' => 'assinatura inválida'], 401);
        }
        $token = config('vunara.mercadopago.access_token');
        if ($token && $dataId) {
            $payment = Http::withToken($token)->get('https://api.mercadopago.com/v1/payments/'.$dataId)->json();
            if (($payment['status'] ?? null) === 'approved') {
                $invoice = Invoice::find($payment['external_reference'] ?? null);
                if ($invoice) {
                    Payments::settle($invoice, (int) round(((float) $payment['transaction_amount']) * 100), 'mercadopago', $dataId);
                }
            }
        }

        return response()->json(['ok' => true]);
    }
}

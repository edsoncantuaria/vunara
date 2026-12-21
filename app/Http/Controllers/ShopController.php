<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\Product;
use App\Models\Sale;
use App\Models\Tutor;
use App\Services\Payments;
use App\Services\PhotoUpload;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ShopController extends Controller
{
    public function storeProduct(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:120', 'sku' => 'nullable|string|max:60',
            'price_cents' => 'required|integer|min:0', 'stock' => 'required|integer|min:0',
            'photo' => 'nullable|file|max:5120',
        ]);
        if ($request->hasFile('photo')) {
            $data['photo'] = PhotoUpload::store($request->file('photo'), 'products');
        }
        Product::create([...$data, 'clinic_id' => $request->user()->clinic_id]);

        return back()->with('status', 'Produto cadastrado no pet shop.');
    }

    public function updateProduct(Request $request, Product $product)
    {
        abort_unless($product->clinic_id === $request->user()->clinic_id, 403);
        $data = $request->validate([
            'name' => 'required|string|max:120', 'sku' => 'nullable|string|max:60',
            'price_cents' => 'required|integer|min:0', 'stock' => 'required|integer|min:0',
            'photo' => 'nullable|file|max:5120',
        ]);
        if ($request->hasFile('photo')) {
            $data['photo'] = PhotoUpload::store($request->file('photo'), 'products');
        } else {
            unset($data['photo']);
        }
        $product->update($data);

        return back()->with('status', 'Produto atualizado.');
    }

    public function sale(Request $request)
    {
        $data = $request->validate([
            'tutor_id' => 'nullable|integer',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|integer',
            'items.*.qty' => 'required|integer|min:1|max:999',
        ]);
        $clinicId = $request->user()->clinic_id;
        if (! empty($data['tutor_id'])) {
            Tutor::where('clinic_id', $clinicId)->findOrFail($data['tutor_id']);
        }
        $invoice = DB::transaction(function () use ($data, $clinicId) {
            $total = 0;
            $lines = [];
            foreach ($data['items'] as $item) {
                $product = Product::where('clinic_id', $clinicId)->lockForUpdate()->findOrFail($item['product_id']);
                if ($product->stock < $item['qty']) {
                    throw ValidationException::withMessages(['items' => 'Estoque insuficiente de '.$product->name.'.']);
                }
                $product->decrement('stock', $item['qty']);
                $total += $product->price_cents * $item['qty'];
                $lines[] = ['name' => $product->name, 'qty' => $item['qty'], 'price_cents' => $product->price_cents];
            }
            $invoice = Invoice::create([
                'clinic_id' => $clinicId, 'tutor_id' => $data['tutor_id'] ?? null,
                'description' => 'Venda pet shop: '.collect($lines)->map(fn ($l) => $l['qty'].'x '.$l['name'])->implode(', '),
                'amount_cents' => $total,
            ]);
            Sale::create(['clinic_id' => $clinicId, 'invoice_id' => $invoice->id, 'total_cents' => $total, 'items' => $lines]);

            return $invoice;
        });

        return back()->with('status', 'Venda fechada; fatura #'.$invoice->id.' aberta para cobrar.');
    }

    public function storeInvoice(Request $request)
    {
        $data = $request->validate([
            'tutor_id' => 'nullable|integer', 'description' => 'required|string|max:200',
            'amount_cents' => 'required|integer|min:1',
        ]);
        if (! empty($data['tutor_id'])) {
            Tutor::where('clinic_id', $request->user()->clinic_id)->findOrFail($data['tutor_id']);
        }
        Invoice::create([...$data, 'clinic_id' => $request->user()->clinic_id]);

        return back()->with('status', 'Fatura criada.');
    }

    /** Charge full or partial amount, 1–12 installments, via the env provider. */
    public function charge(Request $request, Invoice $invoice)
    {
        abort_unless($invoice->clinic_id === $request->user()->clinic_id, 403);
        if ($invoice->status === 'cancelled') {
            throw ValidationException::withMessages(['amount_cents' => 'Fatura cancelada não pode ser cobrada.']);
        }
        $data = $request->validate([
            'amount_cents' => 'required|integer|min:1', 'installments' => 'required|integer|min:1|max:12',
        ]);
        if ($data['amount_cents'] > $invoice->balanceCents()) {
            throw ValidationException::withMessages(['amount_cents' => 'O valor passa do saldo aberto da fatura.']);
        }
        try {
            $result = Payments::charge($invoice, $data['amount_cents'], $data['installments']);
        } catch (\RuntimeException $e) {
            throw ValidationException::withMessages(['amount_cents' => $e->getMessage()]);
        }

        return back()->with('status', 'Cobrança gerada via '.Payments::provider().'.')
            ->with('checkout_url', $result['checkout_url'] ?? null);
    }

    /** Confirm money received at the desk (cash, Pix in the clinic account). */
    public function confirm(Request $request, Invoice $invoice)
    {
        abort_unless($invoice->clinic_id === $request->user()->clinic_id, 403);
        if ($invoice->status === 'cancelled') {
            throw ValidationException::withMessages(['amount_cents' => 'Fatura cancelada não aceita novos recebimentos.']);
        }
        $data = $request->validate([
            'amount_cents' => 'required|integer|min:1',
            'method' => 'required|in:dinheiro,pix,cartao,transferencia',
        ]);
        if ($data['amount_cents'] > $invoice->balanceCents()) {
            throw ValidationException::withMessages(['amount_cents' => 'O valor passa do saldo aberto da fatura.']);
        }
        Payments::settle($invoice, $data['amount_cents'], $data['method']);

        return back()->with('status', 'Recebimento confirmado; recibo disponível na fatura.');
    }

    /** Cancel open or partial invoice while preserving payment history and receipts. */
    public function cancelInvoice(Request $request, Invoice $invoice)
    {
        abort_unless($invoice->clinic_id === $request->user()->clinic_id, 403);
        if ($invoice->status === 'paid') {
            throw ValidationException::withMessages(['invoice' => 'Fatura já quitada não pode ser cancelada.']);
        }
        if ($invoice->status === 'cancelled') {
            throw ValidationException::withMessages(['invoice' => 'Fatura já está cancelada.']);
        }
        $hadPaid = $invoice->paid_cents > 0;
        $invoice->update(['status' => 'cancelled']);

        return back()->with('status', $hadPaid
            ? 'Fatura #'.$invoice->id.' cancelada; valores já pagos e recibo foram preservados.'
            : 'Fatura #'.$invoice->id.' cancelada.');
    }
}

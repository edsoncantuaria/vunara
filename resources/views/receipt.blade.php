<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Recibo #{{ $invoice->id }} — Vunara</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;color:#1E1C2E;background:#FAFAFC;margin:40px auto;max-width:720px;padding:0 20px;line-height:1.5}
  h1{color:#1E1C2E;font-size:20px;font-weight:600;border-bottom:2px solid #2E2A5A;padding-bottom:10px;margin:0 0 12px}
  .meta{color:#55526B;font-size:14px;margin:0 0 20px}
  .badge{display:inline-block;padding:2px 8px;border-radius:4px;font-size:12px;font-weight:600;margin-left:8px;vertical-align:middle}
  .badge-paid{background:#E8F5EE;color:#156A43}
  .badge-partial{background:#FEF3E2;color:#92510A}
  .badge-cancelled{background:#FDECEC;color:#B42318}
  .badge-open{background:#EEF0FA;color:#4338CA}
  table{width:100%;border-collapse:collapse;margin-top:16px}
  td,th{border-bottom:1px solid #D5D7E4;padding:10px 8px;text-align:left;font-size:14px}
  th{color:#55526B;font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:.04em}
  .num{text-align:right;font-variant-numeric:tabular-nums}
  .btn-print{margin-top:24px;padding:10px 18px;border:1px solid #4338CA;background:#4338CA;color:#fff;border-radius:6px;font-weight:600;cursor:pointer}
  @media print{.btn-print{display:none}body{background:#fff;margin:20px}}
</style></head>
<body>
@php
  $statusLabels = ['open' => 'Aberta', 'partial' => 'Parcial', 'paid' => 'Paga', 'cancelled' => 'Cancelada'];
@endphp
<h1>
  {{ $clinic->name }} — recibo #{{ $invoice->id }}
  <span class="badge badge-{{ $invoice->status }}">{{ $statusLabels[$invoice->status] ?? $invoice->status }}</span>
</h1>
<p class="meta">{{ $invoice->description }}<br>Tutor: {{ $invoice->tutor?->name ?? '—' }} · Emitido em {{ $invoice->created_at->format('d/m/Y') }}</p>
<table>
  <thead><tr><th>Pagamento</th><th>Forma</th><th class="num">Valor</th></tr></thead>
  <tbody>
    @forelse($invoice->payments as $payment)
    <tr><td>{{ $payment->created_at->format('d/m/Y') }}</td><td>{{ $payment->method }}</td><td class="num">R$ {{ number_format($payment->amount_cents/100,2,',','.') }}</td></tr>
    @empty
    <tr><td colspan="3" style="color:#55526B">Nenhum pagamento confirmado até o momento.</td></tr>
    @endforelse
    <tr><td colspan="2"><strong>Total da fatura</strong></td><td class="num"><strong>R$ {{ number_format($invoice->amount_cents/100,2,',','.') }}</strong></td></tr>
    <tr><td colspan="2">Recebido</td><td class="num">R$ {{ number_format($invoice->paid_cents/100,2,',','.') }}</td></tr>
    <tr><td colspan="2">{{ $invoice->status === 'cancelled' ? 'Saldo encerrado (cancelada)' : 'Saldo restante' }}</td><td class="num">R$ {{ number_format($invoice->balanceCents()/100,2,',','.') }}</td></tr>
  </tbody>
</table>
<button type="button" class="btn-print" onclick="window.print()">Imprimir</button>
</body></html>

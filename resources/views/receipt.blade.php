<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Recibo #{{ $invoice->id }}</title>
<style>body{font-family:Georgia,serif;color:#1B1B1A;margin:40px;max-width:720px}h1{color:#1B1B1A;font-size:22px;border-bottom:1px solid #1B1B1A;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:20px}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left}.num{text-align:right;font-variant-numeric:tabular-nums}@media print{button{display:none}}</style></head>
<body>
<h1>{{ $clinic->name }} — recibo #{{ $invoice->id }}</h1>
<p>{{ $invoice->description }}<br>Tutor: {{ $invoice->tutor?->name ?? '—' }} · Emitido em {{ $invoice->created_at->format('d/m/Y') }}</p>
<table><tr><th>Pagamento</th><th>Forma</th><th class="num">Valor</th></tr>
@foreach($invoice->payments as $payment)
<tr><td>{{ $payment->created_at->format('d/m/Y') }}</td><td>{{ $payment->method }}</td><td class="num">R$ {{ number_format($payment->amount_cents/100,2,',','.') }}</td></tr>
@endforeach
<tr><td colspan="2"><strong>Total da fatura</strong></td><td class="num"><strong>R$ {{ number_format($invoice->amount_cents/100,2,',','.') }}</strong></td></tr>
<tr><td colspan="2">Recebido</td><td class="num">R$ {{ number_format($invoice->paid_cents/100,2,',','.') }}</td></tr>
<tr><td colspan="2">Saldo</td><td class="num">R$ {{ number_format($invoice->balanceCents()/100,2,',','.') }}</td></tr>
</table>
<button onclick="window.print()">Imprimir</button>
</body></html>

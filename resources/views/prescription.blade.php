<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Receita — {{ $record->pet->name }}</title>
<style>body{font-family:Georgia,serif;color:#241417;margin:40px;max-width:720px}h1{color:#6E0F14;font-size:22px;border-bottom:3px solid #6E0F14;padding-bottom:8px}.meta{color:#5a4a4d;font-size:14px}pre{white-space:pre-wrap;font-family:inherit;font-size:16px;line-height:1.6;margin-top:28px}.sign{margin-top:64px;border-top:1px solid #241417;width:280px;padding-top:6px;font-size:14px}@media print{button{display:none}}</style></head>
<body>
<h1>{{ $clinic->name }}</h1>
<p class="meta">Receita veterinária · {{ now()->format('d/m/Y') }}<br>
Paciente: <strong>{{ $record->pet->name }}</strong> ({{ $record->pet->species }}{{ $record->pet->breed ? ', '.$record->pet->breed : '' }}{{ $record->pet->weight_kg ? ', '.$record->pet->weight_kg.' kg' : '' }})<br>
Tutor: {{ $record->pet->tutor->name }}</p>
<pre>{{ $prescription->content }}</pre>
<p class="sign">{{ $record->vet->name }}<br>Médico(a) veterinário(a)</p>
<button onclick="window.print()">Imprimir</button>
</body></html>

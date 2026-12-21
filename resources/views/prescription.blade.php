<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Receita — {{ $record->pet->name }} — Vunara</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;color:#1E1C2E;background:#FAFAFC;margin:40px auto;max-width:720px;padding:0 20px;line-height:1.55}
  h1{color:#1E1C2E;font-size:20px;font-weight:600;border-bottom:2px solid #2E2A5A;padding-bottom:10px;margin:0 0 10px}
  .meta{color:#55526B;font-size:14px;margin:0 0 20px}
  .allergy{display:inline-block;padding:4px 10px;border-radius:4px;background:#FDECEC;color:#B42318;font-size:13px;font-weight:600;margin-top:8px}
  pre{white-space:pre-wrap;font-family:inherit;font-size:15px;line-height:1.65;margin-top:24px;padding:16px;background:#fff;border:1px solid #D5D7E4;border-radius:6px}
  .sign{margin-top:56px;border-top:1px solid #1E1C2E;width:280px;padding-top:8px;font-size:14px}
  .btn-print{margin-top:24px;padding:10px 18px;border:1px solid #4338CA;background:#4338CA;color:#fff;border-radius:6px;font-weight:600;cursor:pointer}
  @media print{.btn-print{display:none}body{background:#fff;margin:20px}}
</style></head>
<body>
<h1>{{ $clinic->name }}</h1>
<p class="meta">Receita veterinária · {{ now()->format('d/m/Y') }}<br>
Paciente: <strong>{{ $record->pet->name }}</strong> ({{ $record->pet->species }}{{ $record->pet->breed ? ', '.$record->pet->breed : '' }}{{ $record->pet->weight_kg ? ', '.$record->pet->weight_kg.' kg' : '' }})<br>
Tutor: {{ $record->pet->tutor->name }}
@if($record->pet->allergies)
<br><span class="allergy">Alergias registradas: {{ $record->pet->allergies }}</span>
@endif
</p>
<pre>{{ $prescription->content }}</pre>
<p class="sign">{{ $record->vet->name }}<br>Médico(a) veterinário(a)</p>
<button type="button" class="btn-print" onclick="window.print()">Imprimir</button>
</body></html>

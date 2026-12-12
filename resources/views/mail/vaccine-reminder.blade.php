<p>Olá, {{ $vaccine->pet->tutor->name }}.</p>
<p>A vacina <strong>{{ $vaccine->name }}</strong> do(a) <strong>{{ $vaccine->pet->name }}</strong>
vence em {{ $vaccine->next_due_at->format('d/m/Y') }}. Quer agendar a aplicação? Responda este e-mail
ou fale com a clínica.</p>
<p>Um abraço,<br>equipe da clínica</p>

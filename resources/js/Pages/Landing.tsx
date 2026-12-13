import { Link } from '@inertiajs/react';
import { Paw } from '../components/ui';

const today = [
  { time: '09:00', pet: 'Thor', what: 'Consulta · otite', who: 'com Rafael Pires' },
  { time: '10:00', pet: 'Mel', what: 'Retorno · check-up', who: 'com Rafael Pires' },
  { time: '11:00', pet: 'Bento', what: 'Banho e tosa', who: 'equipe de estética' },
  { time: '14:00', pet: 'Frida', what: 'Consulta', who: 'com Marina Duarte' },
];

export default function Landing({ user }: { user: { name: string } | null }) {
  return (
    <div className="landing">
      <header className="land-top">
        <a className="logo" href="/"><span className="seal"><Paw /></span>Zunna</a>
        <nav className="land-nav">
          <a href="#como-funciona">Como funciona</a>
          {user
            ? <Link className="btn light" href="/app">Abrir minha clínica</Link>
            : (<><Link href="/login">Entrar</Link>
              <Link className="btn light" href="/register">Criar minha clínica</Link></>)}
        </nav>
      </header>

      <section className="land-hero">
        <h1>Eu cuido dos pets. A Zunna cuida do resto.</h1>
        <p>Agenda, prontuário com receita imprimível, vacinas com lembrete por e-mail, internação por baia,
          banho e tosa, pet shop com estoque e cobrança em Pix, cartão ou Mercado Pago — a clínica inteira
          num prontuário só, com aba para cada parte do meu dia.</p>
        <div className="land-cta">
          <Link className="btn light" href="/register">Começar agora</Link>
          <Link className="btn ghost" href="/login" style={{ color: '#F2F0EC', borderColor: 'rgba(242,240,236,.5)' }}>Já tenho conta</Link>
        </div>

        <div className="record-sheet" aria-label="Prévia da agenda do dia (dados fictícios)">
          <div className="record-tab"><Paw size={26} /><span className="tab-word">Prontuário · hoje</span></div>
          <div className="record-body">
            <h2>Minha agenda de hoje</h2>
            <p className="record-meta">Prévia com dados fictícios da Clínica Horizonte Vet.</p>
            <div className="agenda-strip">
              {today.map((s) => (
                <div className="agenda-cell" key={s.time + s.pet}>
                  <time>{s.time}</time><strong>{s.pet}</strong>
                  <span>{s.what}<br />{s.who}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="land-points" id="como-funciona">
        <div><h3>Prontuário de verdade</h3>
          <p>Cada pet tem foto, raça, peso e alergias no cadastro. Eu registro a evolução, emito a receita
            imprimível e anexo exames no mesmo lugar.</p></div>
        <div><h3>Vacina sem esquecer</h3>
          <p>Registro a aplicação e a próxima dose; perto do vencimento, a Zunna lembra o tutor por e-mail,
            pela fila de envio da clínica.</p></div>
        <div><h3>Pet shop e cobrança juntos</h3>
          <p>Vendo no balcão com baixa de estoque e cobro a fatura inteira ou uma parte agora, em 1 a 12x,
            com recibo para o tutor.</p></div>
        <div><h3>Equipe com papel certo</h3>
          <p>Recepção agenda e vende; veterinário escreve no prontuário; eu, dono, vejo relatórios e
            configuro a clínica. Cada um no seu acesso.</p></div>
      </section>

      <footer className="land-foot">Zunna — gestão para clínica veterinária e pet shop. Interface em português, inglês e espanhol.</footer>
    </div>
  );
}

import { Link } from '@inertiajs/react';
import {
  AlertTriangle, ArrowRight, Calendar, Check, ChevronDown, FileText,
  Printer, Receipt, ShieldCheck, Stethoscope, Syringe,
} from 'lucide-react';
import { useState } from 'react';
import { BrandSeal } from '../components/ui';
import { LanguagePicker } from '../components/LanguagePicker';
import { money, t, type Locale } from '../i18n';

type StepId = 'agenda' | 'prontuario' | 'concluir' | 'cobranca' | 'recibo';

interface StepDef {
  id: StepId;
  label: Record<Locale, string>;
}

const STEPS: StepDef[] = [
  { id: 'agenda', label: { 'pt-BR': 'Agendar consulta', en: 'Book visit', es: 'Agendar cita' } },
  { id: 'prontuario', label: { 'pt-BR': 'Prontuário e vacina', en: 'Record & vaccine', es: 'Historia y vacuna' } },
  { id: 'concluir', label: { 'pt-BR': 'Evolução e receita', en: 'Notes & Rx', es: 'Evolución y receta' } },
  { id: 'cobranca', label: { 'pt-BR': 'Cobrança parcial', en: 'Partial billing', es: 'Cobro parcial' } },
  { id: 'recibo', label: { 'pt-BR': 'Recibo do pago', en: 'Paid receipt', es: 'Recibo de pago' } },
];

const CAPABILITIES: Record<Locale, { tag: string; title: string; text: string }[]> = {
  'pt-BR': [
    {
      tag: 'Agenda',
      title: 'Linha do tempo por veterinário com trava de choque',
      text: 'Consultas, retornos, cirurgias e banho e tosa organizados por profissional. Horários sobrepostos para o mesmo veterinário são recusados na reserva e na remarcação.',
    },
    {
      tag: 'Prontuário',
      title: 'Alergias visíveis, evolução clínica, receita e exames',
      text: 'Cada pet mantém foto, raça, peso e alergias em destaque. Evoluções geram receitas imprimíveis e exames em PDF ou imagem validados por MIME real.',
    },
    {
      tag: 'Vacinas e internação',
      title: 'Lembrete por e-mail em fila e controle por baia',
      text: 'Vacinas próximas do vencimento disparam lembretes diários na fila de e-mail da clínica. Na internação, baias ocupadas impedem dupla alocação até a alta.',
    },
    {
      tag: 'Pet shop e cobrança',
      title: 'Estoque transacional e fatura total ou parcial em 1–12x',
      text: 'Vendas no balcão dão baixa no estoque dentro de transação e abrem a fatura. Cobrança via Pix BR Code, Stripe ou Mercado Pago com webhook assinado, além de confirmação manual.',
    },
  ],
  en: [
    {
      tag: 'Schedule',
      title: 'Per-veterinarian timeline with conflict lock',
      text: 'Visits, follow-ups, surgeries and bath & grooming arranged by veterinarian. Overlapping times for the same professional are blocked on booking and rescheduling.',
    },
    {
      tag: 'Records',
      title: 'Visible allergies, clinical notes, prescriptions and exams',
      text: 'Every pet keeps photo, breed, weight and allergies prominent. Progress notes generate printable prescriptions and PDF/image exams validated by real MIME type.',
    },
    {
      tag: 'Vaccines & kennels',
      title: 'Queued email reminders and bay occupancy lock',
      text: 'Upcoming vaccines dispatch daily email reminders through the clinic queue. Occupied kennels block double booking until discharge.',
    },
    {
      tag: 'Pet shop & billing',
      title: 'Transactional stock and full or partial 1–12x billing',
      text: 'Counter sales decrement inventory in a database transaction and open the invoice. Charge via Pix BR Code, Stripe or Mercado Pago with signed webhooks or manual confirmation.',
    },
  ],
  es: [
    {
      tag: 'Agenda',
      title: 'Línea de tiempo por veterinario con bloqueo de choques',
      text: 'Consultas, controles, cirugías y baño y peluquería por profesional. Horarios superpuestos para el mismo veterinario se bloquean al agendar y reprogramar.',
    },
    {
      tag: 'Historia clínica',
      title: 'Alergias visibles, evolución, receta imprimible y exámenes',
      text: 'Cada mascota guarda foto, raza, peso y alergias destacadas. Las evoluciones generan recetas imprimibles y exámenes PDF o imagen validados por MIME real.',
    },
    {
      tag: 'Vacunas e internación',
      title: 'Recordatorio por correo en cola y control de jaulas',
      text: 'Las vacunas próximas a vencer disparan recordatorios diarios por cola de correo. Las jaulas ocupadas bloquean doble asignación hasta el alta.',
    },
    {
      tag: 'Tienda y cobros',
      title: 'Stock transaccional y factura total o parcial en 1–12 cuotas',
      text: 'Las ventas en mostrador descuentan stock en transacción y abren la factura. Cobro por Pix BR Code, Stripe o Mercado Pago con webhook firmado o confirmación manual.',
    },
  ],
};

const LIMITS: Record<Locale, { title: string; text: string }[]> = {
  'pt-BR': [
    {
      title: 'Provedores de pagamento por variável de ambiente',
      text: 'Pix (BR Code + webhook HMAC), Stripe Checkout e Mercado Pago operam apenas com credenciais reais no servidor. Sem chave configurada, a cobrança falha de forma visível e a confirmação manual no balcão continua disponível.',
    },
    {
      title: 'E-mail real via SMTP e dados de demonstração separados',
      text: 'Lembretes de vacina e recuperação de senha exigem SMTP configurado; sem SMTP, o envio falha sem fingir sucesso. Dados fictícios de demonstração só entram com SEED_DEMO=1.',
    },
  ],
  en: [
    {
      title: 'Payment providers via environment variables',
      text: 'Pix (BR Code + HMAC webhook), Stripe Checkout and Mercado Pago require real server credentials. Without keys, online charging fails visibly while manual desk confirmation stays available.',
    },
    {
      title: 'Real SMTP email and isolated demo seed',
      text: 'Vaccine reminders and password recovery require configured SMTP; without it, delivery fails visibly instead of pretending. Fictional sample data loads only when SEED_DEMO=1.',
    },
  ],
  es: [
    {
      title: 'Proveedores de pago por variables de entorno',
      text: 'Pix (BR Code + webhook HMAC), Stripe Checkout y Mercado Pago requieren credenciales reales en el servidor. Sin clave, el cobro en línea falla de forma visible y la confirmación manual sigue activa.',
    },
    {
      title: 'Correo SMTP real y datos demo separados',
      text: 'Recordatorios de vacunas y recuperación de contraseña requieren SMTP configurado; sin SMTP el envío falla sin simular éxito. Los datos ficticios solo se cargan con SEED_DEMO=1.',
    },
  ],
};

const FAQS: Record<Locale, { q: string; a: string }[]> = {
  'pt-BR': [
    {
      q: 'Como funciona o controle de papéis da equipe?',
      a: 'A conta inicial tem papel de dono(a), com acesso completo a configurações, equipe, relatórios e backup. Veterinários acessam agenda, prontuários, receitas e relatórios; a recepção agenda, vende no pet shop e recebe pagamentos sem alterar evoluções clínicas.',
    },
    {
      q: 'O sistema permite receber uma fatura em partes?',
      a: 'Sim. Cada fatura aceita pagamentos parciais (via provedor configurado ou confirmação manual no balcão), mantendo o saldo restante aberto e emitindo recibo com o histórico do que já foi pago.',
    },
    {
      q: 'É possível exportar os dados da clínica?',
      a: 'Sim. Donos e veterinários exportam faturas, agenda e vacinas em CSV, além de baixar o backup completo da clínica em formato JSON diretamente em Relatórios.',
    },
  ],
  en: [
    {
      q: 'How do team roles work inside the clinic?',
      a: 'The initial account has the owner role with full access to settings, staff, reports and backups. Veterinarians access scheduling, medical records, prescriptions and reports; front desk books visits, sells products and confirms payments without editing clinical records.',
    },
    {
      q: 'Can an invoice be settled in partial payments?',
      a: 'Yes. Every invoice accepts partial payments via the configured provider or manual confirmation at the desk, keeping the remaining balance open and issuing a receipt with all recorded payments.',
    },
    {
      q: 'Can clinic data be exported?',
      a: 'Yes. Owners and veterinarians can export invoices, appointments and vaccines as CSV, plus download a full clinic JSON backup directly from Reports.',
    },
  ],
  es: [
    {
      q: '¿Cómo funcionan los roles del equipo?',
      a: 'La cuenta inicial tiene rol de dueño(a) con acceso a configuración, equipo, informes y respaldo. Los veterinarios gestionan agenda, historias clínicas, recetas e informes; recepción agenda, vende en tienda y confirma pagos sin editar evoluciones clínicas.',
    },
    {
      q: '¿Se puede cobrar una factura en pagos parciales?',
      a: 'Sí. Cada factura admite pagos parciales mediante el proveedor configurado o confirmación manual en mostrador, manteniendo el saldo abierto y emitiendo recibo con el detalle pagado.',
    },
    {
      q: '¿Se pueden exportar los datos de la clínica?',
      a: 'Sí. Dueños y veterinarios exportan facturas, agenda y vacunas en CSV y descargan el respaldo completo de la clínica en JSON desde Informes.',
    },
  ],
};

export default function Landing({ user }: { user: { name: string; locale?: Locale } | null }) {
  const [locale, setLocale] = useState<Locale>(() => {
    if (user?.locale) return user.locale;
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('zunna.locale') : null;
    return (saved === 'en' || saved === 'es' || saved === 'pt-BR') ? saved : 'pt-BR';
  });

  const [step, setStep] = useState<StepId>('agenda');
  const [slotAttempt, setSlotAttempt] = useState<'none' | 'conflict' | 'free'>('none');
  const [paidCents, setPaidCents] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const totalCents = 32000;
  const balanceCents = Math.max(0, totalCents - paidCents);

  const changeLocale = (next: string) => {
    const l = next as Locale;
    setLocale(l);
    window.localStorage.setItem('zunna.locale', l);
  };

  return (
    <div className="landing">
      <header className="land-top">
        <a className="logo" href="/">
          <BrandSeal size={17} />
          <span>Zunna</span>
        </a>
        <nav className="land-nav" aria-label={t(locale, 'clinica')}>
          <a href="#fluxo">{t(locale, 'landHowItWorks')}</a>
          <a href="#limites">{t(locale, 'landLimitsNav')}</a>
          <a href="#duvidas">{t(locale, 'landFaqNav')}</a>
          <LanguagePicker value={locale} onChange={changeLocale} />
          {user ? (
            <Link className="btn" href="/app">{t(locale, 'landOpenClinic')}</Link>
          ) : (
            <>
              <Link className="land-nav-signin" href="/login">{t(locale, 'landSignIn')}</Link>
              <Link className="btn" href="/register">{t(locale, 'landCreateClinic')}</Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="land-hero">
          <div className="land-hero-copy">
            <p className="land-kicker">
              <Stethoscope size={14} aria-hidden="true" />
              <span>{t(locale, 'landKicker')}</span>
            </p>
            <h1>{t(locale, 'landHeadline')}</h1>
            <p className="land-lead">{t(locale, 'landLead')}</p>
            <div className="land-cta">
              <Link className="btn btn-lg" href={user ? '/app' : '/register'}>
                {user ? t(locale, 'landOpenClinic') : t(locale, 'landCreateClinic')}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              {!user && (
                <Link className="btn ghost btn-lg" href="/login">{t(locale, 'landSignIn')}</Link>
              )}
            </div>
            <ul className="land-facts">
              <li><Calendar size={15} aria-hidden="true" /><span>{t(locale, 'dayView')}</span></li>
              <li><FileText size={15} aria-hidden="true" /><span>{t(locale, 'prescription')}</span></li>
              <li><Receipt size={15} aria-hidden="true" /><span>Pix · Stripe · Mercado Pago</span></li>
            </ul>
          </div>

          <figure className="land-hero-media">
            <img
              src="/images/landing-vet-exam.jpg"
              alt={t(locale, 'landPhotoCaption')}
              width={1280}
              height={854}
            />
            <figcaption>
              <span>{t(locale, 'landPhotoCaption')}</span>
            </figcaption>
          </figure>
        </section>

        <section className="land-proof" aria-label={t(locale, 'landProofTitle')}>
          <div className="land-section-head">
            <div>
              <h2>{t(locale, 'landProofTitle')}</h2>
              <p>{t(locale, 'landProofSub')}</p>
            </div>
            <span className="chip">{t(locale, 'landDemoBadge')}</span>
          </div>

          <div className="proof-workbench">
            <div className="proof-steps" role="tablist" aria-label={t(locale, 'landProofTitle')}>
              {STEPS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`proof-tab-${item.id}`}
                  aria-selected={step === item.id}
                  aria-controls={`proof-panel-${item.id}`}
                  className={`proof-step${step === item.id ? ' is-active' : ''}`}
                  onClick={() => setStep(item.id)}
                >
                  <span className="proof-step-num num">0{idx + 1}</span>
                  <span>{item.label[locale]}</span>
                </button>
              ))}
            </div>

            <div
              key={step}
              id={`proof-panel-${step}`}
              role="tabpanel"
              aria-labelledby={`proof-tab-${step}`}
              className="proof-panel proof-settle"
            >
              {step === 'agenda' && (
                <div className="proof-body">
                  <div className="proof-vet-grid">
                    <div className="proof-vet-col">
                      <div className="proof-vet-head">
                        <strong>Dr. Rafael Pires</strong>
                        <span>{t(locale, 'vet')}</span>
                      </div>
                      <div className="proof-slot status-confirmed">
                        <time className="num">09:00</time>
                        <div><strong>Thor</strong> · {t(locale, 'consulta')} · Otite</div>
                        <span className="chip warn">{t(locale, 'confirmed')}</span>
                      </div>
                      <div className="proof-slot status-scheduled">
                        <time className="num">10:00</time>
                        <div><strong>Mel</strong> · {t(locale, 'retorno')} · Check-up</div>
                        <span className="chip accent">{t(locale, 'scheduled')}</span>
                      </div>
                      {slotAttempt === 'free' && (
                        <div className="proof-slot status-scheduled">
                          <time className="num">11:00</time>
                          <div><strong>Bento</strong> · {t(locale, 'consulta')}</div>
                          <span className="chip ok">{t(locale, 'scheduled')}</span>
                        </div>
                      )}
                    </div>
                    <div className="proof-vet-col">
                      <div className="proof-vet-head">
                        <strong>Dra. Marina Duarte</strong>
                        <span>{t(locale, 'owner')}</span>
                      </div>
                      <div className="proof-slot status-scheduled">
                        <time className="num">14:00</time>
                        <div><strong>Frida</strong> · {t(locale, 'consulta')}</div>
                        <span className="chip accent">{t(locale, 'scheduled')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="proof-controls">
                    <button type="button" className="btn ghost" onClick={() => setSlotAttempt('conflict')}>
                      {locale === 'en' ? 'Try 09:15 (Dr. Rafael)' : locale === 'es' ? 'Probar 09:15 (Dr. Rafael)' : 'Testar 09:15 (Dr. Rafael)'}
                    </button>
                    <button type="button" className="btn ghost" onClick={() => setSlotAttempt('free')}>
                      {locale === 'en' ? 'Book 11:00 (free slot)' : locale === 'es' ? 'Agendar 11:00 (libre)' : 'Agendar 11:00 (horário livre)'}
                    </button>
                    <button type="button" className="btn" onClick={() => setStep('prontuario')}>
                      {t(locale, 'openRecord')}
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                  {slotAttempt === 'conflict' && (
                    <div className="allergy-banner" role="alert">
                      <AlertTriangle size={15} aria-hidden="true" />
                      <span>
                        {locale === 'en'
                          ? 'Conflict blocked: Dr. Rafael Pires already has Thor booked 09:00–09:30.'
                          : locale === 'es'
                            ? 'Choque bloqueado: Dr. Rafael Pires ya tiene a Thor agendado de 09:00 a 09:30.'
                            : 'Choque bloqueado: Dr. Rafael Pires já atende Thor das 09:00 às 09:30.'}
                      </span>
                    </div>
                  )}
                  {slotAttempt === 'free' && (
                    <p className="chip ok" role="status">
                      <Check size={13} aria-hidden="true" />
                      {locale === 'en' ? '11:00 slot reserved for Bento.' : locale === 'es' ? 'Horario de 11:00 reservado para Bento.' : 'Horário 11:00 reservado para Bento.'}
                    </p>
                  )}
                </div>
              )}

              {step === 'prontuario' && (
                <div className="proof-body">
                  <div className="proof-pet-header">
                    <div>
                      <h3>Thor · Golden Retriever</h3>
                      <p className="hint num">28,4 kg · Tutor: Ana Beatriz Souza</p>
                    </div>
                    <span className="chip err">
                      <AlertTriangle size={13} aria-hidden="true" />
                      {t(locale, 'allergies')}: Frango
                    </span>
                  </div>
                  <div className="proof-vaccine-bar">
                    <Syringe size={16} aria-hidden="true" />
                    <div>
                      <strong>{t(locale, 'vaccinesDue')} · Antirrábica</strong>
                      <p className="hint">
                        {locale === 'en'
                          ? 'Due in 3 days · email reminder queued for Ana Beatriz Souza'
                          : locale === 'es'
                            ? 'Vence en 3 días · recordatorio por correo en cola para Ana Beatriz Souza'
                            : 'Vence em 3 dias · lembrete por e-mail na fila para Ana Beatriz Souza'}
                      </p>
                    </div>
                    <span className="chip warn">{t(locale, 'reminderQueued')}</span>
                  </div>
                  <div className="proof-controls">
                    <button type="button" className="btn" onClick={() => setStep('concluir')}>
                      {t(locale, 'completeAppt')}
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {step === 'concluir' && (
                <div className="proof-body">
                  <div className="record-entry">
                    <h3>Otite externa bilateral</h3>
                    <div className="meta">Dr. Rafael Pires · Thor (28,4 kg)</div>
                    <p>
                      {locale === 'en'
                        ? 'Bilateral ear cleaning performed in office. Printable prescription issued and linked invoice opened.'
                        : locale === 'es'
                          ? 'Limpieza otológica realizada en consultorio. Receta imprimible emitida y factura vinculada.'
                          : 'Limpeza otológica realizada em consultório. Receita imprimível emitida e fatura aberta na conclusão.'}
                    </p>
                    <div className="rx">
                      1) Solução otológica — 5 gotas em cada orelha, 2x ao dia, por 7 dias.{'\n'}
                      2) Retorno em 7 dias para reavaliação.
                    </div>
                  </div>
                  <div className="proof-controls">
                    <span className="chip ok"><Printer size={13} aria-hidden="true" /> {t(locale, 'printRx')}</span>
                    <button type="button" className="btn" onClick={() => setStep('cobranca')}>
                      {t(locale, 'charge')} ({money(totalCents, locale)})
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {step === 'cobranca' && (
                <div className="proof-body">
                  <div className="proof-bill-grid">
                    <div>
                      <span className="hint">{t(locale, 'total')}</span>
                      <strong className="num proof-amount">{money(totalCents, locale)}</strong>
                    </div>
                    <div>
                      <span className="hint">{t(locale, 'paid')}</span>
                      <strong className="num proof-amount">{money(paidCents, locale)}</strong>
                    </div>
                    <div>
                      <span className="hint">{t(locale, 'balance')}</span>
                      <strong className="num proof-amount">{money(balanceCents, locale)}</strong>
                    </div>
                    <div>
                      <span className="hint">Status</span>
                      <span className={`chip ${balanceCents === 0 ? 'ok' : paidCents > 0 ? 'warn' : 'accent'}`}>
                        {balanceCents === 0 ? t(locale, 'paidStatus') : paidCents > 0 ? t(locale, 'partial') : t(locale, 'open')}
                      </span>
                    </div>
                  </div>
                  <div className="proof-controls">
                    <button
                      type="button"
                      className="btn"
                      disabled={balanceCents === 0}
                      onClick={() => {
                        setPaidCents((p) => Math.min(totalCents, p + 16000));
                      }}
                    >
                      {locale === 'en' ? 'Confirm partial R$ 160,00 (Pix)' : locale === 'es' ? 'Confirmar parcial R$ 160,00 (Pix)' : 'Confirmar parcial R$ 160,00 (Pix)'}
                    </button>
                    <button type="button" className="btn ghost" onClick={() => setStep('recibo')}>
                      {t(locale, 'receipt')}
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {step === 'recibo' && (
                <div className="proof-body">
                  <div className="proof-receipt">
                    <div className="proof-pet-header">
                      <div>
                        <h3>Clínica Horizonte Vet — {t(locale, 'receipt')} #104</h3>
                        <p className="hint">Consulta + limpeza otológica — Thor · Ana Beatriz Souza</p>
                      </div>
                      <span className={`chip ${balanceCents === 0 ? 'ok' : paidCents > 0 ? 'warn' : 'accent'}`}>
                        {balanceCents === 0 ? t(locale, 'paidStatus') : paidCents > 0 ? t(locale, 'partial') : t(locale, 'open')}
                      </span>
                    </div>
                    <table className="grid">
                      <tbody>
                        <tr><td>{t(locale, 'total')}</td><td className="num"><strong>{money(totalCents, locale)}</strong></td></tr>
                        <tr><td>{t(locale, 'paid')}</td><td className="num">{money(paidCents, locale)}</td></tr>
                        <tr><td>{t(locale, 'balance')}</td><td className="num"><strong>{money(balanceCents, locale)}</strong></td></tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="proof-controls">
                    {balanceCents > 0 && (
                      <button type="button" className="btn" onClick={() => setPaidCents(totalCents)}>
                        {locale === 'en' ? 'Settle remaining balance' : locale === 'es' ? 'Liquidar saldo restante' : 'Quitar saldo restante'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => { setPaidCents(0); setSlotAttempt('none'); setStep('agenda'); }}
                    >
                      {locale === 'en' ? 'Restart preview' : locale === 'es' ? 'Reiniciar prueba' : 'Reiniciar prévia'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="land-section" id="fluxo">
          <div className="land-section-head">
            <h2>{t(locale, 'landCapabilitiesTitle')}</h2>
          </div>
          <ol className="ledger-list">
            {CAPABILITIES[locale].map((row) => (
              <li className="ledger-row" key={row.tag}>
                <span className="ledger-label">{row.tag}</span>
                <h3>{row.title}</h3>
                <p>{row.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="land-section" id="limites">
          <div className="land-section-head">
            <h2>{t(locale, 'landLimitsTitle')}</h2>
          </div>
          <div className="limits-grid">
            {LIMITS[locale].map((item) => (
              <article className="limit-box" key={item.title}>
                <ShieldCheck size={18} aria-hidden="true" />
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="land-section" id="duvidas">
          <div className="land-section-head">
            <h2>{t(locale, 'landFaqTitle')}</h2>
          </div>
          <div className="faq-list">
            {FAQS[locale].map((item, i) => {
              const isOpen = openFaq === i;
              return (
                <div className="faq-item" key={item.q}>
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${i}`}
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown size={18} className={isOpen ? 'faq-chev is-open' : 'faq-chev'} aria-hidden="true" />
                  </button>
                  {isOpen && (
                    <div id={`faq-panel-${i}`} className="faq-panel">
                      <p>{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="land-foot">
        <div className="land-foot-inner">
          <span className="land-foot-brand">
            <BrandSeal size={15} />
            <span>{t(locale, 'landFooter')}</span>
          </span>
          <span className="land-foot-credit">
            Foto: Nenad Stojkovic (CC BY 2.0, Wikimedia Commons)
          </span>
        </div>
      </footer>
    </div>
  );
}

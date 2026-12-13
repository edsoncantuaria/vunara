import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { Paw } from '../components/ui';
import { t, type Key, type Locale } from '../i18n';

type FolioTab = 'agenda' | 'prontuario' | 'vacinas' | 'banhotosa' | 'petshop';

const FOLIO_TABS: { id: FolioTab; index: string; labelKey: Key }[] = [
  { id: 'agenda', index: '01', labelKey: 'agenda' },
  { id: 'prontuario', index: '02', labelKey: 'prontuario' },
  { id: 'vacinas', index: '03', labelKey: 'vaccines' },
  { id: 'banhotosa', index: '04', labelKey: 'banhotosa' },
  { id: 'petshop', index: '05', labelKey: 'petshop' },
];

const TODAY_SAMPLE = [
  { time: '09:00', pet: 'Thor', what: 'Consulta · otite', who: 'com Rafael Pires', status: 'Agendado' },
  { time: '10:00', pet: 'Mel', what: 'Retorno · check-up', who: 'com Rafael Pires', status: 'Agendado' },
  { time: '11:00', pet: 'Bento', what: 'Banho e tosa', who: 'equipe de estética', status: 'Agendado' },
  { time: '14:00', pet: 'Frida', what: 'Consulta', who: 'com Marina Duarte', status: 'Agendado' },
];

const LEDGER_ROWS = [
  {
    tag: '01 · Prontuário',
    title: 'Prontuário de verdade',
    text: 'Cada pet tem foto, raça, peso e alergias no cadastro. Evolução registrada, receita imprimível e exames anexados no mesmo lugar.',
  },
  {
    tag: '02 · Vacinas',
    title: 'Vacina sem esquecer',
    text: 'Aplicação e próxima dose registradas na ficha; perto do vencimento, a Zunna lembra o tutor por e-mail pela fila da clínica.',
  },
  {
    tag: '03 · Pet shop',
    title: 'Pet shop e cobrança juntos',
    text: 'Venda no balcão com baixa de estoque e cobrança inteira ou parcial em 1 a 12x via Pix, cartão ou Mercado Pago, com recibo.',
  },
  {
    tag: '04 · Equipe',
    title: 'Equipe com papel certo',
    text: 'Recepção agenda e vende; veterinário escreve no prontuário; a gestão acompanha relatórios e configura a clínica.',
  },
];

export default function Landing({ user }: { user: { name: string; locale?: Locale } | null }) {
  const locale: Locale = user?.locale ?? 'pt-BR';
  const [activeTab, setActiveTab] = useState<FolioTab>('agenda');

  return (
    <div className="landing">
      <header className="land-top">
        <a className="logo" href="/">
          <span className="seal"><Paw size={18} /></span>
          Zunna
        </a>
        <nav className="land-nav" aria-label="Navegação principal">
          <a href="#como-funciona">{t(locale, 'landHowItWorks')}</a>
          {user ? (
            <Link href="/app">{t(locale, 'landOpenClinic')}</Link>
          ) : (
            <Link href="/login">{t(locale, 'landSignIn')}</Link>
          )}
        </nav>
      </header>

      <main>
        <section className="land-stage">
          <div className="land-intro">
            <div className="land-intro-copy">
              <p className="land-kicker">
                <Paw size={14} />
                {t(locale, 'landKicker')}
              </p>
              <h1>{t(locale, 'landHeadline')}</h1>
              <p className="land-lead">{t(locale, 'landLead')}</p>
            </div>
            <div className="land-cta">
              <Link className="btn light" href={user ? '/app' : '/register'}>
                {user ? t(locale, 'landOpenClinic') : t(locale, 'landCreateClinic')}
              </Link>
              {!user && (
                <Link className="land-cta-link" href="/login">{t(locale, 'landSignIn')}</Link>
              )}
            </div>
          </div>

          <div className="folio" aria-label="Prontuário de demonstração com dados fictícios">
            <div className="folio-rail">
              <div className="folio-spine">
                <span className="folio-spine-seal"><Paw size={16} /></span>
                <div>
                  <strong>{t(locale, 'landRecordLabel')}</strong>
                  <span>Clínica Horizonte Vet</span>
                </div>
              </div>

              <div className="folio-tabs" role="tablist" aria-label="Abas do prontuário">
                {FOLIO_TABS.map((item) => {
                  const selected = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      id={`folio-tab-${item.id}`}
                      aria-selected={selected}
                      aria-controls={`folio-panel-${item.id}`}
                      className={`folio-tab${selected ? ' is-active' : ''}`}
                      onClick={() => setActiveTab(item.id)}
                    >
                      <span>{t(locale, item.labelKey)}</span>
                      <span className="tab-index">{item.index}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              key={activeTab}
              id={`folio-panel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`folio-tab-${activeTab}`}
              className="folio-sheet folio-settle"
            >
              {activeTab === 'agenda' && (
                <>
                  <div>
                    <div className="sheet-head">
                      <div>
                        <h2>{t(locale, 'landTodayHeading')}</h2>
                        <p className="sheet-meta">{t(locale, 'landDemoMeta')}</p>
                      </div>
                      <span className="sheet-badge">{t(locale, 'landDemoBadge')}</span>
                    </div>

                    <div className="sheet-rows">
                      {TODAY_SAMPLE.map((s) => (
                        <div className="sheet-row" key={s.time + s.pet}>
                          <time className="sheet-time">{s.time}</time>
                          <strong className="sheet-pet">{s.pet}</strong>
                          <span className="sheet-detail"><strong>{s.what}</strong> · {s.who}</span>
                          <span className="chip">{s.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="vaccine-strip">
                    <div className="vaccine-strip-copy">
                      <strong>{t(locale, 'vaccinesDue')} · Thor · Antirrábica</strong>
                      <span>{t(locale, 'landVaccineReminderLine')}</span>
                    </div>
                    <span className="vaccine-stamp">
                      <Paw size={14} />
                      {t(locale, 'landVaccineStamp')}
                    </span>
                  </div>
                </>
              )}

              {activeTab === 'prontuario' && (
                <>
                  <div>
                    <div className="sheet-head">
                      <div>
                        <h2>Thor · Golden Retriever</h2>
                        <p className="sheet-meta">{t(locale, 'landDemoMeta')}</p>
                      </div>
                      <span className="sheet-badge">{t(locale, 'landDemoBadge')}</span>
                    </div>

                    <div className="sheet-kv" style={{ marginBottom: 14 }}>
                      <span className="chip">{t(locale, 'weight')}: 31 kg</span>
                      <span className="chip warn">{t(locale, 'allergies')}: Frango</span>
                      <span className="chip brick">{t(locale, 'prescription')}</span>
                    </div>

                    <div className="sheet-note-box">
                      <strong>Otite externa bilateral · Dr. Rafael Pires</strong>
                      <p>Limpeza otológica realizada em consultório, prescrição imprimível emitida e exames anexados na mesma ficha.</p>
                    </div>
                  </div>

                  <div className="vaccine-strip">
                    <div className="vaccine-strip-copy">
                      <strong>{t(locale, 'exams')} · PDF e imagem</strong>
                      <span>Histórico completo acessível para a equipe clínica no atendimento.</span>
                    </div>
                    <span className="chip ok">Ficha ativa</span>
                  </div>
                </>
              )}

              {activeTab === 'vacinas' && (
                <>
                  <div>
                    <div className="sheet-head">
                      <div>
                        <h2>{t(locale, 'vaccinesDue')}</h2>
                        <p className="sheet-meta">{t(locale, 'landDemoMeta')}</p>
                      </div>
                      <span className="sheet-badge">{t(locale, 'landDemoBadge')}</span>
                    </div>

                    <div className="sheet-rows">
                      <div className="sheet-row">
                        <span className="sheet-time">3 dias</span>
                        <strong className="sheet-pet">Thor</strong>
                        <span className="sheet-detail"><strong>Antirrábica</strong> · {t(locale, 'landVaccineReminderLine')}</span>
                        <span className="chip warn">{t(locale, 'reminderQueued')}</span>
                      </div>
                      <div className="sheet-row">
                        <span className="sheet-time">Em dia</span>
                        <strong className="sheet-pet">Mel</strong>
                        <span className="sheet-detail"><strong>V10 (múltipla)</strong> · próxima dose registrada na ficha</span>
                        <span className="chip ok">{t(locale, 'landVaccineUpToDate')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="vaccine-strip">
                    <div className="vaccine-strip-copy">
                      <strong>Disparo diário automático às 08h</strong>
                      <span>Fila de e-mail da clínica avisa o tutor antes do vencimento.</span>
                    </div>
                    <span className="vaccine-stamp">
                      <Paw size={14} />
                      {t(locale, 'landVaccineStamp')}
                    </span>
                  </div>
                </>
              )}

              {activeTab === 'banhotosa' && (
                <>
                  <div>
                    <div className="sheet-head">
                      <div>
                        <h2>{t(locale, 'banhotosa')}</h2>
                        <p className="sheet-meta">{t(locale, 'landDemoMeta')}</p>
                      </div>
                      <span className="sheet-badge">{t(locale, 'landDemoBadge')}</span>
                    </div>

                    <div className="sheet-rows">
                      <div className="sheet-row">
                        <time className="sheet-time">11:00</time>
                        <strong className="sheet-pet">Bento</strong>
                        <span className="sheet-detail"><strong>Banho e tosa</strong> · equipe de estética · pelagem sensível</span>
                        <span className="chip">{t(locale, 'scheduled')}</span>
                      </div>
                      <div className="sheet-row">
                        <time className="sheet-time">15:00</time>
                        <strong className="sheet-pet">Mel</strong>
                        <span className="sheet-detail"><strong>Banho hidratante</strong> · equipe de estética · sem perfume</span>
                        <span className="chip">{t(locale, 'scheduled')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="vaccine-strip">
                    <div className="vaccine-strip-copy">
                      <strong>Agenda separada na mesma clínica</strong>
                      <span>A estética acompanha alergias e observações direto do cadastro do pet.</span>
                    </div>
                    <span className="chip brick">Estética · hoje</span>
                  </div>
                </>
              )}

              {activeTab === 'petshop' && (
                <>
                  <div>
                    <div className="sheet-head">
                      <div>
                        <h2>{t(locale, 'petshop')}</h2>
                        <p className="sheet-meta">{t(locale, 'landDemoMeta')}</p>
                      </div>
                      <span className="sheet-badge">{t(locale, 'landDemoBadge')}</span>
                    </div>

                    <div className="sheet-rows">
                      <div className="sheet-row">
                        <span className="sheet-time">{t(locale, 'stock')}</span>
                        <strong className="sheet-pet">Ração 10,1 kg</strong>
                        <span className="sheet-detail"><strong>Venda no balcão</strong> · baixa automática de estoque na transação</span>
                        <span className="chip ok">Em estoque</span>
                      </div>
                      <div className="sheet-row">
                        <span className="sheet-time">1–12x</span>
                        <strong className="sheet-pet">Cobrança</strong>
                        <span className="sheet-detail"><strong>Pix, cartão ou Mercado Pago</strong> · fatura inteira ou parcial</span>
                        <span className="chip brick">{t(locale, 'receipt')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="vaccine-strip">
                    <div className="vaccine-strip-copy">
                      <strong>Balcão e clínica na mesma fatura</strong>
                      <span>Recibo imprimível e saldo aberto rastreado em tempo real.</span>
                    </div>
                    <span className="chip ok">PDV integrado</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        <section className="land-ledger" id="como-funciona">
          <div className="ledger-head">
            <h2>{t(locale, 'landLedgerHeading')}</h2>
          </div>
          <ol className="ledger-list">
            {LEDGER_ROWS.map((row) => (
              <li className="ledger-row" key={row.tag}>
                <span className="ledger-label">{row.tag}</span>
                <h3>{row.title}</h3>
                <p>{row.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="land-foot">
        <Paw size={16} />
        <span>{t(locale, 'landFooter')}</span>
      </footer>
    </div>
  );
}

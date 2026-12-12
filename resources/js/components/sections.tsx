import { router } from '@inertiajs/react';
import { useState } from 'react';
import { Avatar, Info } from './ui';
import { money, t, type Locale } from '../i18n';
import type { Invoice, PanelProps, Pet } from '../types';

export interface SectionProps {
  locale: Locale; data: PanelProps; open: (node: React.ReactNode) => void;
}
const fmtDay = (iso: string, locale: Locale) =>
  new Date(iso).toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: '2-digit' });
const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export function Agenda({ locale, data, onlyType }: SectionProps & { onlyType?: string }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i); return d;
  });
  const list = data.appointments.filter((a) => !onlyType || a.type === onlyType);
  return (
    <>
      <div className="week">
        {days.map((day, i) => {
          const slots = list.filter((a) => new Date(a.starts_at).toDateString() === day.toDateString());
          return (
            <div className={`day-col${i === 0 ? ' today' : ''}`} key={day.toISOString()}>
              <h3>{i === 0 ? t(locale, 'today') : fmtDay(day.toISOString(), locale)}</h3>
              {slots.length === 0 && <p className="hint">{t(locale, 'empty')}</p>}
              {slots.map((a) => (
                <div className="slot" key={a.id}>
                  <time>{fmtTime(a.starts_at)}</time> · {t(locale, a.type as never)}
                  <strong>{a.pet}</strong>
                  <span>{a.tutor}{a.vet ? ` · ${a.vet}` : ''}</span><br />
                  <span className={`chip ${a.status === 'done' ? 'ok' : a.status === 'cancelled' ? 'err' : 'brick'}`}>
                    {a.status === 'done' ? '✓ ' : a.status === 'cancelled' ? '✕ ' : '● '}{t(locale, a.status as never)}</span>
                  {a.status === 'scheduled' && (
                    <div className="slot-actions">
                      <button type="button" onClick={() => router.patch(`/appointments/${a.id}`, { status: 'done' })}>Atendi</button>
                      <button type="button" onClick={() => router.patch(`/appointments/${a.id}`, { status: 'cancelled' })}>{t(locale, 'cancel')}</button>
                    </div>)}
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {!onlyType && data.vaccinesDue.length > 0 && (
        <section className="panel" style={{ marginTop: 16 }}>
          <h2>{t(locale, 'vaccinesDue')}
            <Info text="Perto do vencimento, eu lembro o tutor por e-mail automaticamente, pela fila de envio." /></h2>
          <table className="grid"><thead><tr><th>Pet</th><th>Tutor</th><th>Vacina</th><th>Vence</th><th>Lembrete</th></tr></thead>
            <tbody>{data.vaccinesDue.map((v) => (
              <tr key={v.id}><td><strong>{v.pet}</strong></td><td>{v.tutor}</td><td>{v.name}</td>
                <td className="num">{new Date(`${v.next_due_at}T12:00`).toLocaleDateString(locale)}</td>
                <td>{v.reminded ? <span className="chip ok">✓ enviado</span> : <span className="chip warn">● na fila</span>}</td></tr>
            ))}</tbody></table>
        </section>
      )}
    </>
  );
}

export function Prontuario({ locale, data, open, forms }: SectionProps & {
  forms: { record: (p: Pet) => React.ReactNode; vaccine: (p: Pet) => React.ReactNode; exam: (p: Pet) => React.ReactNode };
}) {
  const [selected, setSelected] = useState<number | null>(
    [...data.pets].sort((a, b) => (b.records.length + b.records.reduce((n, r) => n + r.prescriptions.length, 0)) - (a.records.length + a.records.reduce((n, r) => n + r.prescriptions.length, 0)))[0]?.id ?? null);
  const pet = data.pets.find((p) => p.id === selected) ?? data.pets[0];
  if (!pet) return <div className="empty">{t(locale, 'empty')}</div>;
  const canTreat = data.me.role !== 'reception';
  return (
    <div className="pet-layout">
      <div className="pet-list" role="listbox" aria-label="Pets">
        {data.pets.map((p) => (
          <button type="button" key={p.id} role="option" aria-selected={p.id === pet.id}
            className={`pet-item${p.id === pet.id ? ' on' : ''}`} onClick={() => setSelected(p.id)}>
            <Avatar photo={p.photo} name={p.name} size={48} />
            <span><strong>{p.name}</strong><small>{p.species}{p.breed ? ` · ${p.breed}` : ''} · {p.tutor.name}</small></span>
          </button>
        ))}
      </div>
      <div>
        <section className="panel">
          <div className="row-flex">
            <Avatar photo={pet.photo} name={pet.name} size={72} />
            <div>
              <h2 style={{ margin: 0 }}>{pet.name}</h2>
              <p style={{ margin: '2px 0', color: 'var(--ink-2)' }}>
                {pet.species}{pet.breed ? ` · ${pet.breed}` : ''}
                {pet.weight_kg ? ` · ${t(locale, 'weight')} ${pet.weight_kg} kg` : ''}
                <br />Tutor: {pet.tutor.name}{pet.tutor.phone ? ` · ${pet.tutor.phone}` : ''}
              </p>
              {pet.allergies && <span className="chip err">⚠ {t(locale, 'allergies')}: {pet.allergies}</span>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            {canTreat && <button type="button" className="btn" onClick={() => open(forms.record(pet))}>{t(locale, 'evolution')}</button>}
            <button type="button" className="btn ghost" onClick={() => open(forms.vaccine(pet))}>+ Vacina</button>
            <button type="button" className="btn ghost" onClick={() => open(forms.exam(pet))}>{t(locale, 'attachExam')}</button>
          </div>
        </section>

        <section className="panel">
          <h2>Vacinas</h2>
          {pet.vaccines.length === 0 ? <p className="hint">{t(locale, 'empty')}</p> : (
            <table className="grid"><thead><tr><th>Vacina</th><th>Aplicada</th><th>Próxima dose</th></tr></thead>
              <tbody>{pet.vaccines.map((v) => (
                <tr key={v.id}><td><strong>{v.name}</strong></td>
                  <td className="num">{v.applied_at ? new Date(`${v.applied_at}T12:00`).toLocaleDateString(locale) : '—'}</td>
                  <td className="num">{new Date(`${v.next_due_at}T12:00`).toLocaleDateString(locale)}</td></tr>
              ))}</tbody></table>)}
        </section>

        <section className="panel">
          <h2>Evoluções</h2>
          {pet.records.length === 0 && <p className="hint">{t(locale, 'empty')}</p>}
          {pet.records.map((r) => (
            <article className="record-entry" key={r.id}>
              <h3>{r.diagnosis ?? 'Atendimento'}</h3>
              <div className="meta">{new Date(r.at).toLocaleString(locale)} · {r.vet}</div>
              <p>{r.evolution}</p>
              {r.prescriptions.map((rx) => (
                <div key={rx.id}>
                  <div className="rx">{rx.content}</div>
                  <a className="btn ghost" href={`/prescriptions/${rx.id}/print`} target="_blank" rel="noreferrer">{t(locale, 'printRx')}</a>
                </div>
              ))}
            </article>
          ))}
        </section>

        <section className="panel">
          <h2>{t(locale, 'exams')}</h2>
          {pet.exams.length === 0 ? <p className="hint">{t(locale, 'empty')}</p> : (
            <ul>{pet.exams.map((e) => (
              <li key={e.id}><a href={e.url} target="_blank" rel="noreferrer">{e.name}</a>
                {' '}· {new Date(`${e.at}T12:00`).toLocaleDateString(locale)}</li>
            ))}</ul>)}
        </section>
      </div>
    </div>
  );
}

export function Tutores({ locale, data }: SectionProps) {
  if (!data.tutors.length) return <div className="empty">{t(locale, 'empty')}</div>;
  return (
    <section className="panel">
      <table className="grid"><thead><tr><th>Tutor</th><th>Contato</th><th>Pets</th></tr></thead>
        <tbody>{data.tutors.map((x) => (
          <tr key={x.id}>
            <td><span className="row-flex"><Avatar photo={x.photo} name={x.name} /><strong>{x.name}</strong></span></td>
            <td>{x.phone ?? ''}{x.email ? <><br />{x.email}</> : null}</td>
            <td className="num">{x.pets_count}</td></tr>
        ))}</tbody></table>
    </section>
  );
}

export function Internacao({ locale, data }: SectionProps) {
  const active = data.hospitalizations.filter((h) => h.status === 'admitted');
  const past = data.hospitalizations.filter((h) => h.status !== 'admitted');
  const row = (h: PanelProps['hospitalizations'][number]) => (
    <tr key={h.id}>
      <td><span className="row-flex"><Avatar photo={h.photo} name={h.pet} /><span><strong>{h.pet}</strong><br /><small>{h.tutor}</small></span></span></td>
      <td><span className="chip brick">{h.kennel}</span></td><td>{h.reason}</td>
      <td className="num">{new Date(h.admitted_at).toLocaleString(locale)}</td>
      <td>{h.status === 'admitted'
        ? <button type="button" className="btn ghost" onClick={() => router.patch(`/hospitalizations/${h.id}/discharge`)}>{t(locale, 'discharge')}</button>
        : <span className="chip ok">✓ {t(locale, 'discharged')}</span>}</td>
    </tr>
  );
  return (
    <section className="panel">
      <h2>{t(locale, 'admitted')} ({active.length})</h2>
      {active.length === 0 ? <p className="hint">{t(locale, 'empty')}</p> : (
        <table className="grid"><thead><tr><th>Pet</th><th>Baia</th><th>Motivo</th><th>Entrada</th><th /></tr></thead>
          <tbody>{active.map(row)}</tbody></table>)}
      {past.length > 0 && (<><h2 style={{ marginTop: 22 }}>Altas recentes</h2>
        <table className="grid"><tbody>{past.map(row)}</tbody></table></>)}
    </section>
  );
}

export function PetShop({ locale, data }: SectionProps) {
  const [cart, setCart] = useState<Record<number, number>>({});
  const total = data.products.reduce((sum, p) => sum + p.price_cents * (cart[p.id] ?? 0), 0);
  const sell = () => router.post('/sales', {
    items: Object.entries(cart).filter(([, q]) => q > 0)
      .map(([id, qty]) => ({ product_id: Number(id), qty })),
  } as never, { onSuccess: () => setCart({}) });
  if (!data.products.length) return <div className="empty">{t(locale, 'empty')}</div>;
  return (
    <>
      <div className="product-grid">
        {data.products.map((p) => (
          <article className="product" key={p.id}>
            {p.photo ? <img src={p.photo} alt={p.name} /> : <div className="photo-empty" style={{ width: '100%', height: 120 }} />}
            <div className="p-body">
              <strong>{p.name}</strong>
              <span className="num">{money(p.price_cents, locale)}</span>{' '}
              <span className={`chip ${p.stock <= 3 ? 'warn' : 'ok'}`}>{t(locale, 'stock')}: {p.stock}</span>
              <div className="qty">
                <button type="button" aria-label={`Tirar ${p.name}`}
                  onClick={() => setCart({ ...cart, [p.id]: Math.max(0, (cart[p.id] ?? 0) - 1) })}>−</button>
                <strong className="num">{cart[p.id] ?? 0}</strong>
                <button type="button" aria-label={`Adicionar ${p.name}`} disabled={(cart[p.id] ?? 0) >= p.stock}
                  onClick={() => setCart({ ...cart, [p.id]: (cart[p.id] ?? 0) + 1 })}>+</button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="cart-bar">
        <span>{t(locale, 'total')}: <strong className="num">{money(total, locale)}</strong></span>
        <button type="button" className="btn light" disabled={total === 0} onClick={sell}>{t(locale, 'sell')}</button>
      </div>
    </>
  );
}

export function Cobrancas({ locale, data, open, chargeForm }: SectionProps & {
  chargeForm: (i: Invoice, mode: 'charge' | 'confirm') => React.ReactNode;
}) {
  if (!data.invoices.length) return <div className="empty">{t(locale, 'empty')}</div>;
  return (
    <section className="panel">
      <table className="grid">
        <thead><tr><th>Fatura</th><th>Tutor</th><th>{t(locale, 'total')}</th><th>{t(locale, 'balance')}</th><th>Status</th><th /></tr></thead>
        <tbody>{data.invoices.map((i) => {
          const balance = i.amount_cents - i.paid_cents;
          return (
            <tr key={i.id}>
              <td><strong>#{i.id}</strong> {i.description}<br /><small>{new Date(`${i.at}T12:00`).toLocaleDateString(locale)}
                {i.installments > 1 ? ` · ${i.installments}x` : ''}</small>
                {i.pix_payload && balance > 0 && <div className="pix-box">Pix copia e cola: {i.pix_payload}</div>}</td>
              <td>{i.tutor ?? '—'}</td>
              <td className="num">{money(i.amount_cents, locale)}</td>
              <td className="num"><strong>{money(balance, locale)}</strong></td>
              <td><span className={`chip ${i.status === 'paid' ? 'ok' : i.status === 'partial' ? 'warn' : 'brick'}`}>
                {i.status === 'paid' ? '✓ ' : '● '}{t(locale, (i.status === 'paid' ? 'paidStatus' : i.status) as never)}</span></td>
              <td><div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {balance > 0 && (<>
                  <button type="button" className="btn" onClick={() => open(chargeForm(i, 'charge'))}>{t(locale, 'charge')}</button>
                  <button type="button" className="btn ghost" onClick={() => open(chargeForm(i, 'confirm'))}>{t(locale, 'confirmPaid')}</button>
                </>)}
                <a className="btn ghost" href={`/invoices/${i.id}/receipt`} target="_blank" rel="noreferrer">{t(locale, 'receipt')}</a>
              </div></td>
            </tr>
          );
        })}</tbody></table>
    </section>
  );
}

export function Relatorios({ locale, data }: SectionProps) {
  const revenue = data.invoices.reduce((s, i) => s + i.paid_cents, 0);
  const openBalance = data.invoices.reduce((s, i) => s + (i.amount_cents - i.paid_cents), 0);
  const done = data.appointments.filter((a) => a.status === 'done').length;
  return (
    <div className="split">
      <section className="panel"><h2>Meu resumo</h2>
        <table className="grid"><tbody>
          <tr><td>{t(locale, 'paid')}</td><td className="num"><strong>{money(revenue, locale)}</strong></td></tr>
          <tr><td>{t(locale, 'balance')}</td><td className="num"><strong>{money(openBalance, locale)}</strong></td></tr>
          <tr><td>Atendimentos concluídos (7 dias)</td><td className="num"><strong>{done}</strong></td></tr>
          <tr><td>Pets cadastrados</td><td className="num"><strong>{data.pets.length}</strong></td></tr>
          <tr><td>{t(locale, 'vaccinesDue')}</td><td className="num"><strong>{data.vaccinesDue.length}</strong></td></tr>
        </tbody></table></section>
      <section className="panel"><h2>{t(locale, 'exportCsv')}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <a className="btn ghost" href="/reports/invoices.csv">Faturas e recebimentos (CSV)</a>
          <a className="btn ghost" href="/reports/appointments.csv">Agenda e atendimentos (CSV)</a>
          <a className="btn ghost" href="/reports/vaccines.csv">Vacinas e vencimentos (CSV)</a>
        </div></section>
    </div>
  );
}

export function Clinica({ locale, data, open, forms }: SectionProps & {
  forms: { clinic: () => React.ReactNode; staff: () => React.ReactNode };
}) {
  const isOwner = data.me.role === 'owner';
  return (
    <div className="split">
      <section className="panel">
        <div className="row-flex">
          <Avatar photo={data.clinic.photo} name={data.clinic.name} size={72} />
          <div><h2 style={{ margin: 0 }}>{data.clinic.name}</h2>
            <p style={{ margin: '2px 0', color: 'var(--ink-2)' }}>{data.clinic.address ?? ''}<br />{data.clinic.phone ?? ''}</p></div>
        </div>
        {isOwner && <button type="button" className="btn ghost" style={{ marginTop: 14 }}
          onClick={() => open(forms.clinic())}>Editar minha clínica</button>}
        <h2 style={{ marginTop: 24 }}>Meu idioma</h2>
        <div className="locale-row">
          {(['pt-BR', 'en', 'es'] as Locale[]).map((l) => (
            <button type="button" key={l} className={locale === l ? 'on' : ''}
              onClick={() => router.post('/locale', { locale: l })}>
              {l === 'pt-BR' ? 'Português' : l === 'en' ? 'English' : 'Español'}</button>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Minha equipe</h2>
        <table className="grid"><thead><tr><th>Nome</th><th>Papel</th></tr></thead>
          <tbody>{data.staff.map((s) => (
            <tr key={s.id}><td><strong>{s.name}</strong><br /><small>{s.email}</small></td>
              <td><span className="chip brick">{t(locale, s.role as never)}</span></td></tr>
          ))}</tbody></table>
        {isOwner && <button type="button" className="btn" style={{ marginTop: 14 }}
          onClick={() => open(forms.staff())}>Adicionar pessoa</button>}
      </section>
    </div>
  );
}

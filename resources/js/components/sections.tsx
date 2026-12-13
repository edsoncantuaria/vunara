import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { ActionMenu, Avatar, FilterSelect, type MenuItem } from './ui';
import { LanguagePicker } from './LanguagePicker';
import { money, t, type Locale } from '../i18n';
import type { Appointment, Invoice, PanelProps, Pet } from '../types';

export interface SectionProps {
  locale: Locale;
  data: PanelProps;
  open: (node: React.ReactNode) => void;
  openPetRecord: (petId: number) => void;
}

const fmtDayShort = (d: Date, locale: Locale) =>
  d.toLocaleDateString(locale, { weekday: 'short', day: '2-digit' });
const fmtDayFull = (d: Date, locale: Locale) =>
  d.toLocaleDateString(locale, { weekday: 'long', day: '2-digit', month: 'long' });
const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function Agenda({ locale, data, onlyType, openPetRecord, onNewAppointment }: SectionProps & {
  onlyType?: string;
  onNewAppointment: () => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    return d;
  });

  const [dayIdx, setDayIdx] = useState(0);
  const [view, setView] = useState<'day' | 'week'>('day');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showVaccines, setShowVaccines] = useState(false);

  const baseList = data.appointments.filter((a) => !onlyType || a.type === onlyType);
  const q = query.trim().toLowerCase();

  const matchesFilters = (a: Appointment) => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (q && !`${a.pet} ${a.tutor} ${a.vet ?? ''}`.toLowerCase().includes(q)) return false;
    return true;
  };

  const selectedDay = days[dayIdx] ?? days[0];
  const daySlots = baseList.filter((a) => sameDay(new Date(a.starts_at), selectedDay) && matchesFilters(a));
  const weekGroups = days
    .map((d, i) => ({
      day: d,
      idx: i,
      slots: baseList.filter((a) => sameDay(new Date(a.starts_at), d) && matchesFilters(a)),
    }))
    .filter((g) => g.slots.length > 0);

  const hasFilters = Boolean(q) || statusFilter !== 'all';
  const clearFilters = () => { setQuery(''); setStatusFilter('all'); };

  const renderRow = (a: Appointment) => {
    const items: MenuItem[] = [];
    if (a.status === 'scheduled') {
      items.push({
        label: t(locale, 'markDone'),
        onClick: () => router.patch(`/appointments/${a.id}`, { status: 'done' }),
      });
      items.push({
        label: t(locale, 'cancel'),
        danger: true,
        onClick: () => router.patch(`/appointments/${a.id}`, { status: 'cancelled' }),
      });
    }
    items.push({
      label: t(locale, 'openRecord'),
      onClick: () => openPetRecord(a.pet_id),
    });

    return (
      <div className="agenda-row" key={a.id}>
        <div className="agenda-time">
          <time className="num">{fmtTime(a.starts_at)}</time>
          <small className="num">{a.duration_min} min</small>
        </div>
        <div className="agenda-pet">
          <Avatar photo={a.photo} name={a.pet} size={36} />
          <div className="agenda-info">
            <div className="agenda-title">
              <button type="button" className="link-btn" onClick={() => openPetRecord(a.pet_id)}>
                <strong>{a.pet}</strong>
              </button>
              <span className="agenda-sep">·</span>
              <span className="agenda-type">{t(locale, a.type as never)}</span>
            </div>
            <div className="agenda-sub">
              {a.tutor}{a.vet ? ` · ${a.vet}` : ''}
            </div>
          </div>
        </div>
        <div className="agenda-end">
          <span className={`chip ${a.status === 'done' ? 'ok' : a.status === 'cancelled' ? 'err' : 'brick'}`}>
            {a.status === 'done' ? '✓ ' : a.status === 'cancelled' ? '✕ ' : '● '}
            {t(locale, a.status as never)}
          </span>
          <ActionMenu label={`${t(locale, 'actions')} — ${a.pet}`} items={items} />
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(locale, 'searchAgenda')}
          aria-label={t(locale, 'searchAgenda')}
        />
        <FilterSelect
          label={t(locale, 'allStatuses')}
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: t(locale, 'allStatuses') },
            { value: 'scheduled', label: t(locale, 'scheduled') },
            { value: 'done', label: t(locale, 'done') },
            { value: 'cancelled', label: t(locale, 'cancelled') },
          ]}
        />
        <div className="seg" role="group" aria-label="Visualização">
          <button type="button" className={view === 'day' ? 'on' : ''} onClick={() => setView('day')}>
            {t(locale, 'dayView')}
          </button>
          <button type="button" className={view === 'week' ? 'on' : ''} onClick={() => setView('week')}>
            {t(locale, 'weekView')}
          </button>
        </div>
        {!onlyType && data.vaccinesDue.length > 0 && (
          <button
            type="button"
            className={`filter-chip vaccines-badge${showVaccines ? ' on' : ''}`}
            aria-expanded={showVaccines}
            onClick={() => setShowVaccines((v) => !v)}
          >
            <span className="num">{t(locale, 'vaccinesDue')} · {data.vaccinesDue.length}</span>
          </button>
        )}
      </div>

      {!onlyType && showVaccines && data.vaccinesDue.length > 0 && (
        <section className="panel" aria-label={t(locale, 'vaccinesDue')}>
          <div className="day-header">
            <h2>
              {t(locale, 'vaccinesDue')}
              <span className="hint num">{data.vaccinesDue.length}</span>
            </h2>
            <button type="button" className="link-btn muted" onClick={() => setShowVaccines(false)}>
              {t(locale, 'close')}
            </button>
          </div>
          <table className="grid">
            <thead>
              <tr><th>Pet</th><th>Tutor</th><th>Vacina</th><th>Vence</th><th>Lembrete</th></tr>
            </thead>
            <tbody>
              {data.vaccinesDue.map((v) => {
                const matchedPet = data.pets.find((p) => p.name === v.pet && p.tutor.name === v.tutor);
                return (
                  <tr key={v.id}>
                    <td>
                      {matchedPet ? (
                        <button type="button" className="link-btn" onClick={() => openPetRecord(matchedPet.id)}>
                          <strong>{v.pet}</strong>
                        </button>
                      ) : (
                        <strong>{v.pet}</strong>
                      )}
                    </td>
                    <td>{v.tutor}</td>
                    <td>{v.name}</td>
                    <td className="num">{new Date(`${v.next_due_at}T12:00`).toLocaleDateString(locale)}</td>
                    <td className="hint">{v.reminded ? t(locale, 'reminderSent') : t(locale, 'reminderQueued')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {hasFilters && (
        <div className="active-chips">
          {q && (
            <button type="button" className="filter-chip" onClick={() => setQuery('')}>
              “{query}” <span aria-hidden="true">✕</span>
            </button>
          )}
          {statusFilter !== 'all' && (
            <button type="button" className="filter-chip" onClick={() => setStatusFilter('all')}>
              {t(locale, statusFilter as never)} <span aria-hidden="true">✕</span>
            </button>
          )}
          <button type="button" className="link-btn muted" onClick={clearFilters}>
            {t(locale, 'clearFilters')}
          </button>
        </div>
      )}

      {view === 'day' && (
        <section className="panel">
          <div className="day-nav">
            <button
              type="button"
              className="icon-btn"
              aria-label={t(locale, 'prevDay')}
              disabled={dayIdx === 0}
              onClick={() => setDayIdx((i) => Math.max(0, i - 1))}
            >
              ‹
            </button>
            <div className="day-pills" role="tablist" aria-label={t(locale, 'agenda')}>
              {days.map((d, i) => {
                const count = baseList.filter((a) => sameDay(new Date(a.starts_at), d) && matchesFilters(a)).length;
                return (
                  <button
                    type="button"
                    key={d.toISOString()}
                    role="tab"
                    aria-selected={dayIdx === i}
                    className={`day-pill${dayIdx === i ? ' on' : ''}`}
                    onClick={() => setDayIdx(i)}
                  >
                    <span>{i === 0 ? t(locale, 'today') : fmtDayShort(d, locale)}</span>
                    {count > 0 && <em className="day-count num">{count}</em>}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label={t(locale, 'nextDay')}
              disabled={dayIdx === days.length - 1}
              onClick={() => setDayIdx((i) => Math.min(days.length - 1, i + 1))}
            >
              ›
            </button>
          </div>

          <div className="day-header">
            <h2>{dayIdx === 0 ? `${t(locale, 'today')} · ${fmtDayFull(selectedDay, locale)}` : fmtDayFull(selectedDay, locale)}</h2>
            <span className="hint num">{daySlots.length}</span>
          </div>

          {daySlots.length === 0 ? (
            <div className="empty empty-inline">
              <p>{hasFilters ? t(locale, 'noResults') : t(locale, 'noDayAppointments')}</p>
              {hasFilters ? (
                <button type="button" className="btn ghost" onClick={clearFilters}>{t(locale, 'clearFilters')}</button>
              ) : (
                <button type="button" className="btn" onClick={onNewAppointment}>{t(locale, 'newAppointment')}</button>
              )}
            </div>
          ) : (
            <div className="agenda-list">{daySlots.map(renderRow)}</div>
          )}
        </section>
      )}

      {view === 'week' && (
        weekGroups.length === 0 ? (
          <div className="empty">
            <p>{hasFilters ? t(locale, 'noResults') : t(locale, 'noDayAppointments')}</p>
            {hasFilters ? (
              <button type="button" className="btn ghost" onClick={clearFilters}>{t(locale, 'clearFilters')}</button>
            ) : (
              <button type="button" className="btn" onClick={onNewAppointment}>{t(locale, 'newAppointment')}</button>
            )}
          </div>
        ) : (
          weekGroups.map((g) => (
            <section className="panel" key={g.day.toISOString()}>
              <div className="day-header">
                <h2>{g.idx === 0 ? `${t(locale, 'today')} · ${fmtDayFull(g.day, locale)}` : fmtDayFull(g.day, locale)}</h2>
                <span className="hint num">{g.slots.length}</span>
              </div>
              <div className="agenda-list">{g.slots.map(renderRow)}</div>
            </section>
          ))
        )
      )}
    </>
  );
}

export function Prontuario({ locale, data, open, forms, initialPetId, onNewPet }: SectionProps & {
  initialPetId?: number | null;
  onNewPet: () => void;
  forms: { record: (p: Pet) => React.ReactNode; vaccine: (p: Pet) => React.ReactNode; exam: (p: Pet) => React.ReactNode };
}) {
  const defaultId = [...data.pets].sort(
    (a, b) =>
      (b.records.length + b.records.reduce((n, r) => n + r.prescriptions.length, 0))
      - (a.records.length + a.records.reduce((n, r) => n + r.prescriptions.length, 0)),
  )[0]?.id ?? null;

  const [selected, setSelected] = useState<number | null>(initialPetId ?? defaultId);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (initialPetId) setSelected(initialPetId);
  }, [initialPetId]);

  if (!data.pets.length) {
    return (
      <div className="empty">
        <p>{t(locale, 'empty')}</p>
        <button type="button" className="btn" onClick={onNewPet}>{t(locale, 'newPet')}</button>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const filtered = q
    ? data.pets.filter((p) => `${p.name} ${p.species} ${p.breed ?? ''} ${p.tutor.name}`.toLowerCase().includes(q))
    : data.pets;
  const pet = filtered.find((p) => p.id === selected) ?? filtered[0] ?? data.pets[0];
  const canTreat = data.me.role !== 'reception';

  const secondaryItems: MenuItem[] = [
    { label: t(locale, 'addVaccine'), onClick: () => open(forms.vaccine(pet)) },
    { label: t(locale, 'attachExam'), onClick: () => open(forms.exam(pet)) },
  ];

  return (
    <div className="pet-layout">
      <div className="pet-sidebar">
        <input
          type="search"
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(locale, 'searchPet')}
          aria-label={t(locale, 'searchPet')}
        />
        <div className="pet-list" role="listbox" aria-label="Pets">
          {filtered.length === 0 ? (
            <p className="hint" style={{ padding: 12, margin: 0 }}>{t(locale, 'noResults')}</p>
          ) : (
            filtered.map((p) => (
              <button
                type="button"
                key={p.id}
                role="option"
                aria-selected={p.id === pet.id}
                className={`pet-item${p.id === pet.id ? ' on' : ''}`}
                onClick={() => setSelected(p.id)}
              >
                <Avatar photo={p.photo} name={p.name} size={40} />
                <span>
                  <strong>{p.name}</strong>
                  <small>{p.species}{p.breed ? ` · ${p.breed}` : ''} · {p.tutor.name}</small>
                </span>
              </button>
            ))
          )}
        </div>
      </div>

      <div>
        <section className="panel">
          <div className="pet-card-head">
            <div className="row-flex">
              <Avatar photo={pet.photo} name={pet.name} size={64} />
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
            <div className="pet-card-actions">
              {canTreat && (
                <button type="button" className="btn" onClick={() => open(forms.record(pet))}>
                  {t(locale, 'evolution')}
                </button>
              )}
              <ActionMenu label={`${t(locale, 'actions')} — ${pet.name}`} items={secondaryItems} />
            </div>
          </div>
        </section>

        <section className="panel">
          <h2>Vacinas</h2>
          {pet.vaccines.length === 0 ? <p className="hint">{t(locale, 'empty')}</p> : (
            <table className="grid">
              <thead><tr><th>Vacina</th><th>Aplicada</th><th>Próxima dose</th></tr></thead>
              <tbody>
                {pet.vaccines.map((v) => (
                  <tr key={v.id}>
                    <td><strong>{v.name}</strong></td>
                    <td className="num">{v.applied_at ? new Date(`${v.applied_at}T12:00`).toLocaleDateString(locale) : '—'}</td>
                    <td className="num">{new Date(`${v.next_due_at}T12:00`).toLocaleDateString(locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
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
                  <a className="btn ghost" href={`/prescriptions/${rx.id}/print`} target="_blank" rel="noreferrer">
                    {t(locale, 'printRx')}
                  </a>
                </div>
              ))}
            </article>
          ))}
        </section>

        {pet.exams.length === 0 ? (
          <div className="exams-empty-row">
            <span className="hint">{t(locale, 'exams')} (0)</span>
            <span className="agenda-sep" aria-hidden="true">—</span>
            <button type="button" className="link-btn" onClick={() => open(forms.exam(pet))}>
              {t(locale, 'attachExam')}
            </button>
          </div>
        ) : (
          <section className="panel">
            <div className="day-header">
              <h2>{t(locale, 'exams')}</h2>
              <button type="button" className="link-btn" onClick={() => open(forms.exam(pet))}>
                {t(locale, 'attachExam')}
              </button>
            </div>
            <ul>
              {pet.exams.map((e) => (
                <li key={e.id}>
                  <a href={e.url} target="_blank" rel="noreferrer">{e.name}</a>
                  {' '}· {new Date(`${e.at}T12:00`).toLocaleDateString(locale)}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

export function Tutores({ locale, data, onNewTutor }: SectionProps & { onNewTutor: () => void }) {
  const [query, setQuery] = useState('');
  if (!data.tutors.length) {
    return (
      <div className="empty">
        <p>{t(locale, 'empty')}</p>
        <button type="button" className="btn" onClick={onNewTutor}>{t(locale, 'newTutor')}</button>
      </div>
    );
  }
  const q = query.trim().toLowerCase();
  const list = q
    ? data.tutors.filter((x) => `${x.name} ${x.email ?? ''} ${x.phone ?? ''}`.toLowerCase().includes(q))
    : data.tutors;

  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(locale, 'searchTutor')}
          aria-label={t(locale, 'searchTutor')}
        />
      </div>
      <section className="panel">
        {list.length === 0 ? <p className="hint">{t(locale, 'noResults')}</p> : (
          <table className="grid">
            <thead><tr><th>Tutor</th><th>Contato</th><th>Pets</th></tr></thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.id}>
                  <td><span className="row-flex"><Avatar photo={x.photo} name={x.name} size={36} /><strong>{x.name}</strong></span></td>
                  <td>{x.phone ?? ''}{x.email ? <><br />{x.email}</> : null}</td>
                  <td className="num">{x.pets_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

export function Internacao({ locale, data, onAdmit }: SectionProps & { onAdmit: () => void }) {
  const active = data.hospitalizations.filter((h) => h.status === 'admitted');
  const past = data.hospitalizations.filter((h) => h.status !== 'admitted');

  if (!data.hospitalizations.length) {
    return (
      <div className="empty">
        <p>{t(locale, 'empty')}</p>
        <button type="button" className="btn" onClick={onAdmit}>{t(locale, 'admit')}</button>
      </div>
    );
  }

  const row = (h: PanelProps['hospitalizations'][number]) => (
    <tr key={h.id}>
      <td>
        <span className="row-flex">
          <Avatar photo={h.photo} name={h.pet} size={36} />
          <span><strong>{h.pet}</strong><br /><small>{h.tutor}</small></span>
        </span>
      </td>
      <td><span className="chip brick">{h.kennel}</span></td>
      <td>{h.reason}</td>
      <td className="num">{new Date(h.admitted_at).toLocaleString(locale)}</td>
      <td className="col-action">
        {h.status === 'admitted' ? (
          <ActionMenu
            label={`${t(locale, 'actions')} — ${h.pet}`}
            items={[{
              label: t(locale, 'discharge'),
              onClick: () => router.patch(`/hospitalizations/${h.id}/discharge`),
            }]}
          />
        ) : (
          <span className="chip ok">✓ {t(locale, 'discharged')}</span>
        )}
      </td>
    </tr>
  );

  return (
    <section className="panel">
      <h2>{t(locale, 'admitted')} ({active.length})</h2>
      {active.length === 0 ? <p className="hint">{t(locale, 'empty')}</p> : (
        <table className="grid">
          <thead><tr><th>Pet</th><th>Baia</th><th>Motivo</th><th>Entrada</th><th /></tr></thead>
          <tbody>{active.map(row)}</tbody>
        </table>
      )}
      {past.length > 0 && (
        <>
          <h2 style={{ marginTop: 22 }}>Altas recentes</h2>
          <table className="grid"><tbody>{past.map(row)}</tbody></table>
        </>
      )}
    </section>
  );
}

export function PetShop({ locale, data, onNewProduct }: SectionProps & { onNewProduct: () => void }) {
  const [cart, setCart] = useState<Record<number, number>>({});
  const [query, setQuery] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const total = data.products.reduce((sum, p) => sum + p.price_cents * (cart[p.id] ?? 0), 0);
  const sell = () => router.post('/sales', {
    items: Object.entries(cart).filter(([, q]) => q > 0)
      .map(([id, qty]) => ({ product_id: Number(id), qty })),
  } as never, { onSuccess: () => setCart({}) });

  if (!data.products.length) {
    return (
      <div className="empty">
        <p>{t(locale, 'empty')}</p>
        <button type="button" className="btn" onClick={onNewProduct}>{t(locale, 'newProduct')}</button>
      </div>
    );
  }

  const lowStockCount = data.products.filter((p) => p.stock <= 3).length;
  const q = query.trim().toLowerCase();
  const list = data.products.filter((p) => {
    if (onlyLowStock && p.stock > 3) return false;
    if (q && !`${p.name} ${p.sku ?? ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(locale, 'searchProduct')}
          aria-label={t(locale, 'searchProduct')}
        />
        {lowStockCount > 0 && (
          <button
            type="button"
            className={`filter-chip${onlyLowStock ? ' on' : ''}`}
            aria-pressed={onlyLowStock}
            onClick={() => setOnlyLowStock((v) => !v)}
          >
            <span className="num">{t(locale, 'lowStock')} ({lowStockCount})</span>
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <p>{t(locale, 'noResults')}</p>
          <button type="button" className="btn ghost" onClick={() => { setQuery(''); setOnlyLowStock(false); }}>
            {t(locale, 'clearFilters')}
          </button>
        </div>
      ) : (
        <div className="product-grid">
          {list.map((p) => (
            <article className="product" key={p.id}>
              {p.photo ? <img src={p.photo} alt={p.name} /> : <div className="photo-empty" style={{ width: '100%', height: 110 }} />}
              <div className="p-body">
                <strong>{p.name}</strong>
                <div className="p-meta">
                  <span className="num">{money(p.price_cents, locale)}</span>
                  <span className={`chip ${p.stock <= 3 ? 'warn' : 'ok'}`}>{t(locale, 'stock')}: {p.stock}</span>
                </div>
                <div className="qty">
                  <button
                    type="button"
                    aria-label={`Tirar ${p.name}`}
                    onClick={() => setCart({ ...cart, [p.id]: Math.max(0, (cart[p.id] ?? 0) - 1) })}
                  >
                    −
                  </button>
                  <strong className="num">{cart[p.id] ?? 0}</strong>
                  <button
                    type="button"
                    aria-label={`Adicionar ${p.name}`}
                    disabled={(cart[p.id] ?? 0) >= p.stock}
                    onClick={() => setCart({ ...cart, [p.id]: (cart[p.id] ?? 0) + 1 })}
                  >
                    +
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {total > 0 && (
        <div className="cart-bar">
          <span>{t(locale, 'total')}: <strong className="num">{money(total, locale)}</strong></span>
          <button type="button" className="btn" onClick={sell}>{t(locale, 'sell')}</button>
        </div>
      )}
    </>
  );
}

export function Cobrancas({ locale, data, open, chargeForm, onNewInvoice }: SectionProps & {
  onNewInvoice: () => void;
  chargeForm: (i: Invoice, mode: 'charge' | 'confirm') => React.ReactNode;
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  if (!data.invoices.length) {
    return (
      <div className="empty">
        <p>{t(locale, 'empty')}</p>
        <button type="button" className="btn" onClick={onNewInvoice}>{t(locale, 'newInvoice')}</button>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const list = data.invoices.filter((i) => {
    if (statusFilter !== 'all' && i.status !== statusFilter) return false;
    if (q && !`#${i.id} ${i.description} ${i.tutor ?? ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const hasFilters = Boolean(q) || statusFilter !== 'all';

  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(locale, 'searchInvoice')}
          aria-label={t(locale, 'searchInvoice')}
        />
        <FilterSelect
          label={t(locale, 'allStatuses')}
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: t(locale, 'allStatuses') },
            { value: 'open', label: t(locale, 'open') },
            { value: 'partial', label: t(locale, 'partial') },
            { value: 'paid', label: t(locale, 'paidStatus') },
          ]}
        />
      </div>

      {hasFilters && (
        <div className="active-chips">
          {q && (
            <button type="button" className="filter-chip" onClick={() => setQuery('')}>
              “{query}” <span aria-hidden="true">✕</span>
            </button>
          )}
          {statusFilter !== 'all' && (
            <button type="button" className="filter-chip" onClick={() => setStatusFilter('all')}>
              {t(locale, (statusFilter === 'paid' ? 'paidStatus' : statusFilter) as never)} <span aria-hidden="true">✕</span>
            </button>
          )}
          <button type="button" className="link-btn muted" onClick={() => { setQuery(''); setStatusFilter('all'); }}>
            {t(locale, 'clearFilters')}
          </button>
        </div>
      )}

      <section className="panel">
        {list.length === 0 ? <p className="hint">{t(locale, 'noResults')}</p> : (
          <table className="grid">
            <thead>
              <tr><th>Fatura</th><th>Tutor</th><th>{t(locale, 'total')}</th><th>{t(locale, 'balance')}</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {list.map((i) => {
                const balance = i.amount_cents - i.paid_cents;
                const items: MenuItem[] = [];
                if (balance > 0) {
                  items.push({ label: t(locale, 'charge'), onClick: () => open(chargeForm(i, 'charge')) });
                  items.push({ label: t(locale, 'confirmPaid'), onClick: () => open(chargeForm(i, 'confirm')) });
                }
                items.push({ label: t(locale, 'receipt'), href: `/invoices/${i.id}/receipt` });

                return (
                  <tr key={i.id}>
                    <td>
                      <strong>#{i.id}</strong> {i.description}
                      <br />
                      <small>{new Date(`${i.at}T12:00`).toLocaleDateString(locale)}{i.installments > 1 ? ` · ${i.installments}x` : ''}</small>
                      {i.pix_payload && balance > 0 && <div className="pix-box">Pix copia e cola: {i.pix_payload}</div>}
                    </td>
                    <td>{i.tutor ?? '—'}</td>
                    <td className="num">{money(i.amount_cents, locale)}</td>
                    <td className="num"><strong>{money(balance, locale)}</strong></td>
                    <td>
                      <span className={`chip ${i.status === 'paid' ? 'ok' : i.status === 'partial' ? 'warn' : 'brick'}`}>
                        {i.status === 'paid' ? '✓ ' : '● '}
                        {t(locale, (i.status === 'paid' ? 'paidStatus' : i.status) as never)}
                      </span>
                    </td>
                    <td className="col-action">
                      <ActionMenu label={`${t(locale, 'actions')} — #${i.id}`} items={items} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

export function Relatorios({ locale, data }: SectionProps) {
  const revenue = data.invoices.reduce((s, i) => s + i.paid_cents, 0);
  const openBalance = data.invoices.reduce((s, i) => s + (i.amount_cents - i.paid_cents), 0);
  const done = data.appointments.filter((a) => a.status === 'done').length;
  return (
    <div className="split">
      <section className="panel">
        <h2>Resumo</h2>
        <table className="grid">
          <tbody>
            <tr><td>{t(locale, 'paid')}</td><td className="num"><strong>{money(revenue, locale)}</strong></td></tr>
            <tr><td>{t(locale, 'balance')}</td><td className="num"><strong>{money(openBalance, locale)}</strong></td></tr>
            <tr><td>Atendimentos concluídos (7 dias)</td><td className="num"><strong>{done}</strong></td></tr>
            <tr><td>Pets cadastrados</td><td className="num"><strong>{data.pets.length}</strong></td></tr>
            <tr><td>{t(locale, 'vaccinesDue')}</td><td className="num"><strong>{data.vaccinesDue.length}</strong></td></tr>
          </tbody>
        </table>
      </section>
      <section className="panel">
        <h2>{t(locale, 'exportCsv')}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <a className="btn ghost" href="/reports/invoices.csv">Faturas e recebimentos (CSV)</a>
          <a className="btn ghost" href="/reports/appointments.csv">Agenda e atendimentos (CSV)</a>
          <a className="btn ghost" href="/reports/vaccines.csv">Vacinas e vencimentos (CSV)</a>
        </div>
      </section>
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
          <Avatar photo={data.clinic.photo} name={data.clinic.name} size={64} />
          <div>
            <h2 style={{ margin: 0 }}>{data.clinic.name}</h2>
            <p style={{ margin: '2px 0', color: 'var(--ink-2)' }}>{data.clinic.address ?? ''}<br />{data.clinic.phone ?? ''}</p>
          </div>
        </div>
        {isOwner && (
          <button type="button" className="btn ghost" style={{ marginTop: 14 }} onClick={() => open(forms.clinic())}>
            Editar clínica
          </button>
        )}
        <h2 style={{ marginTop: 24 }}>Idioma</h2>
        <LanguagePicker value={locale} onChange={(v) => router.post('/locale', { locale: v })} />
      </section>
      <section className="panel">
        <h2>Equipe</h2>
        <table className="grid">
          <thead><tr><th>Nome</th><th>Papel</th></tr></thead>
          <tbody>
            {data.staff.map((s) => (
              <tr key={s.id}>
                <td><strong>{s.name}</strong><br /><small>{s.email}</small></td>
                <td><span className="chip brick">{t(locale, s.role as never)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

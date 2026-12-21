import { router } from '@inertiajs/react';
import {
  AlertTriangle, Check, ChevronLeft, ChevronRight, Download, Edit3,
  Minus, Plus, Printer, Syringe, X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { ActionMenu, Avatar, ConfirmModal, Drawer, FilterSelect, type MenuItem } from './ui';
import { LanguagePicker } from './LanguagePicker';
import { money, t, type Key, type Locale } from '../i18n';
import type { Appointment, Invoice, PanelProps, Pet, Product, Tutor } from '../types';

export interface SectionProps {
  locale: Locale;
  data: PanelProps;
  open: (node: ReactNode) => void;
  openPetRecord: (petId: number) => void;
}

const fmtDayShort = (d: Date, locale: Locale) =>
  d.toLocaleDateString(locale, { weekday: 'short', day: '2-digit' });
const fmtDayFull = (d: Date, locale: Locale) =>
  d.toLocaleDateString(locale, { weekday: 'long', day: '2-digit', month: 'long' });
const fmtTime = (iso: string, locale: Locale) =>
  new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function statusChipClass(status: string): string {
  if (status === 'done' || status === 'paid' || status === 'discharged') return 'ok';
  if (status === 'confirmed' || status === 'partial') return 'warn';
  if (status === 'cancelled' || status === 'no_show') return 'err';
  return 'accent';
}

export function Agenda({
  locale, data, onlyType, open, openPetRecord, onNewAppointment, onNewTutor, onNewPet,
  onReschedule, onComplete, onOpenRecordForm, onOpenVaccineForm, onOpenExamForm,
}: SectionProps & {
  onlyType?: string;
  onNewAppointment: () => void;
  onNewTutor: () => void;
  onNewPet: () => void;
  onReschedule: (a: Appointment) => void;
  onComplete: (a: Appointment) => void;
  onOpenRecordForm: (p: Pet) => void;
  onOpenVaccineForm: (p: Pet) => void;
  onOpenExamForm: (p: Pet) => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    return d;
  });

  const [dayIdx, setDayIdx] = useState(0);
  const [view, setView] = useState<'vets' | 'list' | 'week'>(onlyType ? 'list' : 'vets');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [vetFilter, setVetFilter] = useState('all');
  const [showVaccines, setShowVaccines] = useState(false);
  const [drawerPetId, setDrawerPetId] = useState<number | null>(null);

  const baseList = data.appointments.filter((a) => !onlyType || a.type === onlyType);
  const q = query.trim().toLowerCase();

  const matchesFilters = (a: Appointment) => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (!onlyType && typeFilter !== 'all' && a.type !== typeFilter) return false;
    if (vetFilter !== 'all') {
      if (vetFilter === 'none' && a.vet_id !== null) return false;
      if (vetFilter !== 'none' && String(a.vet_id ?? '') !== vetFilter) return false;
    }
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

  const hasFilters = Boolean(q) || statusFilter !== 'all' || typeFilter !== 'all' || vetFilter !== 'all';
  const clearFilters = () => { setQuery(''); setStatusFilter('all'); setTypeFilter('all'); setVetFilter('all'); };

  const buildMenu = (a: Appointment): MenuItem[] => {
    const items: MenuItem[] = [];
    if (a.status === 'scheduled') {
      items.push({
        label: t(locale, 'confirmAppt'),
        onClick: () => router.patch(`/appointments/${a.id}`, { status: 'confirmed' }),
      });
    }
    if (a.status === 'scheduled' || a.status === 'confirmed') {
      items.push({
        label: t(locale, 'completeAppt'),
        onClick: () => onComplete(a),
      });
      items.push({
        label: t(locale, 'reschedule'),
        onClick: () => onReschedule(a),
      });
      items.push({
        label: t(locale, 'markNoShow'),
        onClick: () => router.patch(`/appointments/${a.id}`, { status: 'no_show' }),
      });
      items.push({
        label: t(locale, 'cancelAppt'),
        danger: true,
        onClick: () => open(
          <ConfirmModal
            title={t(locale, 'cancelAppt')}
            message={`${a.pet} · ${fmtTime(a.starts_at, locale)}`}
            confirmLabel={t(locale, 'cancelAppt')}
            cancelLabel={t(locale, 'close')}
            danger
            onConfirm={() => router.patch(`/appointments/${a.id}`, { status: 'cancelled' })}
            onClose={() => open(null)}
          />,
        ),
      });
    }
    items.push({
      label: t(locale, 'openRecord'),
      onClick: () => openPetRecord(a.pet_id),
    });
    return items;
  };

  const renderSlotCard = (a: Appointment) => (
    <article className={`vet-slot status-${a.status}`} key={a.id}>
      <div className="vet-slot-top">
        <div className="vet-slot-time">
          <time className="num">{fmtTime(a.starts_at, locale)}</time>
          <span className="num">{a.duration_min} min</span>
        </div>
        <div className="vet-slot-actions">
          <span className={`chip ${statusChipClass(a.status)}`}>{t(locale, a.status as Key)}</span>
          <ActionMenu label={`${t(locale, 'actions')} — ${a.pet}`} items={buildMenu(a)} />
        </div>
      </div>
      <div className="vet-slot-body">
        <Avatar photo={a.photo} name={a.pet} size={36} />
        <div className="vet-slot-info">
          <button type="button" className="link-btn" onClick={() => setDrawerPetId(a.pet_id)}>
            <strong>{a.pet}</strong>
          </button>
          <div className="vet-slot-sub">
            {t(locale, a.type as Key)} · {a.tutor}
          </div>
          {a.allergies && (
            <span className="slot-allergy">
              <AlertTriangle size={12} aria-hidden="true" />
              {a.allergies}
            </span>
          )}
        </div>
      </div>
    </article>
  );

  const renderRow = (a: Appointment) => (
    <div className={`agenda-row status-${a.status}`} key={a.id}>
      <div className="agenda-time">
        <time className="num">{fmtTime(a.starts_at, locale)}</time>
        <small className="num">{a.duration_min} min</small>
      </div>
      <div className="agenda-pet">
        <Avatar photo={a.photo} name={a.pet} size={36} />
        <div className="agenda-info">
          <div className="agenda-title">
            <button type="button" className="link-btn" onClick={() => setDrawerPetId(a.pet_id)}>
              <strong>{a.pet}</strong>
            </button>
            <span className="agenda-sep">·</span>
            <span className="agenda-type">{t(locale, a.type as Key)}</span>
            {a.allergies && (
              <span className="slot-allergy">
                <AlertTriangle size={12} aria-hidden="true" />
                {a.allergies}
              </span>
            )}
          </div>
          <div className="agenda-sub">
            {a.tutor}{a.vet ? ` · ${a.vet}` : ''}
          </div>
        </div>
      </div>
      <div className="agenda-end">
        <span className={`chip ${statusChipClass(a.status)}`}>{t(locale, a.status as Key)}</span>
        <ActionMenu label={`${t(locale, 'actions')} — ${a.pet}`} items={buildMenu(a)} />
      </div>
    </div>
  );

  // Build vet columns for desktop day timeline
  const vets = data.staff.filter((s) => s.role !== 'reception');
  const vetColumns = [
    ...vets.map((v) => ({
      id: String(v.id),
      name: v.name,
      roleLabel: t(locale, v.role as Key),
      slots: daySlots.filter((a) => a.vet_id === v.id),
    })),
    {
      id: 'none',
      name: t(locale, 'unassignedTeam'),
      roleLabel: t(locale, 'banhotosa'),
      slots: daySlots.filter((a) => a.vet_id === null),
    },
  ].filter((c) => c.slots.length > 0 || (vetFilter === 'all' && c.id !== 'none'));

  const drawerPet = drawerPetId ? data.pets.find((p) => p.id === drawerPetId) ?? null : null;
  const showOnboarding = !onlyType && (data.tutors.length === 0 || data.pets.length === 0);

  return (
    <>
      {showOnboarding && (
        <section className="panel onboarding-panel" aria-label={t(locale, 'onboardingTitle')}>
          <div className="onboarding-head">
            <h2>{t(locale, 'onboardingTitle')}</h2>
            <p>{t(locale, 'onboardingSub')}</p>
          </div>
          <div className="onboarding-steps">
            <button type="button" className={`step-btn${data.tutors.length > 0 ? ' is-done' : ''}`} onClick={onNewTutor}>
              {data.tutors.length > 0 && <Check size={15} aria-hidden="true" />}
              <span>{t(locale, 'stepTutor')}</span>
            </button>
            <button type="button" className={`step-btn${data.pets.length > 0 ? ' is-done' : ''}`} onClick={onNewPet} disabled={data.tutors.length === 0}>
              {data.pets.length > 0 && <Check size={15} aria-hidden="true" />}
              <span>{t(locale, 'stepPet')}</span>
            </button>
            <button type="button" className="step-btn" onClick={onNewAppointment} disabled={data.pets.length === 0}>
              <span>{t(locale, 'stepAppt')}</span>
            </button>
          </div>
        </section>
      )}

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
            { value: 'confirmed', label: t(locale, 'confirmed') },
            { value: 'done', label: t(locale, 'done') },
            { value: 'no_show', label: t(locale, 'no_show') },
            { value: 'cancelled', label: t(locale, 'cancelled') },
          ]}
        />
        {!onlyType && (
          <FilterSelect
            label={t(locale, 'allTypes')}
            value={typeFilter}
            onChange={setTypeFilter}
            options={[
              { value: 'all', label: t(locale, 'allTypes') },
              { value: 'consulta', label: t(locale, 'consulta') },
              { value: 'retorno', label: t(locale, 'retorno') },
              { value: 'banho_tosa', label: t(locale, 'banho_tosa') },
              { value: 'cirurgia', label: t(locale, 'cirurgia') },
            ]}
          />
        )}
        {!onlyType && vets.length > 0 && (
          <FilterSelect
            label={t(locale, 'allVets')}
            value={vetFilter}
            onChange={setVetFilter}
            options={[
              { value: 'all', label: t(locale, 'allVets') },
              ...vets.map((v) => ({ value: String(v.id), label: v.name })),
              { value: 'none', label: t(locale, 'unassignedTeam') },
            ]}
          />
        )}
        <div className="seg" role="group" aria-label={t(locale, 'agenda')}>
          {!onlyType && (
            <button type="button" className={view === 'vets' ? 'on' : ''} onClick={() => setView('vets')}>
              {t(locale, 'dayView')}
            </button>
          )}
          <button type="button" className={view === 'list' ? 'on' : ''} onClick={() => setView('list')}>
            {t(locale, 'listView')}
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
            <Syringe size={14} aria-hidden="true" />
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
              <tr>
                <th>{t(locale, 'petLabel')}</th>
                <th>{t(locale, 'tutorLabel')}</th>
                <th>{t(locale, 'vaccineNameLabel')}</th>
                <th>{t(locale, 'nextDueLabel')}</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.vaccinesDue.map((v) => (
                <tr key={v.id}>
                  <td>
                    <button type="button" className="link-btn" onClick={() => openPetRecord(v.pet_id)}>
                      <strong>{v.pet}</strong>
                    </button>
                  </td>
                  <td>{v.tutor}</td>
                  <td>{v.name}</td>
                  <td className="num">{new Date(`${v.next_due_at}T12:00`).toLocaleDateString(locale)}</td>
                  <td className="hint">{v.reminded ? t(locale, 'reminderSent') : t(locale, 'reminderQueued')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {hasFilters && (
        <div className="active-chips">
          {q && (
            <button type="button" className="filter-chip" onClick={() => setQuery('')}>
              “{query}” <X size={13} aria-hidden="true" />
            </button>
          )}
          {statusFilter !== 'all' && (
            <button type="button" className="filter-chip" onClick={() => setStatusFilter('all')}>
              {t(locale, statusFilter as Key)} <X size={13} aria-hidden="true" />
            </button>
          )}
          {typeFilter !== 'all' && (
            <button type="button" className="filter-chip" onClick={() => setTypeFilter('all')}>
              {t(locale, typeFilter as Key)} <X size={13} aria-hidden="true" />
            </button>
          )}
          {vetFilter !== 'all' && (
            <button type="button" className="filter-chip" onClick={() => setVetFilter('all')}>
              {vets.find((v) => String(v.id) === vetFilter)?.name ?? t(locale, 'unassignedTeam')} <X size={13} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="link-btn muted" onClick={clearFilters}>
            {t(locale, 'clearFilters')}
          </button>
        </div>
      )}

      {view !== 'week' && (
        <section className="panel">
          <div className="day-nav">
            <button
              type="button"
              className="icon-btn"
              aria-label={t(locale, 'prevDay')}
              disabled={dayIdx === 0}
              onClick={() => setDayIdx((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <div className="day-pills" role="tablist" aria-label={t(locale, 'agenda')}>
              {days.map((d, i) => (
                <button
                  type="button"
                  key={d.toISOString()}
                  role="tab"
                  aria-selected={dayIdx === i}
                  className={`day-pill${dayIdx === i ? ' on' : ''}`}
                  onClick={() => setDayIdx(i)}
                >
                  <span>{i === 0 ? t(locale, 'today') : fmtDayShort(d, locale)}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label={t(locale, 'nextDay')}
              disabled={dayIdx === days.length - 1}
              onClick={() => setDayIdx((i) => Math.min(days.length - 1, i + 1))}
            >
              <ChevronRight size={16} aria-hidden="true" />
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
                <button type="button" className="btn" onClick={onNewAppointment}>
                  {t(locale, onlyType === 'banho_tosa' ? 'newGrooming' : 'newAppointment')}
                </button>
              )}
            </div>
          ) : view === 'vets' ? (
            <div className="vet-board">
              {vetColumns.map((col) => (
                <div className="vet-col" key={col.id}>
                  <div className="vet-col-head">
                    <strong>{col.name}</strong>
                    <span>{col.roleLabel}</span>
                  </div>
                  {col.slots.length === 0 ? (
                    <p className="vet-col-empty">{t(locale, 'noDayAppointments')}</p>
                  ) : (
                    <div className="vet-col-slots">{col.slots.map(renderSlotCard)}</div>
                  )}
                </div>
              ))}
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
              <button type="button" className="btn" onClick={onNewAppointment}>
                {t(locale, onlyType === 'banho_tosa' ? 'newGrooming' : 'newAppointment')}
              </button>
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

      {drawerPet && (
        <Drawer
          title={drawerPet.name}
          subtitle={`${drawerPet.species}${drawerPet.breed ? ` · ${drawerPet.breed}` : ''}${drawerPet.weight_kg ? ` · ${drawerPet.weight_kg} kg` : ''} · ${drawerPet.tutor.name}`}
          onClose={() => setDrawerPetId(null)}
          closeLabel={t(locale, 'close')}
        >
          <div className="drawer-pet-head">
            <Avatar photo={drawerPet.photo} name={drawerPet.name} size={56} />
            <div className="drawer-pet-actions">
              {data.me.role !== 'reception' && (
                <button type="button" className="btn" onClick={() => { setDrawerPetId(null); onOpenRecordForm(drawerPet); }}>
                  {t(locale, 'evolution')}
                </button>
              )}
              <button type="button" className="btn ghost" onClick={() => { setDrawerPetId(null); openPetRecord(drawerPet.id); }}>
                {t(locale, 'openRecord')}
              </button>
            </div>
          </div>
          {drawerPet.allergies && (
            <div className="allergy-banner" role="note">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>{t(locale, 'allergies')}: <strong>{drawerPet.allergies}</strong></span>
            </div>
          )}
          <div className="drawer-section">
            <div className="day-header">
              <h3>{t(locale, 'vaccines')}</h3>
              <button type="button" className="link-btn" onClick={() => { setDrawerPetId(null); onOpenVaccineForm(drawerPet); }}>
                {t(locale, 'addVaccine')}
              </button>
            </div>
            {drawerPet.vaccines.length === 0 ? <p className="hint">{t(locale, 'empty')}</p> : (
              <ul className="drawer-list">
                {drawerPet.vaccines.map((v) => (
                  <li key={v.id}>
                    <strong>{v.name}</strong>
                    <span className="num">{new Date(`${v.next_due_at}T12:00`).toLocaleDateString(locale)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="drawer-section">
            <div className="day-header">
              <h3>{t(locale, 'prontuario')}</h3>
              <button type="button" className="link-btn" onClick={() => { setDrawerPetId(null); onOpenExamForm(drawerPet); }}>
                {t(locale, 'attachExam')}
              </button>
            </div>
            {drawerPet.records.length === 0 ? <p className="hint">{t(locale, 'empty')}</p> : (
              drawerPet.records.slice(0, 3).map((r) => (
                <article className="record-entry" key={r.id}>
                  <h4>{r.diagnosis ?? t(locale, 'consulta')}</h4>
                  <div className="meta num">{new Date(r.at).toLocaleString(locale)} · {r.vet}</div>
                  <p>{r.evolution}</p>
                  {r.prescriptions.map((rx) => (
                    <a key={rx.id} className="btn ghost" href={`/prescriptions/${rx.id}/print`} target="_blank" rel="noreferrer">
                      <Printer size={14} aria-hidden="true" />
                      {t(locale, 'printRx')}
                    </a>
                  ))}
                </article>
              ))
            )}
          </div>
        </Drawer>
      )}
    </>
  );
}

export function Prontuario({ locale, data, open, forms, initialPetId, onNewPet, onEditPet }: SectionProps & {
  initialPetId?: number | null;
  onNewPet: () => void;
  onEditPet: (p: Pet) => void;
  forms: { record: (p: Pet) => ReactNode; vaccine: (p: Pet) => ReactNode; exam: (p: Pet) => ReactNode };
}) {
  const defaultId = [...data.pets].sort(
    (a, b) =>
      (b.records.length + b.records.reduce((n, r) => n + r.prescriptions.length, 0))
      - (a.records.length + a.records.reduce((n, r) => n + r.prescriptions.length, 0)),
  )[0]?.id ?? null;

  const [selected, setSelected] = useState<number | null>(initialPetId ?? defaultId);
  const [query, setQuery] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('all');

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

  const speciesList = Array.from(new Set(data.pets.map((p) => p.species)));
  const q = query.trim().toLowerCase();
  const filtered = data.pets.filter((p) => {
    if (speciesFilter !== 'all' && p.species !== speciesFilter) return false;
    if (q && !`${p.name} ${p.species} ${p.breed ?? ''} ${p.tutor.name}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const pet = filtered.find((p) => p.id === selected) ?? filtered[0] ?? data.pets[0];
  const canTreat = data.me.role !== 'reception';

  const secondaryItems: MenuItem[] = [
    { label: t(locale, 'editPet'), onClick: () => onEditPet(pet) },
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
        {speciesList.length > 1 && (
          <FilterSelect
            label={t(locale, 'allSpecies')}
            value={speciesFilter}
            onChange={setSpeciesFilter}
            options={[
              { value: 'all', label: t(locale, 'allSpecies') },
              ...speciesList.map((s) => ({ value: s, label: s })),
            ]}
          />
        )}
        <div className="pet-list" role="listbox" aria-label={t(locale, 'petLabel')}>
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
                <p className="pet-meta">
                  {pet.species}{pet.breed ? ` · ${pet.breed}` : ''}
                  {pet.weight_kg ? ` · ${t(locale, 'weight')} ${pet.weight_kg} kg` : ''}
                  <br />{t(locale, 'tutorLabel')}: {pet.tutor.name}{pet.tutor.phone ? ` · ${pet.tutor.phone}` : ''}
                </p>
                {pet.allergies && (
                  <span className="chip err">
                    <AlertTriangle size={13} aria-hidden="true" />
                    {t(locale, 'allergies')}: {pet.allergies}
                  </span>
                )}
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
          <div className="day-header">
            <h2>{t(locale, 'vaccines')}</h2>
            <button type="button" className="link-btn" onClick={() => open(forms.vaccine(pet))}>
              {t(locale, 'addVaccine')}
            </button>
          </div>
          {pet.vaccines.length === 0 ? <p className="hint">{t(locale, 'empty')}</p> : (
            <table className="grid">
              <thead>
                <tr>
                  <th>{t(locale, 'vaccineNameLabel')}</th>
                  <th>{t(locale, 'appliedAtLabel')}</th>
                  <th>{t(locale, 'nextDueLabel')}</th>
                </tr>
              </thead>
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
          <h2>{t(locale, 'evolutionLabel')}</h2>
          {pet.records.length === 0 && <p className="hint">{t(locale, 'empty')}</p>}
          {pet.records.map((r) => (
            <article className="record-entry" key={r.id}>
              <h3>{r.diagnosis ?? t(locale, 'consulta')}</h3>
              <div className="meta num">{new Date(r.at).toLocaleString(locale)} · {r.vet}</div>
              <p>{r.evolution}</p>
              {r.prescriptions.map((rx) => (
                <div key={rx.id}>
                  <div className="rx">{rx.content}</div>
                  <a className="btn ghost" href={`/prescriptions/${rx.id}/print`} target="_blank" rel="noreferrer">
                    <Printer size={14} aria-hidden="true" />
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
            <ul className="exams-list">
              {pet.exams.map((e) => (
                <li key={e.id}>
                  <a href={e.url} target="_blank" rel="noreferrer">{e.name}</a>
                  <span className="hint num"> · {new Date(`${e.at}T12:00`).toLocaleDateString(locale)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

export function Tutores({ locale, data, onNewTutor, onEditTutor }: SectionProps & {
  onNewTutor: () => void;
  onEditTutor: (tutor: Tutor) => void;
}) {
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
            <thead>
              <tr>
                <th>{t(locale, 'tutorLabel')}</th>
                <th>{t(locale, 'phoneLabel')}</th>
                <th>Pets</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.id}>
                  <td><span className="row-flex"><Avatar photo={x.photo} name={x.name} size={36} /><strong>{x.name}</strong></span></td>
                  <td>{x.phone ?? ''}{x.email ? <><br /><small className="hint">{x.email}</small></> : null}</td>
                  <td className="num">{x.pets_count}</td>
                  <td className="col-action">
                    <button type="button" className="icon-btn" aria-label={`${t(locale, 'editTutor')} — ${x.name}`} onClick={() => onEditTutor(x)}>
                      <Edit3 size={15} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

export function Internacao({ locale, data, open, onAdmit }: SectionProps & { onAdmit: () => void }) {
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
          <span><strong>{h.pet}</strong><br /><small className="hint">{h.tutor}</small></span>
        </span>
      </td>
      <td><span className="chip accent">{h.kennel}</span></td>
      <td>{h.reason}</td>
      <td className="num">{new Date(h.admitted_at).toLocaleString(locale)}</td>
      <td className="col-action">
        {h.status === 'admitted' ? (
          <ActionMenu
            label={`${t(locale, 'actions')} — ${h.pet}`}
            items={[{
              label: t(locale, 'discharge'),
              onClick: () => open(
                <ConfirmModal
                  title={t(locale, 'discharge')}
                  message={`${h.pet} · ${h.kennel}`}
                  confirmLabel={t(locale, 'discharge')}
                  cancelLabel={t(locale, 'cancel')}
                  onConfirm={() => router.patch(`/hospitalizations/${h.id}/discharge`)}
                  onClose={() => open(null)}
                />,
              ),
            }]}
          />
        ) : (
          <span className="chip ok">
            <Check size={12} aria-hidden="true" />
            {t(locale, 'discharged')}
          </span>
        )}
      </td>
    </tr>
  );

  return (
    <section className="panel">
      <h2>{t(locale, 'admitted')} ({active.length})</h2>
      {active.length === 0 ? <p className="hint">{t(locale, 'empty')}</p> : (
        <table className="grid">
          <thead>
            <tr>
              <th>{t(locale, 'petLabel')}</th>
              <th>{t(locale, 'kennelLabel')}</th>
              <th>{t(locale, 'reasonLabel')}</th>
              <th>{t(locale, 'dateTimeLabel')}</th>
              <th />
            </tr>
          </thead>
          <tbody>{active.map(row)}</tbody>
        </table>
      )}
      {past.length > 0 && (
        <>
          <h2 style={{ marginTop: 22 }}>{t(locale, 'discharged')}</h2>
          <table className="grid"><tbody>{past.map(row)}</tbody></table>
        </>
      )}
    </section>
  );
}

export function PetShop({ locale, data, onNewProduct, onEditProduct }: SectionProps & {
  onNewProduct: () => void;
  onEditProduct: (p: Product) => void;
}) {
  const [cart, setCart] = useState<Record<number, number>>({});
  const [tutorId, setTutorId] = useState('');
  const [query, setQuery] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const total = data.products.reduce((sum, p) => sum + p.price_cents * (cart[p.id] ?? 0), 0);
  const sell = () => router.post('/sales', {
    tutor_id: tutorId ? Number(tutorId) : null,
    items: Object.entries(cart).filter(([, q]) => q > 0).map(([id, qty]) => ({ product_id: Number(id), qty })),
  } as never, { onSuccess: () => { setCart({}); setTutorId(''); } });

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
              {p.photo ? <img src={p.photo} alt={p.name} /> : <div className="photo-empty product-photo-empty" />}
              <div className="p-body">
                <div className="p-head">
                  <strong>{p.name}</strong>
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm"
                    aria-label={`${t(locale, 'editProduct')} — ${p.name}`}
                    onClick={() => onEditProduct(p)}
                  >
                    <Edit3 size={14} aria-hidden="true" />
                  </button>
                </div>
                <div className="p-meta">
                  <span className="num">{money(p.price_cents, locale)}</span>
                  <span className={`chip ${p.stock <= 3 ? 'warn' : 'ok'}`}>{t(locale, 'stock')}: {p.stock}</span>
                </div>
                <div className="qty">
                  <button
                    type="button"
                    aria-label={`Remover ${p.name}`}
                    disabled={(cart[p.id] ?? 0) === 0}
                    onClick={() => setCart({ ...cart, [p.id]: Math.max(0, (cart[p.id] ?? 0) - 1) })}
                  >
                    <Minus size={14} aria-hidden="true" />
                  </button>
                  <strong className="num">{cart[p.id] ?? 0}</strong>
                  <button
                    type="button"
                    aria-label={`Adicionar ${p.name}`}
                    disabled={(cart[p.id] ?? 0) >= p.stock}
                    onClick={() => setCart({ ...cart, [p.id]: (cart[p.id] ?? 0) + 1 })}
                  >
                    <Plus size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {total > 0 && (
        <div className="cart-bar">
          <div className="cart-bar-left">
            <span>{t(locale, 'total')}: <strong className="num">{money(total, locale)}</strong></span>
            {data.tutors.length > 0 && (
              <FilterSelect
                label={t(locale, 'tutorLabel')}
                value={tutorId}
                onChange={setTutorId}
                options={[
                  { value: '', label: `${t(locale, 'tutorLabel')}: —` },
                  ...data.tutors.map((x) => ({ value: String(x.id), label: x.name })),
                ]}
              />
            )}
          </div>
          <button type="button" className="btn" onClick={sell}>{t(locale, 'sell')}</button>
        </div>
      )}
    </>
  );
}

export function Cobrancas({ locale, data, open, chargeForm, onNewInvoice }: SectionProps & {
  onNewInvoice: () => void;
  chargeForm: (i: Invoice, mode: 'charge' | 'confirm') => ReactNode;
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
  const statusLabel = (s: string) => t(locale, (s === 'paid' ? 'paidStatus' : s === 'cancelled' ? 'cancelledInvoice' : s) as Key);

  return (
    <>
      {!data.paymentConfig.configured && (
        <div className="warn-banner" role="note" style={{ marginBottom: 12 }}>
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{t(locale, 'providerUnconfigured')} ({data.paymentConfig.provider})</span>
        </div>
      )}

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
            { value: 'cancelled', label: t(locale, 'cancelledInvoice') },
          ]}
        />
      </div>

      {hasFilters && (
        <div className="active-chips">
          {q && (
            <button type="button" className="filter-chip" onClick={() => setQuery('')}>
              “{query}” <X size={13} aria-hidden="true" />
            </button>
          )}
          {statusFilter !== 'all' && (
            <button type="button" className="filter-chip" onClick={() => setStatusFilter('all')}>
              {statusLabel(statusFilter)} <X size={13} aria-hidden="true" />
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
              <tr>
                <th>{t(locale, 'descriptionLabel')}</th>
                <th>{t(locale, 'tutorLabel')}</th>
                <th>{t(locale, 'total')}</th>
                <th>{t(locale, 'balance')}</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((i) => {
                const balance = i.status === 'cancelled' ? 0 : Math.max(0, i.amount_cents - i.paid_cents);
                const items: MenuItem[] = [];
                if (i.status !== 'cancelled' && balance > 0) {
                  items.push({ label: t(locale, 'charge'), onClick: () => open(chargeForm(i, 'charge')) });
                  items.push({ label: t(locale, 'confirmPaid'), onClick: () => open(chargeForm(i, 'confirm')) });
                }
                items.push({ label: t(locale, 'receipt'), href: `/invoices/${i.id}/receipt` });
                if (i.status === 'open' || i.status === 'partial') {
                  items.push({
                    label: t(locale, 'cancelInvoice'),
                    danger: true,
                    onClick: () => open(
                      <ConfirmModal
                        title={t(locale, 'cancelInvoice')}
                        message={`#${i.id} · ${i.description}`}
                        confirmLabel={t(locale, 'cancelInvoice')}
                        cancelLabel={t(locale, 'close')}
                        danger
                        onConfirm={() => router.patch(`/invoices/${i.id}/cancel`)}
                        onClose={() => open(null)}
                      />,
                    ),
                  });
                }

                return (
                  <tr key={i.id}>
                    <td>
                      <strong>#{i.id}</strong> {i.description}
                      <br />
                      <small className="hint num">
                        {new Date(`${i.at}T12:00`).toLocaleDateString(locale)}
                        {i.installments > 1 ? ` · ${i.installments}x` : ''}
                        {i.paid_cents > 0 ? ` · ${t(locale, 'paid')}: ${money(i.paid_cents, locale)}` : ''}
                      </small>
                      {i.pix_payload && balance > 0 && <div className="pix-box">Pix: {i.pix_payload}</div>}
                    </td>
                    <td>{i.tutor ?? '—'}</td>
                    <td className="num">{money(i.amount_cents, locale)}</td>
                    <td className="num"><strong>{money(balance, locale)}</strong></td>
                    <td>
                      <span className={`chip ${statusChipClass(i.status)}`}>{statusLabel(i.status)}</span>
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
  const openBalance = data.invoices.filter((i) => i.status !== 'cancelled').reduce((s, i) => s + Math.max(0, i.amount_cents - i.paid_cents), 0);
  const done = data.appointments.filter((a) => a.status === 'done').length;

  return (
    <div className="split">
      <section className="panel">
        <h2>{t(locale, 'relatorios')}</h2>
        <table className="grid">
          <tbody>
            <tr><td>{t(locale, 'paid')}</td><td className="num"><strong>{money(revenue, locale)}</strong></td></tr>
            <tr><td>{t(locale, 'balance')}</td><td className="num"><strong>{money(openBalance, locale)}</strong></td></tr>
            <tr><td>{t(locale, 'done')} (7d)</td><td className="num"><strong>{done}</strong></td></tr>
            <tr><td>{t(locale, 'prontuario')}</td><td className="num"><strong>{data.pets.length}</strong></td></tr>
            <tr><td>{t(locale, 'vaccinesDue')}</td><td className="num"><strong>{data.vaccinesDue.length}</strong></td></tr>
          </tbody>
        </table>
      </section>
      <section className="panel">
        <h2>{t(locale, 'exportCsv')}</h2>
        <div className="export-list">
          <a className="btn ghost" href="/reports/invoices.csv">
            <Download size={15} aria-hidden="true" />
            {t(locale, 'cobrancas')} (CSV)
          </a>
          <a className="btn ghost" href="/reports/appointments.csv">
            <Download size={15} aria-hidden="true" />
            {t(locale, 'agenda')} (CSV)
          </a>
          <a className="btn ghost" href="/reports/vaccines.csv">
            <Download size={15} aria-hidden="true" />
            {t(locale, 'vaccines')} (CSV)
          </a>
          <a className="btn" href="/reports/backup.json">
            <Download size={15} aria-hidden="true" />
            {t(locale, 'exportBackup')}
          </a>
        </div>
      </section>
    </div>
  );
}

export function Clinica({ locale, data, open, forms }: SectionProps & {
  forms: { clinic: () => ReactNode; staff: () => ReactNode };
}) {
  const isOwner = data.me.role === 'owner';
  return (
    <div className="split">
      <section className="panel">
        <div className="row-flex">
          <Avatar photo={data.clinic.photo} name={data.clinic.name} size={64} />
          <div>
            <h2 style={{ margin: 0 }}>{data.clinic.name}</h2>
            <p className="pet-meta">{data.clinic.address ?? ''}<br />{data.clinic.phone ?? ''}</p>
          </div>
        </div>
        {isOwner && (
          <button type="button" className="btn ghost" style={{ marginTop: 14 }} onClick={() => open(forms.clinic())}>
            <Edit3 size={15} aria-hidden="true" />
            {t(locale, 'editClinic')}
          </button>
        )}
        <h2 style={{ marginTop: 24 }}>{t(locale, 'languageLabel')}</h2>
        <LanguagePicker value={locale} align="start" onChange={(v) => router.post('/locale', { locale: v })} />
      </section>
      <section className="panel">
        <h2>{t(locale, 'clinica')}</h2>
        <table className="grid">
          <thead><tr><th>{t(locale, 'nameLabel')}</th><th>{t(locale, 'roleLabel')}</th></tr></thead>
          <tbody>
            {data.staff.map((s) => (
              <tr key={s.id}>
                <td><strong>{s.name}</strong><br /><small className="hint">{s.email}</small></td>
                <td><span className="chip accent">{t(locale, s.role as Key)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

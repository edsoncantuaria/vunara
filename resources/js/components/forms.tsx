import { router } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { DateTimeField, Field, FileField, Modal, PhotoField, Segmented, Select } from './ui';
import { money, t, type Locale } from '../i18n';
import type { Appointment, Invoice, PanelProps, Pet, Product, Tutor } from '../types';

export type Ctx = { locale: Locale; data: PanelProps; close: () => void };
type Values = Record<string, string>;

function useForm(initial: Values) {
  const [values, setValues] = useState(initial);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }));
  const submit = (
    url: string,
    extra: Record<string, string | number | null> = {},
    onDone?: () => void,
    method: 'post' | 'patch' = 'post',
  ) => {
    setBusy(true);
    const payload: Record<string, string | number | File | null> = { ...values, ...extra };
    if (photo) payload.photo = photo;
    if (method === 'patch') {
      if (photo) {
        payload._method = 'PATCH';
        router.post(url, payload as never, {
          forceFormData: true,
          onSuccess: () => { onDone?.(); },
          onFinish: () => setBusy(false),
        });
      } else {
        router.patch(url, payload as never, {
          onSuccess: () => { onDone?.(); },
          onFinish: () => setBusy(false),
        });
      }
      return;
    }
    router.post(url, payload as never, {
      forceFormData: Boolean(photo),
      onSuccess: () => { onDone?.(); },
      onFinish: () => setBusy(false),
    });
  };
  return { values, set, photo, setPhoto, busy, submit };
}

function Shell({ title, ctx, children, onSubmit, submitLabel, busy }: {
  title: string; ctx: Ctx; children: ReactNode; onSubmit: () => void; submitLabel: string; busy?: boolean;
}) {
  const errors = ctx.data.errors ?? {};
  const first = Object.values(errors)[0];
  return (
    <Modal title={title} onClose={ctx.close} closeLabel={t(ctx.locale, 'close')}>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
        {children}
        {first && <p className="error" role="alert">{first}</p>}
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={ctx.close}>{t(ctx.locale, 'cancel')}</button>
          <button type="submit" className="btn" disabled={busy}>{submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

const petOptions = (ctx: Ctx) => ctx.data.pets.map((p) => ({ value: String(p.id), label: `${p.name} · ${p.tutor.name}` }));
const tutorOptions = (ctx: Ctx) => ctx.data.tutors.map((x) => ({ value: String(x.id), label: x.name }));
const vetOptions = (ctx: Ctx) => [
  { value: '', label: t(ctx.locale, 'unassignedTeam') },
  ...ctx.data.staff.filter((s) => s.role !== 'reception').map((s) => ({ value: String(s.id), label: s.name })),
];

export function TutorForm({ ctx, tutor }: { ctx: Ctx; tutor?: Tutor }) {
  const f = useForm({
    name: tutor?.name ?? '',
    email: tutor?.email ?? '',
    phone: tutor?.phone ?? '',
  });
  return (
    <Shell
      title={tutor ? t(ctx.locale, 'editTutor') : t(ctx.locale, 'newTutor')}
      ctx={ctx}
      submitLabel={t(ctx.locale, 'save')}
      busy={f.busy}
      onSubmit={() => f.submit(tutor ? `/tutors/${tutor.id}` : '/tutors', {}, ctx.close, tutor ? 'patch' : 'post')}
    >
      <PhotoField label={t(ctx.locale, 'photoLabel')} locale={ctx.locale} initialUrl={tutor?.photo} onChange={f.setPhoto} />
      <Field label={t(ctx.locale, 'nameLabel')}>
        <input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'emailLabel')}>
        <input type="email" value={f.values.email} onChange={(e) => f.set('email', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'phoneLabel')}>
        <input value={f.values.phone} onChange={(e) => f.set('phone', e.target.value)} />
      </Field>
    </Shell>
  );
}

export function PetForm({ ctx, pet }: { ctx: Ctx; pet?: Pet }) {
  const f = useForm({
    tutor_id: pet ? String(pet.tutor.id) : (ctx.data.tutors[0] ? String(ctx.data.tutors[0].id) : ''),
    name: pet?.name ?? '',
    species: pet?.species ?? 'Cão',
    breed: pet?.breed ?? '',
    weight_kg: pet?.weight_kg ? String(pet.weight_kg) : '',
    allergies: pet?.allergies ?? '',
    birth_date: pet?.birth_date ? String(pet.birth_date).slice(0, 10) : '',
  });
  return (
    <Shell
      title={pet ? t(ctx.locale, 'editPet') : t(ctx.locale, 'newPet')}
      ctx={ctx}
      submitLabel={t(ctx.locale, 'save')}
      busy={f.busy}
      onSubmit={() => f.submit(pet ? `/pets/${pet.id}` : '/pets', {}, ctx.close, pet ? 'patch' : 'post')}
    >
      <PhotoField label={t(ctx.locale, 'photoLabel')} locale={ctx.locale} initialUrl={pet?.photo} onChange={f.setPhoto} />
      <Select
        label={t(ctx.locale, 'tutorLabel')}
        required
        value={f.values.tutor_id}
        onChange={(v) => f.set('tutor_id', v)}
        options={tutorOptions(ctx)}
        placeholder={t(ctx.locale, 'chooseOption')}
      />
      <Field label={t(ctx.locale, 'nameLabel')}>
        <input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} />
      </Field>
      <Segmented
        label={t(ctx.locale, 'speciesLabel')}
        value={f.values.species}
        onChange={(v) => f.set('species', v)}
        options={['Cão', 'Gato', 'Ave', 'Roedor', 'Outro'].map((s) => ({ value: s, label: s }))}
      />
      <Field label={t(ctx.locale, 'breedLabel')}>
        <input value={f.values.breed} onChange={(e) => f.set('breed', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'weightLabel')}>
        <input inputMode="decimal" value={f.values.weight_kg} onChange={(e) => f.set('weight_kg', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'allergies')}>
        <input value={f.values.allergies} onChange={(e) => f.set('allergies', e.target.value)} placeholder="Dipirona, frango…" />
      </Field>
      <DateTimeField
        label={t(ctx.locale, 'birthDateLabel')}
        value={f.values.birth_date}
        onChange={(v) => f.set('birth_date', v.slice(0, 10))}
        locale={ctx.locale}
        dateOnly
      />
    </Shell>
  );
}

function toLocalDateTimeInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (!iso) {
    d.setMinutes(0, 0, 0);
    d.setHours(Math.min(18, d.getHours() + 1));
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AppointmentForm({ ctx, fixedType, appointment }: {
  ctx: Ctx; fixedType?: string; appointment?: Appointment;
}) {
  const f = useForm({
    pet_id: appointment ? String(appointment.pet_id) : (ctx.data.pets[0] ? String(ctx.data.pets[0].id) : ''),
    vet_id: appointment?.vet_id ? String(appointment.vet_id) : '',
    type: appointment?.type ?? fixedType ?? 'consulta',
    duration_min: String(appointment?.duration_min ?? 30),
    notes: appointment?.notes ?? '',
    starts_at: toLocalDateTimeInput(appointment?.starts_at),
  });
  return (
    <Shell
      title={appointment ? `${t(ctx.locale, 'reschedule')} — ${appointment.pet}` : t(ctx.locale, fixedType === 'banho_tosa' ? 'newGrooming' : 'newAppointment')}
      ctx={ctx}
      submitLabel={t(ctx.locale, 'save')}
      busy={f.busy}
      onSubmit={() => f.submit(
        appointment ? `/appointments/${appointment.id}` : '/appointments',
        { vet_id: f.values.vet_id || null },
        ctx.close,
        appointment ? 'patch' : 'post',
      )}
    >
      {!appointment && (
        <Select
          label={t(ctx.locale, 'petLabel')}
          required
          value={f.values.pet_id}
          onChange={(v) => f.set('pet_id', v)}
          options={petOptions(ctx)}
          placeholder={t(ctx.locale, 'chooseOption')}
        />
      )}
      {!fixedType && (
        <Segmented
          label={t(ctx.locale, 'typeLabel')}
          value={f.values.type}
          onChange={(v) => f.set('type', v)}
          options={(['consulta', 'retorno', 'banho_tosa', 'cirurgia'] as const).map((k) => ({ value: k, label: t(ctx.locale, k) }))}
        />
      )}
      <Select
        label={t(ctx.locale, 'vetLabel')}
        value={f.values.vet_id}
        onChange={(v) => f.set('vet_id', v)}
        options={vetOptions(ctx)}
        placeholder={t(ctx.locale, 'unassignedTeam')}
      />
      <DateTimeField
        label={t(ctx.locale, 'dateTimeLabel')}
        value={f.values.starts_at}
        onChange={(v) => f.set('starts_at', v)}
        locale={ctx.locale}
      />
      <Segmented
        label={t(ctx.locale, 'durationLabel')}
        value={f.values.duration_min}
        onChange={(v) => f.set('duration_min', v)}
        options={[15, 30, 45, 60, 90].map((m) => ({ value: String(m), label: `${m} min` }))}
      />
      <Field label={t(ctx.locale, 'notesLabel')}>
        <input value={f.values.notes} onChange={(e) => f.set('notes', e.target.value)} />
      </Field>
    </Shell>
  );
}

export function CompleteAppointmentForm({ ctx, appointment }: { ctx: Ctx; appointment: Appointment }) {
  const canTreat = ctx.data.me.role !== 'reception';
  const f = useForm({
    diagnosis: '',
    evolution: '',
    prescription: '',
    charge_amount: '',
    follow_up_starts_at: '',
  });
  const chargeCents = Math.round(parseFloat(f.values.charge_amount.replace(',', '.')) * 100) || 0;

  return (
    <Shell
      title={`${t(ctx.locale, 'completeAppt')} — ${appointment.pet}`}
      ctx={ctx}
      submitLabel={t(ctx.locale, 'completeAppt')}
      busy={f.busy}
      onSubmit={() => f.submit(
        `/appointments/${appointment.id}/complete`,
        {
          charge_amount_cents: chargeCents,
          follow_up_starts_at: f.values.follow_up_starts_at || null,
        },
        ctx.close,
      )}
    >
      {appointment.allergies && (
        <div className="allergy-banner" role="note">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{t(ctx.locale, 'allergies')}: <strong>{appointment.allergies}</strong></span>
        </div>
      )}
      {canTreat && appointment.type !== 'banho_tosa' && (
        <>
          <Field label={t(ctx.locale, 'diagnosisLabel')}>
            <input value={f.values.diagnosis} onChange={(e) => f.set('diagnosis', e.target.value)} />
          </Field>
          <Field label={t(ctx.locale, 'evolutionLabel')}>
            <textarea value={f.values.evolution} onChange={(e) => f.set('evolution', e.target.value)} />
          </Field>
          <Field label={t(ctx.locale, 'prescription')}>
            <textarea value={f.values.prescription} onChange={(e) => f.set('prescription', e.target.value)} />
          </Field>
        </>
      )}
      <Field label={t(ctx.locale, 'chargeNowLabel')}>
        <input inputMode="decimal" value={f.values.charge_amount} onChange={(e) => f.set('charge_amount', e.target.value)} placeholder="180,00" />
      </Field>
      <DateTimeField
        label={t(ctx.locale, 'followUpLabel')}
        value={f.values.follow_up_starts_at}
        onChange={(v) => f.set('follow_up_starts_at', v)}
        locale={ctx.locale}
      />
    </Shell>
  );
}

export function RecordForm({ ctx, pet }: { ctx: Ctx; pet: Pet }) {
  const f = useForm({ evolution: '', diagnosis: '', prescription: '' });
  return (
    <Shell title={`${t(ctx.locale, 'evolution')} — ${pet.name}`} ctx={ctx} submitLabel={t(ctx.locale, 'save')} busy={f.busy}
      onSubmit={() => f.submit(`/pets/${pet.id}/records`, {}, ctx.close)}>
      {pet.allergies && (
        <div className="allergy-banner" role="note">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{t(ctx.locale, 'allergies')}: <strong>{pet.allergies}</strong></span>
        </div>
      )}
      <Field label={t(ctx.locale, 'diagnosisLabel')}>
        <input value={f.values.diagnosis} onChange={(e) => f.set('diagnosis', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'evolutionLabel')}>
        <textarea required value={f.values.evolution} onChange={(e) => f.set('evolution', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'prescription')}>
        <textarea value={f.values.prescription} onChange={(e) => f.set('prescription', e.target.value)} />
      </Field>
    </Shell>
  );
}

export function VaccineForm({ ctx, pet }: { ctx: Ctx; pet: Pet }) {
  const f = useForm({ name: '', applied_at: new Date().toISOString().slice(0, 10), next_due_at: '' });
  return (
    <Shell title={`${t(ctx.locale, 'addVaccine')} — ${pet.name}`} ctx={ctx} submitLabel={t(ctx.locale, 'save')} busy={f.busy}
      onSubmit={() => f.submit(`/pets/${pet.id}/vaccines`, {}, ctx.close)}>
      <Field label={t(ctx.locale, 'vaccineNameLabel')}>
        <input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} placeholder="V10, Antirrábica…" />
      </Field>
      <DateTimeField label={t(ctx.locale, 'appliedAtLabel')} value={f.values.applied_at} onChange={(v) => f.set('applied_at', v.slice(0, 10))} locale={ctx.locale} dateOnly />
      <DateTimeField label={t(ctx.locale, 'nextDueLabel')} value={f.values.next_due_at} onChange={(v) => f.set('next_due_at', v.slice(0, 10))} locale={ctx.locale} dateOnly />
    </Shell>
  );
}

export function ExamForm({ ctx, pet }: { ctx: Ctx; pet: Pet }) {
  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Shell
      title={`${t(ctx.locale, 'attachExam')} — ${pet.name}`}
      ctx={ctx}
      submitLabel={t(ctx.locale, 'save')}
      busy={busy}
      onSubmit={() => {
        if (!file) return;
        setBusy(true);
        router.post(`/pets/${pet.id}/exams`, { name, file } as never, {
          forceFormData: true,
          onSuccess: ctx.close,
          onFinish: () => setBusy(false),
        });
      }}
    >
      <Field label={t(ctx.locale, 'examNameLabel')}>
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Hemograma completo…" />
      </Field>
      <FileField label={t(ctx.locale, 'examFileLabel')} locale={ctx.locale} onChange={setFile} />
    </Shell>
  );
}

export function HospitalizeForm({ ctx }: { ctx: Ctx }) {
  const f = useForm({ pet_id: ctx.data.pets[0] ? String(ctx.data.pets[0].id) : '', kennel: '', reason: '' });
  return (
    <Shell title={t(ctx.locale, 'admit')} ctx={ctx} submitLabel={t(ctx.locale, 'save')} busy={f.busy}
      onSubmit={() => f.submit('/hospitalizations', {}, ctx.close)}>
      <Select label={t(ctx.locale, 'petLabel')} required value={f.values.pet_id} onChange={(v) => f.set('pet_id', v)} options={petOptions(ctx)} placeholder={t(ctx.locale, 'chooseOption')} />
      <Field label={t(ctx.locale, 'kennelLabel')}>
        <input required value={f.values.kennel} onChange={(e) => f.set('kennel', e.target.value)} placeholder="Baia 2" />
      </Field>
      <Field label={t(ctx.locale, 'reasonLabel')}>
        <input required value={f.values.reason} onChange={(e) => f.set('reason', e.target.value)} />
      </Field>
    </Shell>
  );
}

export function ProductForm({ ctx, product }: { ctx: Ctx; product?: Product }) {
  const f = useForm({
    name: product?.name ?? '',
    sku: product?.sku ?? '',
    price: product ? (product.price_cents / 100).toFixed(2).replace('.', ',') : '',
    stock: product ? String(product.stock) : '0',
  });
  return (
    <Shell
      title={product ? t(ctx.locale, 'editProduct') : t(ctx.locale, 'newProduct')}
      ctx={ctx}
      submitLabel={t(ctx.locale, 'save')}
      busy={f.busy}
      onSubmit={() => f.submit(
        product ? `/products/${product.id}` : '/products',
        { price_cents: Math.round(parseFloat(f.values.price.replace(',', '.')) * 100) || 0 },
        ctx.close,
        product ? 'patch' : 'post',
      )}
    >
      <PhotoField label={t(ctx.locale, 'photoLabel')} locale={ctx.locale} initialUrl={product?.photo} onChange={f.setPhoto} />
      <Field label={t(ctx.locale, 'nameLabel')}>
        <input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'skuLabel')}>
        <input value={f.values.sku} onChange={(e) => f.set('sku', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'priceLabel')}>
        <input required inputMode="decimal" value={f.values.price} onChange={(e) => f.set('price', e.target.value)} placeholder="89,90" />
      </Field>
      <Field label={t(ctx.locale, 'stock')}>
        <input required inputMode="numeric" value={f.values.stock} onChange={(e) => f.set('stock', e.target.value)} />
      </Field>
    </Shell>
  );
}

export function InvoiceForm({ ctx }: { ctx: Ctx }) {
  const f = useForm({ tutor_id: '', description: '', amount: '' });
  return (
    <Shell title={t(ctx.locale, 'newInvoice')} ctx={ctx} submitLabel={t(ctx.locale, 'save')} busy={f.busy}
      onSubmit={() => f.submit('/invoices', { amount_cents: Math.round(parseFloat(f.values.amount.replace(',', '.')) * 100) || 0 }, ctx.close)}>
      <Select
        label={t(ctx.locale, 'tutorLabel')}
        value={f.values.tutor_id}
        onChange={(v) => f.set('tutor_id', v)}
        options={[{ value: '', label: '—' }, ...tutorOptions(ctx)]}
        placeholder={t(ctx.locale, 'chooseOption')}
      />
      <Field label={t(ctx.locale, 'descriptionLabel')}>
        <input required value={f.values.description} onChange={(e) => f.set('description', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'priceLabel')}>
        <input required inputMode="decimal" value={f.values.amount} onChange={(e) => f.set('amount', e.target.value)} />
      </Field>
    </Shell>
  );
}

export function ChargeForm({ ctx, invoice, mode }: { ctx: Ctx; invoice: Invoice; mode: 'charge' | 'confirm' }) {
  const balance = Math.max(0, invoice.amount_cents - invoice.paid_cents);
  const f = useForm({ amount: (balance / 100).toFixed(2), installments: '1', method: 'pix' });
  const cents = Math.round(parseFloat(f.values.amount.replace(',', '.')) * 100) || 0;
  return (
    <Shell
      title={`${mode === 'charge' ? t(ctx.locale, 'charge') : t(ctx.locale, 'confirmPaid')} — #${invoice.id}`}
      ctx={ctx}
      submitLabel={mode === 'charge' ? t(ctx.locale, 'charge') : t(ctx.locale, 'confirmPaid')}
      busy={f.busy}
      onSubmit={() => f.submit(`/invoices/${invoice.id}/${mode}`, { amount_cents: cents }, ctx.close)}
    >
      <p className="charge-summary">
        <strong>{invoice.description}</strong>
        <br />
        {t(ctx.locale, 'balance')}: <strong className="num">{money(balance, ctx.locale)}</strong>
      </p>
      {mode === 'charge' && !ctx.data.paymentConfig.configured && (
        <div className="warn-banner" role="note">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{t(ctx.locale, 'providerUnconfigured')}</span>
        </div>
      )}
      <Field label={t(ctx.locale, 'amountNowLabel')}>
        <input required inputMode="decimal" value={f.values.amount} onChange={(e) => f.set('amount', e.target.value)} />
      </Field>
      {mode === 'charge' ? (
        <Select
          label={t(ctx.locale, 'installmentsLabel')}
          value={f.values.installments}
          onChange={(v) => f.set('installments', v)}
          options={Array.from({ length: 12 }, (_, i) => ({
            value: String(i + 1),
            label: i === 0 ? `1x — ${money(cents, ctx.locale)}` : `${i + 1}x ${money(Math.round(cents / (i + 1)), ctx.locale)}`,
          }))}
        />
      ) : (
        <Segmented
          label={t(ctx.locale, 'paymentMethodLabel')}
          value={f.values.method}
          onChange={(v) => f.set('method', v)}
          options={[
            { value: 'pix', label: 'Pix' },
            { value: 'dinheiro', label: 'Dinheiro' },
            { value: 'cartao', label: 'Cartão' },
            { value: 'transferencia', label: 'Transferência' },
          ]}
        />
      )}
    </Shell>
  );
}

export function StaffForm({ ctx }: { ctx: Ctx }) {
  const f = useForm({ name: '', email: '', password: '', role: 'vet' });
  return (
    <Shell title={t(ctx.locale, 'addStaff')} ctx={ctx} submitLabel={t(ctx.locale, 'save')} busy={f.busy}
      onSubmit={() => f.submit('/staff', {}, ctx.close)}>
      <Field label={t(ctx.locale, 'nameLabel')}>
        <input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'emailLabel')}>
        <input type="email" required value={f.values.email} onChange={(e) => f.set('email', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'passwordLabel')}>
        <input type="password" required minLength={8} value={f.values.password} onChange={(e) => f.set('password', e.target.value)} />
      </Field>
      <Segmented
        label={t(ctx.locale, 'roleLabel')}
        value={f.values.role}
        onChange={(v) => f.set('role', v)}
        options={[
          { value: 'vet', label: t(ctx.locale, 'vet') },
          { value: 'reception', label: t(ctx.locale, 'reception') },
        ]}
      />
    </Shell>
  );
}

export function ClinicForm({ ctx }: { ctx: Ctx }) {
  const c = ctx.data.clinic;
  const f = useForm({ name: c.name, phone: c.phone ?? '', address: c.address ?? '' });
  return (
    <Shell title={t(ctx.locale, 'editClinic')} ctx={ctx} submitLabel={t(ctx.locale, 'save')} busy={f.busy}
      onSubmit={() => f.submit('/clinic', {}, ctx.close)}>
      <PhotoField label={t(ctx.locale, 'photoLabel')} locale={ctx.locale} initialUrl={c.photo} onChange={f.setPhoto} />
      <Field label={t(ctx.locale, 'clinicNameLabel')}>
        <input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'phoneLabel')}>
        <input value={f.values.phone} onChange={(e) => f.set('phone', e.target.value)} />
      </Field>
      <Field label={t(ctx.locale, 'addressLabel')}>
        <input value={f.values.address} onChange={(e) => f.set('address', e.target.value)} />
      </Field>
    </Shell>
  );
}

export type { Product };

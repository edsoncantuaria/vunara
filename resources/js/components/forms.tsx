import { router } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import { DateTimeField, Field, Modal, PhotoField, Select } from './ui';
import { money, t, type Locale } from '../i18n';
import type { Invoice, PanelProps, Pet, Product } from '../types';

export type Ctx = { locale: Locale; data: PanelProps; close: () => void };
type Values = Record<string, string>;

function useForm(initial: Values) {
  const [values, setValues] = useState(initial);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }));
  const submit = (url: string, extra: Record<string, string | number> = {}, onDone?: () => void) => {
    setBusy(true);
    const payload: Record<string, string | number | File> = { ...values, ...extra };
    if (photo) payload.photo = photo;
    router.post(url, payload as never, {
      forceFormData: Boolean(photo),
      onSuccess: () => { onDone?.(); },
      onFinish: () => setBusy(false),
    });
  };
  return { values, set, photo, setPhoto, busy, submit };
}

function Shell({ title, ctx, children, onSubmit, submitLabel }: {
  title: string; ctx: Ctx; children: ReactNode; onSubmit: () => void; submitLabel: string;
}) {
  const errors = ctx.data.errors ?? {};
  const first = Object.values(errors)[0];
  return (
    <Modal title={title} onClose={ctx.close}>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
        {children}
        {first && <p className="error" role="alert">{first}</p>}
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={ctx.close}>{t(ctx.locale, 'cancel')}</button>
          <button type="submit" className="btn">{submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

const petOptions = (ctx: Ctx) => ctx.data.pets.map((p) => ({ value: String(p.id), label: `${p.name} · ${p.tutor.name}` }));
const tutorOptions = (ctx: Ctx) => ctx.data.tutors.map((x) => ({ value: String(x.id), label: x.name }));

export function TutorForm({ ctx }: { ctx: Ctx }) {
  const f = useForm({ name: '', email: '', phone: '' });
  return (
    <Shell title={t(ctx.locale, 'newTutor')} ctx={ctx} submitLabel={t(ctx.locale, 'save')}
      onSubmit={() => f.submit('/tutors', {}, ctx.close)}>
      <PhotoField label="Foto do tutor" onChange={f.setPhoto} />
      <Field label="Nome"><input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} /></Field>
      <Field label="E-mail (para lembrete de vacina)"><input type="email" value={f.values.email} onChange={(e) => f.set('email', e.target.value)} /></Field>
      <Field label="Telefone / WhatsApp"><input value={f.values.phone} onChange={(e) => f.set('phone', e.target.value)} /></Field>
    </Shell>
  );
}

export function PetForm({ ctx }: { ctx: Ctx }) {
  const f = useForm({ tutor_id: '', name: '', species: 'Cão', breed: '', weight_kg: '', allergies: '', birth_date: '' });
  return (
    <Shell title={t(ctx.locale, 'newPet')} ctx={ctx} submitLabel={t(ctx.locale, 'save')}
      onSubmit={() => f.submit('/pets', {}, ctx.close)}>
      <PhotoField label="Foto do pet" onChange={f.setPhoto} />
      <Select label="Tutor" required value={f.values.tutor_id} onChange={(v) => f.set('tutor_id', v)} options={tutorOptions(ctx)} />
      <Field label="Nome do pet"><input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} /></Field>
      <Select label="Espécie" value={f.values.species} onChange={(v) => f.set('species', v)}
        options={['Cão', 'Gato', 'Ave', 'Roedor', 'Réptil', 'Outro'].map((s) => ({ value: s, label: s }))} />
      <Field label="Raça"><input value={f.values.breed} onChange={(e) => f.set('breed', e.target.value)} /></Field>
      <Field label="Peso (kg)"><input inputMode="decimal" value={f.values.weight_kg} onChange={(e) => f.set('weight_kg', e.target.value)} /></Field>
      <Field label="Alergias"><input value={f.values.allergies} onChange={(e) => f.set('allergies', e.target.value)} placeholder="Ex.: dipirona, frango" /></Field>
      <DateTimeField label="Nascimento (aproximado)" value={f.values.birth_date}
        onChange={(v) => f.set('birth_date', v.slice(0, 10))} />
    </Shell>
  );
}

export function AppointmentForm({ ctx, fixedType }: { ctx: Ctx; fixedType?: string }) {
  const now = new Date(); now.setMinutes(0);
  const pad = (n: number) => String(n).padStart(2, '0');
  const f = useForm({
    pet_id: '', vet_id: '', type: fixedType ?? 'consulta', duration_min: '30', notes: '',
    starts_at: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(Math.min(18, now.getHours() + 1))}:00`,
  });
  return (
    <Shell title={t(ctx.locale, 'newAppointment')} ctx={ctx} submitLabel={t(ctx.locale, 'save')}
      onSubmit={() => f.submit('/appointments', {}, ctx.close)}>
      <Select label="Pet" required value={f.values.pet_id} onChange={(v) => f.set('pet_id', v)} options={petOptions(ctx)} />
      {!fixedType && (
        <Select label="Tipo" value={f.values.type} onChange={(v) => f.set('type', v)}
          options={(['consulta', 'retorno', 'banho_tosa', 'cirurgia'] as const).map((k) => ({ value: k, label: t(ctx.locale, k) }))} />)}
      <Select label="Veterinário(a) (opcional)" value={f.values.vet_id} onChange={(v) => f.set('vet_id', v)}
        options={[{ value: '', label: 'Equipe disponível' },
          ...ctx.data.staff.filter((s) => s.role !== 'reception').map((s) => ({ value: String(s.id), label: s.name }))]} />
      <DateTimeField label="Dia e hora" value={f.values.starts_at} onChange={(v) => f.set('starts_at', v)} />
      <Select label="Duração" value={f.values.duration_min} onChange={(v) => f.set('duration_min', v)}
        options={[15, 30, 45, 60, 90].map((m) => ({ value: String(m), label: `${m} min` }))} />
      <Field label="Observação"><input value={f.values.notes} onChange={(e) => f.set('notes', e.target.value)} /></Field>
    </Shell>
  );
}

export function RecordForm({ ctx, pet }: { ctx: Ctx; pet: Pet }) {
  const f = useForm({ evolution: '', diagnosis: '', prescription: '' });
  return (
    <Shell title={`${t(ctx.locale, 'evolution')} — ${pet.name}`} ctx={ctx} submitLabel={t(ctx.locale, 'save')}
      onSubmit={() => f.submit(`/pets/${pet.id}/records`, {}, ctx.close)}>
      <Field label="Diagnóstico"><input value={f.values.diagnosis} onChange={(e) => f.set('diagnosis', e.target.value)} /></Field>
      <Field label="Evolução"><textarea required value={f.values.evolution} onChange={(e) => f.set('evolution', e.target.value)} /></Field>
      <Field label={t(ctx.locale, 'prescription')}><textarea value={f.values.prescription} onChange={(e) => f.set('prescription', e.target.value)} /></Field>
    </Shell>
  );
}

export function VaccineForm({ ctx, pet }: { ctx: Ctx; pet: Pet }) {
  const f = useForm({ name: '', applied_at: '', next_due_at: '' });
  return (
    <Shell title={`Vacina — ${pet.name}`} ctx={ctx} submitLabel={t(ctx.locale, 'save')}
      onSubmit={() => f.submit(`/pets/${pet.id}/vaccines`, {}, ctx.close)}>
      <Field label="Vacina"><input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} placeholder="Ex.: V10, antirrábica" /></Field>
      <DateTimeField label="Aplicada em" value={f.values.applied_at} onChange={(v) => f.set('applied_at', v.slice(0, 10))} />
      <DateTimeField label="Próxima dose" value={f.values.next_due_at} onChange={(v) => f.set('next_due_at', v.slice(0, 10))} />
    </Shell>
  );
}

export function ExamForm({ ctx, pet }: { ctx: Ctx; pet: Pet }) {
  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  return (
    <Shell title={`${t(ctx.locale, 'attachExam')} — ${pet.name}`} ctx={ctx} submitLabel={t(ctx.locale, 'save')}
      onSubmit={() => file && router.post(`/pets/${pet.id}/exams`, { name, file } as never, { forceFormData: true, onSuccess: ctx.close })}>
      <Field label="Nome do exame"><input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Hemograma completo" /></Field>
      <PhotoField label="Arquivo (PDF ou imagem)" onChange={setFile} />
    </Shell>
  );
}

export function HospitalizeForm({ ctx }: { ctx: Ctx }) {
  const f = useForm({ pet_id: '', kennel: '', reason: '' });
  return (
    <Shell title={t(ctx.locale, 'admit')} ctx={ctx} submitLabel={t(ctx.locale, 'save')}
      onSubmit={() => f.submit('/hospitalizations', {}, ctx.close)}>
      <Select label="Pet" required value={f.values.pet_id} onChange={(v) => f.set('pet_id', v)} options={petOptions(ctx)} />
      <Field label="Baia"><input required value={f.values.kennel} onChange={(e) => f.set('kennel', e.target.value)} placeholder="Ex.: Baia 3" /></Field>
      <Field label="Motivo"><input required value={f.values.reason} onChange={(e) => f.set('reason', e.target.value)} /></Field>
    </Shell>
  );
}

export function ProductForm({ ctx }: { ctx: Ctx }) {
  const f = useForm({ name: '', sku: '', price: '', stock: '0' });
  return (
    <Shell title={t(ctx.locale, 'newProduct')} ctx={ctx} submitLabel={t(ctx.locale, 'save')}
      onSubmit={() => f.submit('/products', { price_cents: Math.round(parseFloat(f.values.price.replace(',', '.')) * 100) || 0 }, ctx.close)}>
      <PhotoField label="Foto do produto" onChange={f.setPhoto} />
      <Field label="Nome"><input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} /></Field>
      <Field label="Código (SKU)"><input value={f.values.sku} onChange={(e) => f.set('sku', e.target.value)} /></Field>
      <Field label="Preço (R$)"><input required inputMode="decimal" value={f.values.price} onChange={(e) => f.set('price', e.target.value)} placeholder="89,90" /></Field>
      <Field label={t(ctx.locale, 'stock')}><input required inputMode="numeric" value={f.values.stock} onChange={(e) => f.set('stock', e.target.value)} /></Field>
    </Shell>
  );
}

export function InvoiceForm({ ctx }: { ctx: Ctx }) {
  const f = useForm({ tutor_id: '', description: '', amount: '' });
  return (
    <Shell title={t(ctx.locale, 'newInvoice')} ctx={ctx} submitLabel={t(ctx.locale, 'save')}
      onSubmit={() => f.submit('/invoices', { amount_cents: Math.round(parseFloat(f.values.amount.replace(',', '.')) * 100) || 0 }, ctx.close)}>
      <Select label="Tutor" value={f.values.tutor_id} onChange={(v) => f.set('tutor_id', v)}
        options={[{ value: '', label: 'Sem tutor vinculado' }, ...tutorOptions(ctx)]} />
      <Field label="Descrição"><input required value={f.values.description} onChange={(e) => f.set('description', e.target.value)} placeholder="Ex.: Consulta + exame — Thor" /></Field>
      <Field label="Valor (R$)"><input required inputMode="decimal" value={f.values.amount} onChange={(e) => f.set('amount', e.target.value)} /></Field>
    </Shell>
  );
}

export function ChargeForm({ ctx, invoice, mode }: { ctx: Ctx; invoice: Invoice; mode: 'charge' | 'confirm' }) {
  const balance = invoice.amount_cents - invoice.paid_cents;
  const f = useForm({ amount: (balance / 100).toFixed(2), installments: '1', method: 'pix' });
  const cents = Math.round(parseFloat(f.values.amount.replace(',', '.')) * 100) || 0;
  return (
    <Shell title={`${mode === 'charge' ? t(ctx.locale, 'charge') : t(ctx.locale, 'confirmPaid')} — fatura #${invoice.id}`}
      ctx={ctx} submitLabel={mode === 'charge' ? t(ctx.locale, 'charge') : t(ctx.locale, 'confirmPaid')}
      onSubmit={() => f.submit(`/invoices/${invoice.id}/${mode}`, { amount_cents: cents }, ctx.close)}>
      <p>{invoice.description}<br />
        {t(ctx.locale, 'balance')}: <strong className="num">{money(balance, ctx.locale)}</strong></p>
      <Field label="Valor agora (R$) — cobrança total ou parcial">
        <input required inputMode="decimal" value={f.values.amount} onChange={(e) => f.set('amount', e.target.value)} /></Field>
      {mode === 'charge' ? (
        <Select label="Parcelas no cartão" value={f.values.installments} onChange={(v) => f.set('installments', v)}
          options={Array.from({ length: 12 }, (_, i) => ({
            value: String(i + 1),
            label: i === 0 ? `À vista — ${money(cents, ctx.locale)}` : `${i + 1}x de ${money(Math.round(cents / (i + 1)), ctx.locale)}`,
          }))} />
      ) : (
        <Select label="Forma de recebimento" value={f.values.method} onChange={(v) => f.set('method', v)}
          options={[
            { value: 'pix', label: 'Pix na conta da clínica' }, { value: 'dinheiro', label: 'Dinheiro' },
            { value: 'cartao', label: 'Cartão na maquininha' }, { value: 'transferencia', label: 'Transferência' },
          ]} />
      )}
    </Shell>
  );
}

export function StaffForm({ ctx }: { ctx: Ctx }) {
  const f = useForm({ name: '', email: '', password: '', role: 'vet' });
  return (
    <Shell title="Adicionar pessoa à equipe" ctx={ctx} submitLabel={t(ctx.locale, 'save')}
      onSubmit={() => f.submit('/staff', {}, ctx.close)}>
      <Field label="Nome"><input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} /></Field>
      <Field label="E-mail"><input type="email" required value={f.values.email} onChange={(e) => f.set('email', e.target.value)} /></Field>
      <Field label="Senha inicial"><input type="password" required minLength={8} value={f.values.password} onChange={(e) => f.set('password', e.target.value)} /></Field>
      <Select label="Papel" value={f.values.role} onChange={(v) => f.set('role', v)}
        options={[{ value: 'vet', label: t(ctx.locale, 'vet') }, { value: 'reception', label: t(ctx.locale, 'reception') }]} />
    </Shell>
  );
}

export function ClinicForm({ ctx }: { ctx: Ctx }) {
  const c = ctx.data.clinic;
  const f = useForm({ name: c.name, phone: c.phone ?? '', address: c.address ?? '' });
  return (
    <Shell title={t(ctx.locale, 'clinica')} ctx={ctx} submitLabel={t(ctx.locale, 'save')}
      onSubmit={() => f.submit('/clinic', {}, ctx.close)}>
      <PhotoField label="Foto / logo da clínica" onChange={f.setPhoto} />
      <Field label="Nome"><input required value={f.values.name} onChange={(e) => f.set('name', e.target.value)} /></Field>
      <Field label="Telefone"><input value={f.values.phone} onChange={(e) => f.set('phone', e.target.value)} /></Field>
      <Field label="Endereço"><input value={f.values.address} onChange={(e) => f.set('address', e.target.value)} /></Field>
    </Shell>
  );
}

export type { Product };

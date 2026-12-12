import { router } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Paw } from '../components/ui';
import {
  AppointmentForm, ChargeForm, ClinicForm, ExamForm, HospitalizeForm, InvoiceForm,
  PetForm, ProductForm, RecordForm, StaffForm, TutorForm, VaccineForm, type Ctx,
} from '../components/forms';
import { Agenda, Clinica, Cobrancas, Internacao, PetShop, Prontuario, Relatorios, Tutores } from '../components/sections';
import { t, type Key } from '../i18n';
import type { PanelProps } from '../types';

const TABS: { id: string; key: Key }[] = [
  { id: 'agenda', key: 'agenda' }, { id: 'prontuario', key: 'prontuario' },
  { id: 'tutores', key: 'tutores' }, { id: 'internacao', key: 'internacao' },
  { id: 'banhotosa', key: 'banhotosa' }, { id: 'petshop', key: 'petshop' },
  { id: 'cobrancas', key: 'cobrancas' }, { id: 'relatorios', key: 'relatorios' },
  { id: 'clinica', key: 'clinica' },
];

export default function App(props: PanelProps) {
  const locale = props.me.locale;
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') ?? 'agenda');
  const [modal, setModal] = useState<ReactNode>(null);
  const [toast, setToast] = useState<string | null>(null);
  const ctx: Ctx = { locale, data: props, close: () => setModal(null) };
  const open = (node: ReactNode) => setModal(node);

  useEffect(() => {
    if (props.flash.status) {
      setToast(props.flash.status);
      const id = setTimeout(() => setToast(null), 4500);
      return () => clearTimeout(id);
    }
  }, [props.flash.status]);
  useEffect(() => {
    if (props.flash.checkout_url) window.open(props.flash.checkout_url, '_blank', 'noopener');
  }, [props.flash.checkout_url]);

  const action: Record<string, ReactNode> = {
    agenda: <button type="button" className="btn" onClick={() => open(<AppointmentForm ctx={ctx} />)}>{t(locale, 'newAppointment')}</button>,
    banhotosa: <button type="button" className="btn" onClick={() => open(<AppointmentForm ctx={ctx} fixedType="banho_tosa" />)}>{t(locale, 'newAppointment')}</button>,
    prontuario: <button type="button" className="btn" onClick={() => open(<PetForm ctx={ctx} />)}>{t(locale, 'newPet')}</button>,
    tutores: <button type="button" className="btn" onClick={() => open(<TutorForm ctx={ctx} />)}>{t(locale, 'newTutor')}</button>,
    internacao: <button type="button" className="btn" onClick={() => open(<HospitalizeForm ctx={ctx} />)}>{t(locale, 'admit')}</button>,
    petshop: <button type="button" className="btn" onClick={() => open(<ProductForm ctx={ctx} />)}>{t(locale, 'newProduct')}</button>,
    cobrancas: <button type="button" className="btn" onClick={() => open(<InvoiceForm ctx={ctx} />)}>{t(locale, 'newInvoice')}</button>,
  };
  const section = { locale, data: props, open };

  return (
    <div className="app">
      <nav className="tabs" aria-label="Abas do prontuário">
        <a className="logo" href="/"><span className="seal"><Paw /></span>Zunna</a>
        {TABS.map((x) => (
          <button type="button" key={x.id} className={`tab-btn${tab === x.id ? ' on' : ''}`}
            aria-current={tab === x.id ? 'page' : undefined} onClick={() => setTab(x.id)}>
            <span className="paw-dot"><Paw size={16} /></span>{t(locale, x.key)}
          </button>
        ))}
        <div className="who">
          <strong>{props.me.name}</strong>
          {props.clinic.name} · {t(locale, props.me.role as Key)}
          <br /><button type="button" onClick={() => router.post('/logout')}>{t(locale, 'logout')}</button>
        </div>
      </nav>

      <main className="main">
        <div className="main-head">
          <div>
            <h1>{t(locale, TABS.find((x) => x.id === tab)?.key ?? 'agenda')}</h1>
            <p>{props.clinic.name} · {new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
          {action[tab]}
        </div>

        {tab === 'agenda' && <Agenda {...section} />}
        {tab === 'banhotosa' && <Agenda {...section} onlyType="banho_tosa" />}
        {tab === 'prontuario' && (
          <Prontuario {...section} forms={{
            record: (p) => <RecordForm ctx={ctx} pet={p} />,
            vaccine: (p) => <VaccineForm ctx={ctx} pet={p} />,
            exam: (p) => <ExamForm ctx={ctx} pet={p} />,
          }} />)}
        {tab === 'tutores' && <Tutores {...section} />}
        {tab === 'internacao' && <Internacao {...section} />}
        {tab === 'petshop' && <PetShop {...section} />}
        {tab === 'cobrancas' && (
          <Cobrancas {...section} chargeForm={(i, mode) => <ChargeForm ctx={ctx} invoice={i} mode={mode} />} />)}
        {tab === 'relatorios' && <Relatorios {...section} />}
        {tab === 'clinica' && (
          <Clinica {...section} forms={{
            clinic: () => <ClinicForm ctx={ctx} />,
            staff: () => <StaffForm ctx={ctx} />,
          }} />)}
      </main>

      <nav className="bottom-bar" aria-label="Abas do prontuário">
        {TABS.map((x) => (
          <button type="button" key={x.id} className={tab === x.id ? 'on' : ''} onClick={() => setTab(x.id)}>
            <Paw size={18} />{t(locale, x.key)}
          </button>
        ))}
      </nav>

      {modal}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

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

interface TabItem {
  id: string;
  key: Key;
}

const NAV_GROUPS: { groupKey: Key; items: TabItem[] }[] = [
  {
    groupKey: 'groupCare',
    items: [
      { id: 'agenda', key: 'agenda' },
      { id: 'prontuario', key: 'prontuario' },
      { id: 'tutores', key: 'tutores' },
      { id: 'internacao', key: 'internacao' },
    ],
  },
  {
    groupKey: 'groupShop',
    items: [
      { id: 'banhotosa', key: 'banhotosa' },
      { id: 'petshop', key: 'petshop' },
    ],
  },
  {
    groupKey: 'groupManagement',
    items: [
      { id: 'cobrancas', key: 'cobrancas' },
      { id: 'relatorios', key: 'relatorios' },
      { id: 'clinica', key: 'clinica' },
    ],
  },
];

const ALL_TABS: TabItem[] = NAV_GROUPS.flatMap((g) => g.items);

export default function App(props: PanelProps) {
  const locale = props.me.locale;
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') ?? 'agenda');
  const [selectedPetId, setSelectedPetId] = useState<number | null>(null);
  const [modal, setModal] = useState<ReactNode>(null);
  const [toast, setToast] = useState<string | null>(null);
  const ctx: Ctx = { locale, data: props, close: () => setModal(null) };
  const open = (node: ReactNode) => setModal(node);

  const openPetRecord = (petId: number) => {
    setSelectedPetId(petId);
    setTab('prontuario');
  };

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

  const openNewAppointment = (fixedType?: string) => open(<AppointmentForm ctx={ctx} fixedType={fixedType} />);
  const openNewPet = () => open(<PetForm ctx={ctx} />);
  const openNewTutor = () => open(<TutorForm ctx={ctx} />);
  const openAdmit = () => open(<HospitalizeForm ctx={ctx} />);
  const openNewProduct = () => open(<ProductForm ctx={ctx} />);
  const openNewInvoice = () => open(<InvoiceForm ctx={ctx} />);
  const openNewStaff = () => open(<StaffForm ctx={ctx} />);

  const action: Record<string, ReactNode> = {
    agenda: <button type="button" className="btn" onClick={() => openNewAppointment()}>{t(locale, 'newAppointment')}</button>,
    banhotosa: <button type="button" className="btn" onClick={() => openNewAppointment('banho_tosa')}>{t(locale, 'newAppointment')}</button>,
    prontuario: <button type="button" className="btn" onClick={openNewPet}>{t(locale, 'newPet')}</button>,
    tutores: <button type="button" className="btn" onClick={openNewTutor}>{t(locale, 'newTutor')}</button>,
    internacao: <button type="button" className="btn" onClick={openAdmit}>{t(locale, 'admit')}</button>,
    petshop: <button type="button" className="btn" onClick={openNewProduct}>{t(locale, 'newProduct')}</button>,
    cobrancas: <button type="button" className="btn" onClick={openNewInvoice}>{t(locale, 'newInvoice')}</button>,
    clinica: props.me.role === 'owner'
      ? <button type="button" className="btn" onClick={openNewStaff}>{t(locale, 'addStaff')}</button>
      : null,
  };
  const section = { locale, data: props, open, openPetRecord };

  return (
    <div className="app">
      <nav className="tabs" aria-label="Abas do prontuário">
        <a className="logo" href="/"><span className="seal"><Paw /></span>Zunna</a>
        <div className="nav-groups">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.groupKey} role="group" aria-label={t(locale, group.groupKey)}>
              <span className="nav-group-label">{t(locale, group.groupKey)}</span>
              {group.items.map((x) => (
                <button
                  type="button"
                  key={x.id}
                  className={`tab-btn${tab === x.id ? ' on' : ''}`}
                  aria-current={tab === x.id ? 'page' : undefined}
                  onClick={() => setTab(x.id)}
                >
                  {t(locale, x.key)}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="who">
          <strong>{props.me.name}</strong>
          {props.clinic.name} · {t(locale, props.me.role as Key)}
          <br /><button type="button" onClick={() => router.post('/logout')}>{t(locale, 'logout')}</button>
        </div>
      </nav>

      <main className="main">
        <div className="main-head">
          <div>
            <h1>{t(locale, ALL_TABS.find((x) => x.id === tab)?.key ?? 'agenda')}</h1>
            <p>{props.clinic.name} · {new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
          {action[tab]}
        </div>

        {tab === 'agenda' && <Agenda {...section} onNewAppointment={() => openNewAppointment()} />}
        {tab === 'banhotosa' && <Agenda {...section} onlyType="banho_tosa" onNewAppointment={() => openNewAppointment('banho_tosa')} />}
        {tab === 'prontuario' && (
          <Prontuario
            {...section}
            initialPetId={selectedPetId}
            onNewPet={openNewPet}
            forms={{
              record: (p) => <RecordForm ctx={ctx} pet={p} />,
              vaccine: (p) => <VaccineForm ctx={ctx} pet={p} />,
              exam: (p) => <ExamForm ctx={ctx} pet={p} />,
            }}
          />
        )}
        {tab === 'tutores' && <Tutores {...section} onNewTutor={openNewTutor} />}
        {tab === 'internacao' && <Internacao {...section} onAdmit={openAdmit} />}
        {tab === 'petshop' && <PetShop {...section} onNewProduct={openNewProduct} />}
        {tab === 'cobrancas' && (
          <Cobrancas
            {...section}
            onNewInvoice={openNewInvoice}
            chargeForm={(i, mode) => <ChargeForm ctx={ctx} invoice={i} mode={mode} />}
          />
        )}
        {tab === 'relatorios' && <Relatorios {...section} />}
        {tab === 'clinica' && (
          <Clinica
            {...section}
            forms={{
              clinic: () => <ClinicForm ctx={ctx} />,
              staff: () => <StaffForm ctx={ctx} />,
            }}
          />
        )}
      </main>

      <nav className="bottom-bar" aria-label="Abas do prontuário">
        {ALL_TABS.map((x) => (
          <button type="button" key={x.id} className={tab === x.id ? 'on' : ''} onClick={() => setTab(x.id)}>
            <Paw size={16} /><span>{t(locale, x.key)}</span>
          </button>
        ))}
      </nav>

      {modal}
      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
          <button type="button" className="toast-close" aria-label={t(locale, 'close')} onClick={() => setToast(null)}>✕</button>
        </div>
      )}
    </div>
  );
}

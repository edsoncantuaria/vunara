import { router } from '@inertiajs/react';
import {
  BarChart3, BedDouble, Building2, Calendar, FileText, LogOut, MoreHorizontal,
  PanelLeftClose, PanelLeftOpen, Receipt, ShoppingBag, Sparkles, Users, X,
} from 'lucide-react';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { BrandSeal, Tooltip } from '../components/ui';
import {
  AppointmentForm, ChargeForm, ClinicForm, CompleteAppointmentForm, ExamForm,
  HospitalizeForm, InvoiceForm, PetForm, ProductForm, RecordForm, StaffForm,
  TutorForm, VaccineForm, type Ctx,
} from '../components/forms';
import { Agenda, Clinica, Cobrancas, Internacao, PetShop, Prontuario, Relatorios, Tutores } from '../components/sections';
import { t, type Key } from '../i18n';
import type { Appointment, PanelProps, Pet, Product, Tutor } from '../types';

interface TabItem {
  id: string;
  key: Key;
  icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
  ownerOrVet?: boolean;
}

const NAV_GROUPS: { groupKey: Key; items: TabItem[] }[] = [
  {
    groupKey: 'groupCare',
    items: [
      { id: 'agenda', key: 'agenda', icon: Calendar },
      { id: 'prontuario', key: 'prontuario', icon: FileText },
      { id: 'tutores', key: 'tutores', icon: Users },
      { id: 'internacao', key: 'internacao', icon: BedDouble },
    ],
  },
  {
    groupKey: 'groupShop',
    items: [
      { id: 'banhotosa', key: 'banhotosa', icon: Sparkles },
      { id: 'petshop', key: 'petshop', icon: ShoppingBag },
    ],
  },
  {
    groupKey: 'groupManagement',
    items: [
      { id: 'cobrancas', key: 'cobrancas', icon: Receipt },
      { id: 'relatorios', key: 'relatorios', icon: BarChart3, ownerOrVet: true },
      { id: 'clinica', key: 'clinica', icon: Building2 },
    ],
  },
];

const MOBILE_PRIMARY = ['agenda', 'prontuario', 'petshop', 'cobrancas'];

export default function App(props: PanelProps) {
  const locale = props.me.locale;
  const canReport = props.me.role !== 'reception';

  const visibleGroups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => !i.ownerOrVet || canReport),
  }));
  const allTabs = visibleGroups.flatMap((g) => g.items);

  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') ?? 'agenda');
  const [collapsed, setCollapsed] = useState(() => {
    try { return window.localStorage.getItem('vunara.sidebar.collapsed') === '1'; } catch { return false; }
  });
  const [moreOpen, setMoreOpen] = useState(false);
  const [selectedPetId, setSelectedPetId] = useState<number | null>(null);
  const [modal, setModal] = useState<ReactNode>(null);
  const [toast, setToast] = useState<string | null>(null);

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try { window.localStorage.setItem('vunara.sidebar.collapsed', next ? '1' : '0'); } catch { /* ignore */ }
      return next;
    });
  };

  const ctx: Ctx = { locale, data: props, close: () => setModal(null) };
  const open = (node: ReactNode) => setModal(node);

  const openPetRecord = (petId: number) => {
    setSelectedPetId(petId);
    setTab('prontuario');
  };

  useEffect(() => {
    if (props.flash.status) {
      setToast(props.flash.status);
      const id = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(id);
    }
  }, [props.flash.status]);

  useEffect(() => {
    if (props.flash.checkout_url) window.open(props.flash.checkout_url, '_blank', 'noopener');
  }, [props.flash.checkout_url]);

  const openNewAppointment = (fixedType?: string) => open(<AppointmentForm ctx={ctx} fixedType={fixedType} />);
  const openReschedule = (a: Appointment) => open(<AppointmentForm ctx={ctx} appointment={a} />);
  const openComplete = (a: Appointment) => open(<CompleteAppointmentForm ctx={ctx} appointment={a} />);
  const openNewPet = () => open(<PetForm ctx={ctx} />);
  const openEditPet = (p: Pet) => open(<PetForm ctx={ctx} pet={p} />);
  const openNewTutor = () => open(<TutorForm ctx={ctx} />);
  const openEditTutor = (tutor: Tutor) => open(<TutorForm ctx={ctx} tutor={tutor} />);
  const openAdmit = () => open(<HospitalizeForm ctx={ctx} />);
  const openNewProduct = () => open(<ProductForm ctx={ctx} />);
  const openEditProduct = (p: Product) => open(<ProductForm ctx={ctx} product={p} />);
  const openNewInvoice = () => open(<InvoiceForm ctx={ctx} />);
  const openNewStaff = () => open(<StaffForm ctx={ctx} />);

  const action: Record<string, ReactNode> = {
    agenda: <button type="button" className="btn" onClick={() => openNewAppointment()}>{t(locale, 'newAppointment')}</button>,
    banhotosa: <button type="button" className="btn" onClick={() => openNewAppointment('banho_tosa')}>{t(locale, 'newGrooming')}</button>,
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
  const primaryTabs = allTabs.filter((x) => MOBILE_PRIMARY.includes(x.id));
  const extraTabs = allTabs.filter((x) => !MOBILE_PRIMARY.includes(x.id));

  return (
    <div className={`app${collapsed ? ' is-collapsed' : ''}`}>
      <aside className={`sidebar${collapsed ? ' is-collapsed' : ''}`}>
        <div className="sidebar-top">
          <a className="logo" href="/" aria-label="Vunara">
            <BrandSeal size={17} />
            {!collapsed && <span>Vunara</span>}
          </a>
          <Tooltip text={t(locale, collapsed ? 'expandSidebar' : 'collapseSidebar')} show={collapsed}>
            <button
              type="button"
              className="sidebar-toggle"
              aria-label={t(locale, collapsed ? 'expandSidebar' : 'collapseSidebar')}
              aria-expanded={!collapsed}
              onClick={toggleSidebar}
            >
              {collapsed ? <PanelLeftOpen size={17} aria-hidden="true" /> : <PanelLeftClose size={17} aria-hidden="true" />}
            </button>
          </Tooltip>
        </div>

        <nav className="nav-groups" aria-label={t(locale, 'clinica')}>
          {visibleGroups.map((group) => (
            <div className="nav-group" key={group.groupKey} role="group" aria-label={t(locale, group.groupKey)}>
              {!collapsed && <span className="nav-group-label">{t(locale, group.groupKey)}</span>}
              {group.items.map((x) => {
                const Icon = x.icon;
                const label = t(locale, x.key);
                return (
                  <Tooltip key={x.id} text={label} show={collapsed}>
                    <button
                      type="button"
                      className={`nav-btn${tab === x.id ? ' on' : ''}`}
                      aria-label={label}
                      aria-current={tab === x.id ? 'page' : undefined}
                      onClick={() => setTab(x.id)}
                    >
                      <Icon size={18} aria-hidden />
                      {!collapsed && <span>{label}</span>}
                    </button>
                  </Tooltip>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="who">
          {!collapsed && (
            <div className="who-meta">
              <strong>{props.me.name}</strong>
              <span>{props.clinic.name} · {t(locale, props.me.role as Key)}</span>
            </div>
          )}
          <Tooltip text={t(locale, 'logout')} show={collapsed}>
            <button
              type="button"
              className="logout-btn"
              aria-label={t(locale, 'logout')}
              onClick={() => router.post('/logout')}
            >
              <LogOut size={16} aria-hidden="true" />
              {!collapsed && <span>{t(locale, 'logout')}</span>}
            </button>
          </Tooltip>
        </div>
      </aside>

      <main className="main">
        <header className="main-head">
          <div>
            <h1>{t(locale, allTabs.find((x) => x.id === tab)?.key ?? 'agenda')}</h1>
            <p>{props.clinic.name} · {new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
          {action[tab]}
        </header>

        {tab === 'agenda' && (
          <Agenda
            {...section}
            onNewAppointment={() => openNewAppointment()}
            onNewTutor={openNewTutor}
            onNewPet={openNewPet}
            onReschedule={openReschedule}
            onComplete={openComplete}
            onOpenRecordForm={(p) => open(<RecordForm ctx={ctx} pet={p} />)}
            onOpenVaccineForm={(p) => open(<VaccineForm ctx={ctx} pet={p} />)}
            onOpenExamForm={(p) => open(<ExamForm ctx={ctx} pet={p} />)}
          />
        )}
        {tab === 'banhotosa' && (
          <Agenda
            {...section}
            onlyType="banho_tosa"
            onNewAppointment={() => openNewAppointment('banho_tosa')}
            onNewTutor={openNewTutor}
            onNewPet={openNewPet}
            onReschedule={openReschedule}
            onComplete={openComplete}
            onOpenRecordForm={(p) => open(<RecordForm ctx={ctx} pet={p} />)}
            onOpenVaccineForm={(p) => open(<VaccineForm ctx={ctx} pet={p} />)}
            onOpenExamForm={(p) => open(<ExamForm ctx={ctx} pet={p} />)}
          />
        )}
        {tab === 'prontuario' && (
          <Prontuario
            {...section}
            initialPetId={selectedPetId}
            onNewPet={openNewPet}
            onEditPet={openEditPet}
            forms={{
              record: (p) => <RecordForm ctx={ctx} pet={p} />,
              vaccine: (p) => <VaccineForm ctx={ctx} pet={p} />,
              exam: (p) => <ExamForm ctx={ctx} pet={p} />,
            }}
          />
        )}
        {tab === 'tutores' && <Tutores {...section} onNewTutor={openNewTutor} onEditTutor={openEditTutor} />}
        {tab === 'internacao' && <Internacao {...section} onAdmit={openAdmit} />}
        {tab === 'petshop' && <PetShop {...section} onNewProduct={openNewProduct} onEditProduct={openEditProduct} />}
        {tab === 'cobrancas' && (
          <Cobrancas
            {...section}
            onNewInvoice={openNewInvoice}
            chargeForm={(i, mode) => <ChargeForm ctx={ctx} invoice={i} mode={mode} />}
          />
        )}
        {tab === 'relatorios' && canReport && <Relatorios {...section} />}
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

      <nav className="bottom-bar" aria-label={t(locale, 'clinica')}>
        {primaryTabs.map((x) => {
          const Icon = x.icon;
          return (
            <button
              type="button"
              key={x.id}
              className={tab === x.id ? 'on' : ''}
              onClick={() => { setTab(x.id); setMoreOpen(false); }}
            >
              <Icon size={18} aria-hidden />
              <span>{t(locale, x.key)}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={moreOpen || extraTabs.some((x) => x.id === tab) ? 'on' : ''}
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((v) => !v)}
        >
          <MoreHorizontal size={18} aria-hidden="true" />
          <span>{t(locale, 'more')}</span>
        </button>
      </nav>

      {moreOpen && (
        <div className="more-sheet-back" onMouseDown={(e) => e.target === e.currentTarget && setMoreOpen(false)}>
          <div className="more-sheet" role="dialog" aria-modal="true" aria-label={t(locale, 'more')}>
            <div className="more-sheet-head">
              <strong>{props.clinic.name}</strong>
              <button type="button" className="icon-btn" aria-label={t(locale, 'close')} onClick={() => setMoreOpen(false)}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="more-sheet-list">
              {extraTabs.map((x) => {
                const Icon = x.icon;
                return (
                  <button
                    type="button"
                    key={x.id}
                    className={`more-sheet-item${tab === x.id ? ' on' : ''}`}
                    onClick={() => { setTab(x.id); setMoreOpen(false); }}
                  >
                    <Icon size={18} aria-hidden />
                    <span>{t(locale, x.key)}</span>
                  </button>
                );
              })}
              <button type="button" className="more-sheet-item danger" onClick={() => router.post('/logout')}>
                <LogOut size={18} aria-hidden="true" />
                <span>{t(locale, 'logout')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {modal}
      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
          <button type="button" className="toast-close" aria-label={t(locale, 'close')} onClick={() => setToast(null)}>
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

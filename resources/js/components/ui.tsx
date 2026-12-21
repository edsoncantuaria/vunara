import {
  Check, ChevronDown, ChevronLeft, ChevronRight, FileText, MoreHorizontal,
  PawPrint, Upload, X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { t, type Locale } from '../i18n';

export const BrandSeal = ({ size = 18 }: { size?: number }) => (
  <span className="brand-seal" aria-hidden="true">
    <PawPrint size={size} strokeWidth={2} />
  </span>
);

export function Tooltip({ text, show, children }: { text: string; show: boolean; children: ReactNode }) {
  const [hover, setHover] = useState(false);
  return (
    <span
      className="tip-wrap"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      {children}
      {show && hover && <span className="tip-pop" role="tooltip">{text}</span>}
    </span>
  );
}

export function Modal({ title, onClose, closeLabel = 'Fechar', children }: {
  title: string; onClose: () => void; closeLabel?: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, button')?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={closeLabel}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Drawer({ title, subtitle, onClose, closeLabel = 'Fechar', children }: {
  title: string; subtitle?: string; onClose: () => void; closeLabel?: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button, a, input')?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  return (
    <div className="drawer-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="drawer" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="drawer-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p className="drawer-sub">{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={closeLabel}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="drawer-body">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({ title, message, confirmLabel, cancelLabel, danger, onConfirm, onClose }: {
  title: string; message: string; confirmLabel: string; cancelLabel: string;
  danger?: boolean; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Modal title={title} onClose={onClose} closeLabel={cancelLabel}>
      <p className="confirm-text">{message}</p>
      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={onClose}>{cancelLabel}</button>
        <button type="button" className={`btn${danger ? ' danger-solid' : ''}`} onClick={() => { onConfirm(); onClose(); }}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Select({ label, value, onChange, options, required, placeholder = 'Escolha…' }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; required?: boolean; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <span className="select-wrap" ref={wrap}>
        <button
          type="button"
          className="select-btn"
          aria-label={label}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span>{current?.label ?? placeholder}</span>
          <ChevronDown size={15} aria-hidden="true" />
        </button>
        {open && (
          <span className="select-list" role="listbox" aria-label={label}>
            {options.map((o) => (
              <button
                type="button"
                key={o.value}
                role="option"
                aria-selected={o.value === value}
                className={o.value === value ? 'sel-on' : ''}
                onClick={() => { onChange(o.value); setOpen(false); }}
              >
                <span>{o.label}</span>
                {o.value === value && <Check size={14} aria-hidden="true" />}
              </button>
            ))}
          </span>
        )}
      </span>
      {required && !value && <em className="hint">{placeholder}</em>}
    </div>
  );
}

export function Segmented({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="seg-control" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            type="button"
            key={o.value}
            role="radio"
            aria-checked={o.value === value}
            className={`seg-opt${o.value === value ? ' is-on' : ''}`}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PhotoField({ label, locale, initialUrl, onChange }: {
  label: string; locale: Locale; initialUrl?: string | null; onChange: (f: File | null) => void;
}) {
  const [preview, setPreview] = useState<string | null>(initialUrl ?? null);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="photo-field">
        {preview
          ? <img src={preview} alt="" />
          : <span className="photo-empty" aria-hidden="true"><PawPrint size={22} /></span>}
        <button type="button" className="btn ghost" onClick={() => input.current?.click()}>
          <Upload size={15} aria-hidden="true" />
          {preview ? t(locale, 'changePhoto') : t(locale, 'sendPhoto')}
        </button>
        {preview && (
          <button
            type="button"
            className="btn ghost danger"
            onClick={() => { setPreview(null); onChange(null); }}
          >
            {t(locale, 'removePhoto')}
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            onChange(f);
            setPreview(f ? URL.createObjectURL(f) : (initialUrl ?? null));
          }}
        />
      </div>
    </div>
  );
}

export function FileField({ label, locale, onChange }: {
  label: string; locale: Locale; onChange: (f: File | null) => void;
}) {
  const [fileName, setFileName] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="photo-field">
        <span className="photo-empty" aria-hidden="true"><FileText size={22} /></span>
        <button type="button" className="btn ghost" onClick={() => input.current?.click()}>
          <Upload size={15} aria-hidden="true" />
          {fileName ?? t(locale, 'sendPhoto')}
        </button>
        <input
          ref={input}
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            onChange(f);
            setFileName(f ? f.name : null);
          }}
        />
      </div>
    </div>
  );
}

/** Own calendar: month grid + optional hour chips, no native date control. */
export function DateTimeField({ label, value, onChange, locale = 'pt-BR', dateOnly = false }: {
  label: string; value: string; onChange: (v: string) => void; locale?: Locale; dateOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const parsed = value ? new Date(dateOnly ? `${value.slice(0, 10)}T12:00:00` : value) : new Date();
  const base = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const [month, setMonth] = useState(new Date(base.getFullYear(), base.getMonth(), 1));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const firstDow = (month.getDay() + 6) % 7;
  const pad = (n: number) => String(n).padStart(2, '0');
  const pick = (day: number, hour?: number) => {
    const d = new Date(month.getFullYear(), month.getMonth(), day, hour ?? base.getHours(), hour === undefined ? base.getMinutes() : 0);
    if (dateOnly) {
      onChange(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
      setOpen(false);
    } else {
      onChange(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
    }
  };
  const shown = value
    ? (dateOnly
      ? base.toLocaleDateString(locale)
      : base.toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))
    : t(locale, dateOnly ? 'chooseDate' : 'chooseDateTime');

  const dows = locale === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="select-wrap" ref={wrap}>
        <button type="button" className="select-btn" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span className="num">{shown}</span>
          <ChevronDown size={15} aria-hidden="true" />
        </button>
        {open && (
          <div className="calendar">
            <div className="cal-head">
              <button
                type="button"
                className="icon-btn"
                aria-label={t(locale, 'prevDay')}
                onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <strong>{month.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}</strong>
              <button
                type="button"
                className="icon-btn"
                aria-label={t(locale, 'nextDay')}
                onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="cal-grid">
              {dows.map((d, i) => <em key={i}>{d}</em>)}
              {Array.from({ length: firstDow }).map((_, i) => <span key={`x${i}`} />)}
              {Array.from({ length: days }).map((_, i) => (
                <button
                  type="button"
                  key={i}
                  className={value && base.getDate() === i + 1 && base.getMonth() === month.getMonth() && base.getFullYear() === month.getFullYear() ? 'sel-on num' : 'num'}
                  onClick={() => pick(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            {!dateOnly && (
              <div className="cal-hours">
                {[8, 9, 10, 11, 13, 14, 15, 16, 17, 18].map((h) => (
                  <button
                    type="button"
                    key={h}
                    className={base.getHours() === h ? 'sel-on num' : 'num'}
                    onClick={() => { pick(base.getDate(), h); setOpen(false); }}
                  >
                    {pad(h)}:00
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export const Field = ({ label, children, error }: { label: string; children: ReactNode; error?: string }) => (
  <label className="field">
    <span className="field-label">{label}</span>
    {children}
    {error && <em className="error" role="alert">{error}</em>}
  </label>
);

export const Avatar = ({ photo, name, size = 40 }: { photo: string | null; name: string; size?: number }) =>
  photo
    ? <img className="avatar" src={photo} alt={name} width={size} height={size} />
    : (
      <span className="avatar avatar-empty" style={{ width: size, height: size }} aria-label={name}>
        <PawPrint size={Math.round(size * 0.48)} aria-hidden="true" />
      </span>
    );

export interface MenuItem {
  label: string;
  onClick?: () => void;
  href?: string;
  danger?: boolean;
}

export function ActionMenu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (items.length === 0) return null;

  return (
    <div className="menu-wrap" ref={wrap}>
      <button
        type="button"
        className="icon-btn menu-trigger"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
      >
        <MoreHorizontal size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="menu-pop" role="menu" aria-label={label}>
          {items.map((item) =>
            item.href ? (
              <a
                key={item.label}
                role="menuitem"
                className={`menu-item${item.danger ? ' danger' : ''}`}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ) : (
              <button
                type="button"
                key={item.label}
                role="menuitem"
                className={`menu-item${item.danger ? ' danger' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                  item.onClick?.();
                }}
              >
                {item.label}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

export function FilterSelect({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const current = options.find((o) => o.value === value);

  return (
    <div className="filter-select" ref={wrap}>
      <button
        type="button"
        className="filter-select-btn"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{current?.label ?? label}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div className="select-list filter-select-list" role="listbox" aria-label={label}>
          {options.map((o) => (
            <button
              type="button"
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              className={o.value === value ? 'sel-on' : ''}
              onClick={() => { onChange(o.value); setOpen(false); }}
            >
              <span>{o.label}</span>
              {o.value === value && <Check size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

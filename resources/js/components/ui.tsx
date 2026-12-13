import { useEffect, useRef, useState, type ReactNode } from 'react';

export const Paw = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="64" rx="21" ry="17" fill="currentColor" />
    <circle cx="25" cy="42" r="10" fill="currentColor" />
    <circle cx="42" cy="30" r="11" fill="currentColor" />
    <circle cx="60" cy="30" r="11" fill="currentColor" />
    <circle cx="77" cy="44" r="10" fill="currentColor" />
  </svg>
);

export const Info = ({ text }: { text: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <span className="info-wrap">
      <button type="button" className="info-btn" aria-label="Mais informações" aria-expanded={open}
        onClick={() => setOpen(!open)}>i</button>
      {open && <span className="info-pop" role="note">{text}</span>}
    </span>
  );
};

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('input, textarea, button')?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="modal-head"><h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">✕</button></div>
        {children}
      </div>
    </div>
  );
}

export function Select({ label, value, onChange, options, required }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <label className="field"><span>{label}</span>
      <span className="select-wrap">
        <button type="button" className="select-btn" aria-haspopup="listbox" aria-expanded={open}
          onClick={() => setOpen(!open)}>
          {current?.label ?? 'Escolha…'}<span aria-hidden="true">▾</span>
        </button>
        {open && (
          <span className="select-list" role="listbox">
            {options.map((o) => (
              <button type="button" key={o.value} role="option" aria-selected={o.value === value}
                className={o.value === value ? 'sel-on' : ''}
                onClick={() => { onChange(o.value); setOpen(false); }}>{o.label}</button>
            ))}
          </span>
        )}
      </span>
      {required && !value && <em className="hint">Escolha uma opção.</em>}
    </label>
  );
}

export function PhotoField({ label, onChange }: { label: string; onChange: (f: File | null) => void }) {
  const [preview, setPreview] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="field"><span>{label}</span>
      <div className="photo-field">
        {preview ? <img src={preview} alt="" /> : <span className="photo-empty"><Paw size={26} /></span>}
        <button type="button" className="btn ghost" onClick={() => input.current?.click()}>
          {preview ? 'Trocar foto' : 'Enviar foto'}
        </button>
        {preview && <button type="button" className="btn ghost danger" onClick={() => { setPreview(null); onChange(null); }}>Remover</button>}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            onChange(f);
            setPreview(f ? URL.createObjectURL(f) : null);
          }} />
      </div>
    </div>
  );
}

/** Own calendar: month grid + hour chips, no native date control. */
export function DateTimeField({ label, value, onChange }: {
  label: string; value: string; onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const base = value ? new Date(value) : new Date();
  const [month, setMonth] = useState(new Date(base.getFullYear(), base.getMonth(), 1));
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const firstDow = (month.getDay() + 6) % 7;
  const pick = (day: number, hour?: number) => {
    const d = new Date(month.getFullYear(), month.getMonth(), day, hour ?? base.getHours(), hour === undefined ? base.getMinutes() : 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    onChange(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`);
  };
  const shown = value ? new Date(value).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Escolha dia e hora…';
  return (
    <div className="field"><span>{label}</span>
      <div className="select-wrap">
        <button type="button" className="select-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {shown}<span aria-hidden="true">▾</span>
        </button>
        {open && (
          <div className="calendar">
            <div className="cal-head">
              <button type="button" className="icon-btn" aria-label="Mês anterior"
                onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
              <strong>{month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</strong>
              <button type="button" className="icon-btn" aria-label="Próximo mês"
                onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
            </div>
            <div className="cal-grid">
              {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => <em key={i}>{d}</em>)}
              {Array.from({ length: firstDow }).map((_, i) => <span key={`x${i}`} />)}
              {Array.from({ length: days }).map((_, i) => (
                <button type="button" key={i}
                  className={base.getDate() === i + 1 && base.getMonth() === month.getMonth() ? 'sel-on' : ''}
                  onClick={() => pick(i + 1)}>{i + 1}</button>
              ))}
            </div>
            <div className="cal-hours">
              {[8, 9, 10, 11, 13, 14, 15, 16, 17, 18].map((h) => (
                <button type="button" key={h} className={base.getHours() === h ? 'sel-on' : ''}
                  onClick={() => { pick(base.getDate(), h); setOpen(false); }}>{h}h</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export const Field = ({ label, children, error }: { label: string; children: ReactNode; error?: string }) => (
  <label className="field"><span>{label}</span>{children}
    {error && <em className="error" role="alert">{error}</em>}</label>
);

export const Avatar = ({ photo, name, size = 40 }: { photo: string | null; name: string; size?: number }) =>
  photo
    ? <img className="avatar" src={photo} alt={name} width={size} height={size} />
    : <span className="avatar avatar-empty" style={{ width: size, height: size }} aria-label={name}><Paw size={size * 0.55} /></span>;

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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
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
        …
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
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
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
        <span aria-hidden="true">▾</span>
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
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

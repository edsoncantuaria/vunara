import { useEffect, useRef, useState } from 'react';
import brFlag from '../assets/flags/br.svg';
import usFlag from '../assets/flags/us.svg';
import esFlag from '../assets/flags/es.svg';

// Bandeiras flag-icons 4x3 (lipis, MIT) embutidas no repo: pt-BR=Brasil, EN=EUA, ES=Espanha.
const OPTIONS = [
  { value: 'pt-BR', code: 'PT', name: 'Português', flag: brFlag },
  { value: 'en', code: 'EN', name: 'English', flag: usFlag },
  { value: 'es', code: 'ES', name: 'Español', flag: esFlag },
];

export function LanguagePicker({ value, onChange }: {
  value: string; onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0] as typeof OPTIONS[number];
  const label = value === 'en' ? 'Language' : 'Idioma';
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div className="lang-picker lang-picker-start" ref={ref}>
      <button type="button" className="lang-btn" aria-haspopup="listbox" aria-expanded={open}
        aria-label={`${label}: ${current.name}`}
        onClick={() => setOpen((v) => !v)}>
        <img className="lang-flag" src={current.flag} alt="" width={20} height={15} />
        <span className="lang-code">{current.code}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul className="lang-list" role="listbox" aria-label={label}>
          {OPTIONS.map((option) => (
            <li key={option.value}>
              <button type="button" role="option" aria-selected={option.value === value}
                aria-label={option.name}
                className={option.value === value ? 'lang-option is-active' : 'lang-option'}
                onClick={() => { onChange(option.value); setOpen(false); }}>
                <img className="lang-flag" src={option.flag} alt="" width={20} height={15} />
                <span className="lang-code">{option.code}</span>
                <span className="lang-check" aria-hidden="true">{option.value === value ? '✓' : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { BrandSeal, Field } from '../components/ui';
import { LanguagePicker } from '../components/LanguagePicker';
import { t, type Locale } from '../i18n';

interface Props { mode: 'login' | 'register' | 'reset'; token?: string; email?: string }

export default function Auth({ mode, token, email }: Props) {
  const page = usePage<{ errors: Record<string, string>; flash: { status: string | null } }>();
  const errors = page.props.errors ?? {};
  const [locale, setLocale] = useState<Locale>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('vunara.locale') : null;
    return (saved === 'en' || saved === 'es' || saved === 'pt-BR') ? saved : 'pt-BR';
  });
  const [form, setForm] = useState({ name: '', clinic_name: '', email: email ?? '', password: '', password_confirmation: '' });
  const [forgot, setForgot] = useState(false);
  const [busy, setBusy] = useState(false);

  const changeLocale = (next: string) => {
    const l = next as Locale;
    setLocale(l);
    window.localStorage.setItem('vunara.locale', l);
  };
  const set = (k: string, v: string) => setForm({ ...form, [k]: v });
  const post = (url: string, data: object) => {
    setBusy(true);
    router.post(url, data as never, { onFinish: () => setBusy(false) });
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-top">
          <a className="logo" href="/">
            <BrandSeal size={17} />
            <span>Vunara</span>
          </a>
          <LanguagePicker value={locale} onChange={changeLocale} />
        </div>

        <h1>
          {mode === 'register'
            ? t(locale, 'authCreateTitle')
            : mode === 'reset'
              ? t(locale, 'authResetTitle')
              : t(locale, 'authLoginTitle')}
        </h1>
        <p className="sub">
          {mode === 'register' ? t(locale, 'authCreateSub') : t(locale, 'authLoginSub')}
        </p>

        {page.props.flash?.status && <p className="chip ok auth-status" role="status">{page.props.flash.status}</p>}

        <form onSubmit={(e) => {
          e.preventDefault();
          if (forgot) post('/forgot-password', { email: form.email });
          else if (mode === 'register') post('/register', { ...form, locale });
          else if (mode === 'reset') post('/reset-password', { ...form, token });
          else post('/login', { email: form.email, password: form.password });
        }}>
          {mode === 'register' && (
            <>
              <Field label={t(locale, 'nameLabel')} error={errors.name}>
                <input value={form.name} onChange={(e) => set('name', e.target.value)} required autoComplete="name" />
              </Field>
              <Field label={t(locale, 'clinicNameLabel')} error={errors.clinic_name}>
                <input value={form.clinic_name} onChange={(e) => set('clinic_name', e.target.value)} required />
              </Field>
            </>
          )}
          <Field label={t(locale, 'emailLabel')} error={errors.email}>
            <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required autoComplete="email" />
          </Field>
          {!forgot && (
            <Field label={t(locale, 'passwordLabel')} error={errors.password}>
              <input
                type="password"
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
                required
                minLength={8}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </Field>
          )}
          {(mode === 'register' || mode === 'reset') && !forgot && (
            <Field label={t(locale, 'confirmPasswordLabel')}>
              <input
                type="password"
                value={form.password_confirmation}
                onChange={(e) => set('password_confirmation', e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
              />
            </Field>
          )}
          <button className="btn btn-full" type="submit" disabled={busy}>
            {forgot
              ? t(locale, 'authForgotSubmit')
              : mode === 'register'
                ? t(locale, 'authCreateSubmit')
                : mode === 'reset'
                  ? t(locale, 'authResetSubmit')
                  : t(locale, 'authLoginSubmit')}
          </button>
        </form>

        <div className="auth-links">
          {mode === 'login' && !forgot && (
            <button type="button" className="btn ghost" onClick={() => setForgot(true)}>
              {t(locale, 'authForgotLink')}
            </button>
          )}
          {forgot && (
            <button type="button" className="btn ghost" onClick={() => setForgot(false)}>
              {t(locale, 'authBackLogin')}
            </button>
          )}
          {mode === 'login'
            ? <Link href="/register">{t(locale, 'landCreateClinic')}</Link>
            : <Link href="/login">{t(locale, 'authHaveAccount')}</Link>}
        </div>
      </div>
    </div>
  );
}

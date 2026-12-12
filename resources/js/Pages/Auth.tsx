import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Field, Paw } from '../components/ui';
import type { Locale } from '../i18n';

interface Props { mode: 'login' | 'register' | 'reset'; token?: string; email?: string }

export default function Auth({ mode, token, email }: Props) {
  const page = usePage<{ errors: Record<string, string>; flash: { status: string | null } }>();
  const errors = page.props.errors ?? {};
  const [locale, setLocale] = useState<Locale>('pt-BR');
  const [form, setForm] = useState({ name: '', clinic_name: '', email: email ?? '', password: '', password_confirmation: '' });
  const [forgot, setForgot] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setForm({ ...form, [k]: v });
  const post = (url: string, data: object) => {
    setBusy(true);
    router.post(url, data as never, { onFinish: () => setBusy(false) });
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <a className="logo" href="/" style={{ color: 'var(--brick)' }}>
          <span className="seal" style={{ borderColor: 'var(--brick)' }}><Paw /></span>Zunna</a>
        <h1>{mode === 'register' ? 'Criar minha clínica' : mode === 'reset' ? 'Trocar minha senha' : 'Entrar na minha clínica'}</h1>
        <p className="sub">{mode === 'register'
          ? 'Eu cadastro a clínica e já abro a agenda. A equipe entra depois, com o papel de cada um.'
          : 'Agenda, prontuários e cobranças me esperando.'}</p>

        {page.props.flash?.status && <p className="chip ok" role="status">{page.props.flash.status}</p>}

        {mode === 'register' && (
          <div className="locale-row" role="group" aria-label="Idioma">
            {(['pt-BR', 'en', 'es'] as Locale[]).map((l) => (
              <button type="button" key={l} className={locale === l ? 'on' : ''} onClick={() => setLocale(l)}>
                {l === 'pt-BR' ? 'Português' : l === 'en' ? 'English' : 'Español'}</button>
            ))}
          </div>
        )}

        <form onSubmit={(e) => {
          e.preventDefault();
          if (forgot) post('/forgot-password', { email: form.email });
          else if (mode === 'register') post('/register', { ...form, locale });
          else if (mode === 'reset') post('/reset-password', { ...form, token });
          else post('/login', { email: form.email, password: form.password });
        }}>
          {mode === 'register' && (<>
            <Field label="Meu nome" error={errors.name}>
              <input value={form.name} onChange={(e) => set('name', e.target.value)} required autoComplete="name" /></Field>
            <Field label="Nome da minha clínica" error={errors.clinic_name}>
              <input value={form.clinic_name} onChange={(e) => set('clinic_name', e.target.value)} required /></Field>
          </>)}
          <Field label="Meu e-mail" error={errors.email}>
            <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required autoComplete="email" /></Field>
          {!forgot && (
            <Field label={mode === 'reset' ? 'Nova senha' : 'Minha senha'} error={errors.password}>
              <input type="password" value={form.password} onChange={(e) => set('password', e.target.value)}
                required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></Field>
          )}
          {(mode === 'register' || mode === 'reset') && !forgot && (
            <Field label="Confirmo a senha">
              <input type="password" value={form.password_confirmation}
                onChange={(e) => set('password_confirmation', e.target.value)} required minLength={8} autoComplete="new-password" /></Field>
          )}
          <button className="btn" type="submit" disabled={busy} style={{ width: '100%', justifyContent: 'center' }}>
            {forgot ? 'Enviar link de recuperação' : mode === 'register' ? 'Criar e abrir minha agenda' : mode === 'reset' ? 'Salvar nova senha' : 'Entrar'}
          </button>
        </form>

        <div className="auth-links">
          {mode === 'login' && !forgot && (
            <button type="button" className="btn ghost" onClick={() => setForgot(true)}>Esqueci minha senha</button>)}
          {forgot && (
            <button type="button" className="btn ghost" onClick={() => setForgot(false)}>Voltar para entrar</button>)}
          {mode === 'login'
            ? <Link href="/register">Ainda não tenho clínica</Link>
            : <Link href="/login">Já tenho conta</Link>}
        </div>
      </div>
    </div>
  );
}

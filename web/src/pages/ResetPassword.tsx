import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';
import { validateNewPassword } from './Account';

/** Tela mostrada quando a pessoa chega pelo link de "esqueci minha senha". */
export function ResetPassword() {
  const { updatePassword, signOut } = useAuth();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const invalid = validateNewPassword(pw, pw2);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    const err = await updatePassword(pw);
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <div className="auth">
      <div className="auth__art" aria-hidden>
        <div className="auth__sigil">☠</div>
        <div className="auth__title">
          Gates <i>of</i> Hell
        </div>
      </div>
      <form className="auth__card" onSubmit={submit}>
        <div className="eyebrow">Recuperar acesso</div>
        <h1>Escolha uma nova senha</h1>
        <label className="field">
          <span>Nova senha</span>
          <input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" minLength={8} required />
        </label>
        <label className="field">
          <span>Repita a senha</span>
          <input className="input" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" minLength={8} required />
        </label>
        {error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn--block" disabled={busy}>
          {busy ? 'Salvando…' : 'Salvar e entrar'}
        </button>
        <button type="button" className="btn btn--ghost btn--block" onClick={() => void signOut()}>
          Cancelar
        </button>
      </form>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';

const ROLE_LABEL = { player: 'Jogador', master: 'Mestre', admin: 'Admin' } as const;

type Msg = { ok: boolean; text: string } | null;

function Feedback({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <p className={msg.ok ? 'callout' : 'alert'} role={msg.ok ? 'status' : 'alert'}>
      {msg.text}
    </p>
  );
}

/** Senha: ao menos 8 caracteres e confirmação igual (o Supabase exige no mínimo 6). */
export function validateNewPassword(pw: string, confirm: string): string | null {
  if (pw.length < 8) return 'Use pelo menos 8 caracteres.';
  if (pw !== confirm) return 'As senhas não conferem.';
  return null;
}

export function Account() {
  const { profile, session, updateDisplayName, updatePassword, signOutOthers, signOut } = useAuth();
  const [name, setName] = useState(profile?.display_name ?? '');
  const [nameMsg, setNameMsg] = useState<Msg>(null);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [pwMsg, setPwMsg] = useState<Msg>(null);
  const [sessMsg, setSessMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  async function saveName(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const err = await updateDisplayName(name);
    setBusy(false);
    setNameMsg(err ? { ok: false, text: err } : { ok: true, text: 'Nome atualizado. As mensagens novas já saem com ele.' });
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    const invalid = validateNewPassword(pw, pw2);
    if (invalid) {
      setPwMsg({ ok: false, text: invalid });
      return;
    }
    setBusy(true);
    const err = await updatePassword(pw);
    setBusy(false);
    if (err) setPwMsg({ ok: false, text: err });
    else {
      setPwMsg({ ok: true, text: 'Senha alterada.' });
      setPw('');
      setPw2('');
    }
  }

  async function others() {
    setBusy(true);
    const err = await signOutOthers();
    setBusy(false);
    setSessMsg(err ? { ok: false, text: err } : { ok: true, text: 'Pronto: os outros aparelhos foram desconectados.' });
  }

  if (!profile) return null;

  return (
    <section>
      <div className="page-head">
        <div>
          <div className="eyebrow">Perfil</div>
          <h1 className="page-title">Minha conta</h1>
        </div>
      </div>

      <div className="panel">
        <div className="drawer__head">
          <span className={`avatar avatar--lg avatar--${profile.role}`}>{profile.display_name.charAt(0).toUpperCase()}</span>
          <div>
            <h2 className="panel__title">{profile.display_name}</h2>
            <div className="muted small">{session?.user.email ?? 'sem e-mail'}</div>
            <span className={`pill pill--${profile.role}`}>{ROLE_LABEL[profile.role]}</span>
          </div>
        </div>
      </div>

      <form className="panel form" onSubmit={saveName}>
        <h2 className="panel__title">Nome de exibição</h2>
        <p className="hint">É o nome que aparece no chat e nas rolagens.</p>
        <div className="row gap-sm">
          <input className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} aria-label="Nome de exibição" />
          <button className="btn" disabled={busy || !name.trim() || name.trim() === profile.display_name}>
            Salvar
          </button>
        </div>
        <Feedback msg={nameMsg} />
      </form>

      <form className="panel form" onSubmit={savePassword}>
        <h2 className="panel__title">Trocar senha</h2>
        <p className="hint">Se um admin definiu uma senha temporária para você, troque por uma só sua aqui.</p>
        <label className="field">
          <span>Nova senha</span>
          <input className="input" type={show ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" minLength={8} />
        </label>
        <label className="field">
          <span>Repita a nova senha</span>
          <input className="input" type={show ? 'text' : 'password'} value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" minLength={8} />
        </label>
        <label className="check">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> mostrar senha
        </label>
        <div>
          <button className="btn" disabled={busy || !pw}>
            Alterar senha
          </button>
        </div>
        <Feedback msg={pwMsg} />
      </form>

      <div className="panel">
        <h2 className="panel__title">Aparelhos</h2>
        <p className="hint">Perdeu o celular ou entrou num computador emprestado? Desconecte todos os outros aparelhos; este continua logado.</p>
        <div className="row gap wrap">
          <button className="btn btn--ghost" onClick={() => void others()} disabled={busy}>
            Sair dos outros aparelhos
          </button>
          <button className="btn btn--danger" onClick={() => void signOut()}>
            Sair deste aparelho
          </button>
        </div>
        <Feedback msg={sessMsg} />
      </div>
    </section>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { Spinner } from '../../components/States';
import { api, adminToken } from '../../lib/api';
import { MenuPanel } from './MenuPanel';
import { OrdersPanel } from './OrdersPanel';

type Tab = 'orders' | 'menu';

export function AdminApp() {
  const [authed, setAuthed] = useState<boolean | null>(adminToken.get() ? null : false);
  const [tab, setTab] = useState<Tab>('orders');

  useEffect(() => {
    document.title = 'Admin — MELLE PÂTISSERIE';
    if (authed === null) api.admin.session().then(() => setAuthed(true), () => setAuthed(false));
  }, [authed]);

  const logout = async () => {
    await api.admin.logout().catch(() => undefined);
    adminToken.clear();
    setAuthed(false);
  };

  return (
    <div className="admin">
      <header className="admin-header">
        <div className="container admin-header__inner">
          <Logo to="/admin" />
          <span className="admin-header__tag">Admin</span>
          <div className="admin-header__actions">
            <Link to="/" className="btn btn--text btn--sm">View site</Link>
            {authed && <button type="button" className="btn btn--outline btn--sm" onClick={logout}>Log out</button>}
          </div>
        </div>
      </header>

      <main id="main" className="container admin-main">
        {authed === null ? (
          <Spinner label="Checking session" />
        ) : !authed ? (
          <Login onSuccess={() => setAuthed(true)} />
        ) : (
          <>
            <div className="admin-tabs" role="tablist" aria-label="Dashboard sections">
              {(['orders', 'menu'] as const).map((t) => (
                <button
                  key={t} type="button" role="tab" aria-selected={tab === t}
                  className="admin-tabs__tab" onClick={() => setTab(t)}
                >
                  {t === 'orders' ? 'Orders' : 'Menu Management'}
                </button>
              ))}
            </div>
            <div role="tabpanel">
              {tab === 'orders' ? <OrdersPanel onAuthError={() => setAuthed(false)} /> : <MenuPanel onAuthError={() => setAuthed(false)} />}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function Login({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) return setError('Please enter the admin password.');
    setBusy(true);
    setError('');
    try {
      const { token } = await api.admin.login(password);
      adminToken.set(token);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
      setBusy(false);
    }
  };

  return (
    <form className="login-card" onSubmit={submit} noValidate>
      <h1 className="login-card__title">Staff sign in</h1>
      <p className="muted">Manage orders and the menu.</p>
      <div className="field">
        <label className="field__label" htmlFor="admin-password">Password</label>
        <input
          id="admin-password" className="input" type="password" autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error || undefined}
          aria-describedby={error ? 'login-error' : undefined}
        />
        {error && <p className="field__error" id="login-error" role="alert">{error}</p>}
      </div>
      <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}

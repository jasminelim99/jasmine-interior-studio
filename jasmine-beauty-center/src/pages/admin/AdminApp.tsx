import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { ApiError, adminToken, api } from '../../lib/api';
import { useTitle } from '../../lib/useTitle';
import { AppointmentsPanel } from './AppointmentsPanel';
import { CatalogPanel } from './CatalogPanel';
import { CustomersPanel } from './CustomersPanel';
import { DashboardPanel } from './DashboardPanel';
import { OrdersPanel } from './OrdersPanel';
import { SettingsPanel } from './SettingsPanel';
import './admin.css';

const LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/appointments', label: 'Appointments' },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/treatments', label: 'Treatments' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/settings', label: 'Settings' },
];

export default function AdminApp() {
  useTitle('Admin');
  const [authed, setAuthed] = useState<boolean | null>(adminToken.get() ? null : false);

  useEffect(() => {
    if (authed === null) api('/api/admin/session', { admin: true }).then(() => setAuthed(true), () => setAuthed(false));
    const onLogout = () => setAuthed(false);
    window.addEventListener('jasmine-admin-logout', onLogout);
    return () => window.removeEventListener('jasmine-admin-logout', onLogout);
  }, [authed]);

  if (authed === null) return <div className="admin-login"><p className="muted">Checking session…</p></div>;
  if (!authed) return <Login onDone={() => setAuthed(true)} />;

  const logout = async () => {
    await api('/api/admin/logout', { method: 'POST', admin: true }).catch(() => {});
    adminToken.clear();
    setAuthed(false);
  };

  return (
    <div className="admin">
      <aside className="admin-side">
        <Link to="/" className="logo"><span className="logo-name">Jasmine</span><span className="logo-sub">Admin</span></Link>
        <nav>
          {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>)}
        </nav>
        <button className="admin-logout" onClick={logout}>Sign out</button>
      </aside>
      <main className="admin-main">
        <Routes>
          <Route index element={<DashboardPanel />} />
          <Route path="appointments" element={<AppointmentsPanel />} />
          <Route path="orders" element={<OrdersPanel />} />
          <Route path="treatments" element={<CatalogPanel kind="treatments" />} />
          <Route path="products" element={<CatalogPanel kind="products" />} />
          <Route path="customers" element={<CustomersPanel />} />
          <Route path="customers/:id" element={<CustomersPanel />} />
          <Route path="settings" element={<SettingsPanel />} />
          <Route path="*" element={<DashboardPanel />} />
        </Routes>
      </main>
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { token } = await api<{ token: string }>('/api/admin/login', { method: 'POST', body: { password } });
      adminToken.set(token);
      onDone();
    } catch (err) {
      setError((err as ApiError).message);
      setBusy(false);
    }
  }

  return (
    <div className="admin-login">
      <form className="panel" onSubmit={submit}>
        <div className="logo" style={{ marginBottom: 32 }}><span className="logo-name">Jasmine</span><span className="logo-sub">Staff sign in</span></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="field">
          <label htmlFor="pw">Password</label>
          <input id="pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        </div>
        <button className="btn btn-block" disabled={busy || !password}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/" className="link" style={{ display: 'inline-block', marginTop: 24 }}>Back to website</Link>
      </form>
    </div>
  );
}

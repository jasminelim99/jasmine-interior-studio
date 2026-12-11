import { Link } from 'react-router-dom';
import { Badge, ErrorState, Loading } from '../../components/States';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';

interface Stats {
  totalAppointments: number; pendingAppointments: number; confirmedAppointments: number; totalOrders: number; pendingOrders: number;
  activity: { kind: 'appointment' | 'order'; id: number; ref: string; at: string; status: string; title: string; detail: string }[];
}

export function DashboardPanel() {
  const { data, error, loading, reload } = useAsync(() => api<Stats>('/api/admin/dashboard', { admin: true }), []);
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error?.message ?? ''} onRetry={reload} />;
  return (
    <>
      <div className="admin-head"><h1>Dashboard</h1></div>
      <div className="stats">
        <Link to="/admin/appointments" className="stat"><div className="n">{data.totalAppointments}</div><div className="l">Total appointments</div></Link>
        <Link to="/admin/appointments?status=pending" className={`stat${data.pendingAppointments ? ' hl' : ''}`}><div className="n">{data.pendingAppointments}</div><div className="l">Pending approval</div></Link>
        <Link to="/admin/appointments?status=confirmed" className="stat"><div className="n">{data.confirmedAppointments}</div><div className="l">Confirmed</div></Link>
        <Link to="/admin/orders" className="stat"><div className="n">{data.totalOrders}</div><div className="l">Product orders</div></Link>
        <Link to="/admin/orders?status=pending" className={`stat${data.pendingOrders ? ' hl' : ''}`}><div className="n">{data.pendingOrders}</div><div className="l">New orders</div></Link>
      </div>
      <h2 style={{ fontSize: 28, marginBottom: 14 }}>Recent activity</h2>
      {data.activity.length === 0 ? <p className="muted">No activity yet.</p> : (
        <ul className="activity">
          {data.activity.map((a) => (
            <li key={`${a.kind}-${a.id}`}>
              <span className="kind">{a.kind === 'appointment' ? 'Appointment' : 'Order'} · {a.ref}</span>
              <span><strong style={{ fontWeight: 450 }}>{a.title}</strong><br /><span className="muted">{a.detail}</span></span>
              <Badge status={a.status} label={a.status} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

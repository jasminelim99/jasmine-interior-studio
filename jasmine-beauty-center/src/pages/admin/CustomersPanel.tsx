import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  APPOINTMENT_STATUS_LABEL, ORDER_STATUS_LABEL, formatDate, formatPrice, formatRM, formatTime, type Appointment, type Customer, type Order,
} from '../../../shared/types';
import { Badge, ErrorState, Loading } from '../../components/States';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';

export function CustomersPanel() {
  const { id } = useParams();
  return id ? <CustomerDetail id={Number(id)} /> : <CustomerList />;
}

function CustomerList() {
  const [q, setQ] = useState('');
  const { data, error, loading, reload } = useAsync(() => api<Customer[]>('/api/admin/customers', { admin: true }), []);
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error?.message ?? ''} onRetry={reload} />;
  const needle = q.trim().toLowerCase();
  const digits = needle.replace(/\D/g, '');
  const list = data.filter((c) => !needle || c.name.toLowerCase().includes(needle) || (digits && c.phone.includes(digits)));

  return (
    <>
      <div className="admin-head">
        <h1>Customers</h1>
        <input className="input-sm" placeholder="Search name or phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" />
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Name</th><th>Phone</th><th>Appointments</th><th>Orders</th><th>Last activity</th><th></th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id}>
                <td><Link to={`/admin/customers/${c.id}`}>{c.name}</Link></td>
                <td>{c.phone}</td>
                <td>{c.appointmentCount}</td>
                <td>{c.orderCount}</td>
                <td>{c.lastActivity ? new Date(c.lastActivity).toLocaleDateString('en-GB', { dateStyle: 'medium' }) : '–'}</td>
                <td><Link className="btn btn-small btn-ghost" to={`/admin/customers/${c.id}`}>View</Link></td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={6} className="muted">No customers found.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function CustomerDetail({ id }: { id: number }) {
  const { data, error, loading, reload } = useAsync(
    () => api<{ customer: Customer; appointments: Appointment[]; orders: Order[] }>(`/api/admin/customers/${id}`, { admin: true }), [id],
  );
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error?.message ?? ''} onRetry={reload} />;
  const { customer: c, appointments, orders } = data;
  return (
    <>
      <Link to="/admin/customers" className="link">All customers</Link>
      <div className="admin-head" style={{ marginTop: 20 }}>
        <div>
          <h1>{c.name}</h1>
          <p className="muted"><a href={`tel:${c.phone}`}>{c.phone}</a> · Customer since {new Date(c.createdAt).toLocaleDateString('en-GB', { dateStyle: 'medium' })}</p>
        </div>
      </div>
      <h2 style={{ fontSize: 26, margin: '8px 0 12px' }}>Appointments</h2>
      {appointments.length === 0 ? <p className="muted">None yet.</p> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Date</th><th>Time</th><th>Treatment</th><th>Price</th><th>Status</th></tr></thead>
          <tbody>{appointments.map((a) => (
            <tr key={a.id}><td>{formatDate(a.date)}</td><td>{formatTime(a.time)}</td><td>{a.treatmentName}</td><td>{formatPrice(a.price, a.priceType)}</td>
              <td><Badge status={a.status} label={APPOINTMENT_STATUS_LABEL[a.status]} /></td></tr>
          ))}</tbody>
        </table></div>
      )}
      <h2 style={{ fontSize: 26, margin: '32px 0 12px' }}>Orders</h2>
      {orders.length === 0 ? <p className="muted">None yet.</p> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>{orders.map((o) => (
            <tr key={o.id}><td>{o.ref}</td><td>{new Date(o.createdAt).toLocaleDateString('en-GB', { dateStyle: 'medium' })}</td>
              <td>{o.items.map((i) => `${i.quantity} × ${i.name}`).join(', ')}</td><td>{formatRM(o.total)}</td>
              <td><Badge status={o.status} label={ORDER_STATUS_LABEL[o.status]} /></td></tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}

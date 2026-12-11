import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  APPOINTMENT_STATUSES, APPOINTMENT_STATUS_LABEL, formatDate, formatDuration, formatPrice, formatTime,
  type Appointment, type AppointmentStatus,
} from '../../../shared/types';
import { Badge, ErrorState, Loading } from '../../components/States';
import { ApiError, api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';

export function AppointmentsPanel() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as AppointmentStatus | '';
  const date = params.get('date') ?? '';
  const { data, error, loading, reload } = useAsync(() => api<Appointment[]>('/api/admin/appointments', { admin: true }), []);
  const [busy, setBusy] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };

  async function update(a: Appointment, next: AppointmentStatus) {
    let adminNote: string | undefined;
    if (next === 'cancelled') {
      const reason = window.prompt(a.status === 'pending' ? 'Reason for declining (optional)' : 'Reason for cancelling (optional)', '');
      if (reason === null) return;
      adminNote = reason;
    }
    setBusy(a.id);
    setActionError(null);
    try {
      await api(`/api/admin/appointments/${a.id}`, { method: 'PATCH', admin: true, body: { status: next, adminNote } });
      reload();
    } catch (e) {
      setActionError((e as ApiError).message);
    } finally {
      setBusy(null);
    }
  }

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error?.message ?? ''} onRetry={reload} />;

  const counts = Object.fromEntries(APPOINTMENT_STATUSES.map((s) => [s, data.filter((a) => a.status === s).length]));
  const list = data
    .filter((a) => (!status || a.status === status) && (!date || a.date === date))
    .sort((a, b) => (status === 'completed' || status === 'cancelled' ? -1 : 1) * `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Appointments</h1>
          <p className="muted">Requests stay pending until you approve them. Approved times are blocked for other customers.</p>
        </div>
        <label className="toggle">Date <input type="date" className="input-sm" value={date} onChange={(e) => set('date', e.target.value)} /></label>
      </div>
      <div className="tabs" style={{ marginBottom: 20 }}>
        <button className={`pill${!status ? ' active' : ''}`} onClick={() => set('status', '')}>All<span className="count">{data.length}</span></button>
        {APPOINTMENT_STATUSES.map((s) => (
          <button key={s} className={`pill${status === s ? ' active' : ''}`} onClick={() => set('status', s)}>
            {APPOINTMENT_STATUS_LABEL[s]}<span className="count">{counts[s]}</span>
          </button>
        ))}
      </div>
      {actionError && <p className="form-error" role="alert">{actionError}</p>}
      {list.length === 0 ? <p className="muted">No appointments here.</p> : (
        <div className="cards">
          {list.map((a) => (
            <article key={a.id} className="card">
              <div className="card-grid">
                <div>
                  <div className="when">{formatTime(a.time)}</div>
                  <div className="sub">{formatDate(a.date)}</div>
                </div>
                <div>
                  <h3>{a.customerName} · <a href={`tel:${a.phone.replace(/[^\d+]/g, '')}`}>{a.phone}</a></h3>
                  <p className="sub">{a.treatmentName} · {formatDuration(a.duration)} · {formatPrice(a.price, a.priceType)} · {a.ref}</p>
                  {a.remarks && <p className="remarks">{a.remarks}</p>}
                  {a.adminNote && <p className="sub" style={{ marginTop: 6 }}>Note: {a.adminNote}</p>}
                </div>
                <div className="card-actions">
                  <Badge status={a.status} label={APPOINTMENT_STATUS_LABEL[a.status]} />
                  {a.status === 'pending' && <>
                    <button className="btn btn-small" disabled={busy === a.id} onClick={() => update(a, 'confirmed')}>Approve</button>
                    <button className="btn btn-small btn-danger" disabled={busy === a.id} onClick={() => update(a, 'cancelled')}>Decline</button>
                  </>}
                  {a.status === 'confirmed' && <>
                    <button className="btn btn-small btn-ghost" disabled={busy === a.id} onClick={() => update(a, 'completed')}>Mark completed</button>
                    <button className="btn btn-small btn-danger" disabled={busy === a.id} onClick={() => update(a, 'cancelled')}>Cancel</button>
                  </>}
                  {(a.status === 'cancelled' || a.status === 'completed') && (
                    <select className="input-sm" aria-label="Change status" value={a.status} disabled={busy === a.id}
                      onChange={(e) => update(a, e.target.value as AppointmentStatus)}>
                      {APPOINTMENT_STATUSES.map((s) => <option key={s} value={s}>{APPOINTMENT_STATUS_LABEL[s]}</option>)}
                    </select>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

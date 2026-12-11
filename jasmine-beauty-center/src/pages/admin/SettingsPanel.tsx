import { useEffect, useState, type FormEvent } from 'react';
import { DAY_NAMES, formatDate, type Settings } from '../../../shared/types';
import { ErrorState, Loading } from '../../components/States';
import { ApiError, api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import { ImageField } from './ImageField';

const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function SettingsPanel() {
  const { data, error, loading, reload } = useAsync(() => api<Settings>('/api/admin/settings', { admin: true }), []);
  const [s, setS] = useState<Settings | null>(null);
  const [newDate, setNewDate] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setS(data); }, [data]);

  if (loading && !s) return <Loading />;
  if (error || !s) return <ErrorState message={error?.message ?? ''} onRetry={reload} />;

  const setDay = (i: number, patch: Partial<Settings['hours'][number]>) =>
    setS({ ...s, hours: s.hours.map((h, j) => (j === i ? { ...h, ...patch } : h)) });
  const setBiz = (k: keyof Settings['business'], v: string) => setS({ ...s, business: { ...s.business, [k]: v } });

  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy || !s) return;
    setBusy(true); setSaved(false); setFormError(null); setFields({});
    try {
      setS(await api<Settings>('/api/admin/settings', { method: 'PUT', admin: true, body: s }));
      setSaved(true);
    } catch (err) {
      setFormError((err as ApiError).message);
      setFields((err as ApiError).fields ?? {});
    } finally {
      setBusy(false);
    }
  }

  const fe = (k: string) => fields[k] && <span className="field-error">{fields[k]}</span>;
  const biz = (k: keyof Settings['business'], label: string, placeholder = '') => (
    <div className={`field${fields[`business.${k}`] ? ' has-error' : ''}`}>
      <label htmlFor={`b-${k}`}>{label}</label>
      <input id={`b-${k}`} value={s.business[k]} placeholder={placeholder} onChange={(e) => setBiz(k, e.target.value)} />
      {fe(`business.${k}`)}
    </div>
  );

  return (
    <form onSubmit={save}>
      <div className="admin-head">
        <h1>Settings</h1>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          {saved && <span className="saved">Saved. The website is updated.</span>}
          <button className="btn btn-small" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </div>
      {formError && <p className="form-error" role="alert">{formError}</p>}

      <section className="settings-section">
        <h2>Business hours</h2>
        <div className="hours-grid">
          {ORDER.map((i) => (
            <div key={i} style={{ display: 'contents' }}>
              <span>{DAY_NAMES[i]}</span>
              <label className="toggle"><input type="checkbox" checked={!s.hours[i].closed} onChange={(e) => setDay(i, { closed: !e.target.checked })} />Open</label>
              <input type="time" className="input-sm" aria-label={`${DAY_NAMES[i]} opening`} value={s.hours[i].open} disabled={s.hours[i].closed} onChange={(e) => setDay(i, { open: e.target.value })} />
              <input type="time" className="input-sm" aria-label={`${DAY_NAMES[i]} closing`} value={s.hours[i].close} disabled={s.hours[i].closed} onChange={(e) => setDay(i, { close: e.target.value })} />
            </div>
          ))}
        </div>
        {fe('hours')}
      </section>

      <section className="settings-section">
        <h2>Appointment slots</h2>
        <div className="two-col" style={{ maxWidth: 680 }}>
          <div className="field">
            <label htmlFor="interval">Start times every</label>
            <select id="interval" value={s.slotInterval} onChange={(e) => setS({ ...s, slotInterval: Number(e.target.value) })}>
              {[15, 20, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m} minutes</option>)}
            </select>
          </div>
          <div className={`field${fields.minNoticeMinutes ? ' has-error' : ''}`}>
            <label htmlFor="notice">Minimum notice (minutes)</label>
            <input id="notice" inputMode="numeric" value={s.minNoticeMinutes} onChange={(e) => setS({ ...s, minNoticeMinutes: Number(e.target.value) || 0 })} />
            {fe('minNoticeMinutes')}
          </div>
          <div className={`field${fields.bookingWindowDays ? ' has-error' : ''}`}>
            <label htmlFor="window">Bookable days ahead</label>
            <input id="window" inputMode="numeric" value={s.bookingWindowDays} onChange={(e) => setS({ ...s, bookingWindowDays: Number(e.target.value) || 0 })} />
            {fe('bookingWindowDays')}
          </div>
        </div>
        <p className="muted" style={{ fontSize: 14 }}>A treatment's duration is set on the Treatments page. Each time can hold one confirmed appointment; pending requests do not block a time until you approve them.</p>
      </section>

      <section className="settings-section">
        <h2>Unavailable dates</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <input type="date" className="input-sm" aria-label="Add unavailable date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
          <button type="button" className="btn btn-small btn-ghost" disabled={!newDate}
            onClick={() => { setS({ ...s, unavailableDates: [...new Set([...s.unavailableDates, newDate])].sort() }); setNewDate(''); }}>
            Add date
          </button>
        </div>
        <div className="date-chips">
          {s.unavailableDates.length === 0 && <span className="muted" style={{ fontSize: 14 }}>No closures planned.</span>}
          {s.unavailableDates.map((d) => (
            <span key={d} className="date-chip">{formatDate(d)}
              <button type="button" aria-label={`Remove ${d}`} onClick={() => setS({ ...s, unavailableDates: s.unavailableDates.filter((x) => x !== d) })}>×</button>
            </span>
          ))}
        </div>
        {fe('unavailableDates')}
      </section>

      <section className="settings-section">
        <h2>Homepage hero photo</h2>
        <div style={{ maxWidth: 560 }}><ImageField id="hero" value={s.heroImage} onChange={(v) => setS({ ...s, heroImage: v })} error={fields.heroImage} /></div>
      </section>

      <section className="settings-section">
        <h2>Business details</h2>
        <div className="two-col" style={{ maxWidth: 760 }}>
          {biz('name', 'Business name')}
          {biz('phone', 'Phone')}
          {biz('whatsapp', 'WhatsApp number', '60123456789')}
          {biz('email', 'Email')}
          {biz('instagram', 'Instagram link', 'https://instagram.com/…')}
          {biz('facebook', 'Facebook link', 'https://facebook.com/…')}
        </div>
        <div style={{ maxWidth: 760 }}>
          {biz('address', 'Address')}
          {biz('mapsQuery', 'Google Maps search (place name or address)')}
        </div>
      </section>
    </form>
  );
}

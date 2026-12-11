import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  TREATMENT_CATEGORIES, addDays, dayOfWeek, formatDate, formatDuration, formatPrice, formatTime, isValidPhone,
  type Availability, type PublicAppointment, type Treatment,
} from '../../shared/types';
import { ErrorState, Loading } from '../components/States';
import { ApiError, api, newClientRef } from '../lib/api';
import { useSite } from '../lib/site';
import { useAsync } from '../lib/useAsync';
import { useTitle } from '../lib/useTitle';

export function Book() {
  useTitle('Book Appointment');
  const site = useSite();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data: treatments, error, loading, reload } = useAsync(() => api<Treatment[]>('/api/treatments'), []);

  const treatment = treatments?.find((t) => t.slug === params.get('treatment'));
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [remarks, setRemarks] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const clientRef = useRef(newClientRef());
  const dateRef = useRef<HTMLDivElement>(null);

  const days = useMemo(() => {
    if (!site) return [];
    return Array.from({ length: Math.min(site.bookingWindowDays, 45) + 1 }, (_, i) => {
      const d = addDays(site.today, i);
      const closed = site.hours[dayOfWeek(d)].closed || site.unavailableDates.includes(d);
      return { date: d, closed };
    });
  }, [site]);

  // Load slots whenever treatment/date changes.
  useEffect(() => {
    setTime('');
    setAvailability(null);
    setSlotsError(null);
    if (!treatment || !date) return;
    let alive = true;
    api<Availability>(`/api/availability?treatmentId=${treatment.id}&date=${date}`).then(
      (a) => alive && setAvailability(a),
      (e: Error) => alive && setSlotsError(e.message),
    );
    return () => { alive = false; };
  }, [treatment, date]);

  const chooseTreatment = (t: Treatment) => {
    setParams({ treatment: t.slug }, { replace: true });
    setTimeout(() => dateRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (submitting || !treatment || !date || !time) return;
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.customerName = 'Please enter your name.';
    if (!phone.trim()) errs.phone = 'Please enter your phone number.';
    else if (!isValidPhone(phone)) errs.phone = 'Please enter a valid phone number, e.g. 012-345 6789.';
    setFieldErrors(errs);
    setFormError(null);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      const appt = await api<PublicAppointment>('/api/appointments', {
        method: 'POST',
        body: { clientRef: clientRef.current, treatmentId: treatment.id, date, time, customerName: name, phone, remarks },
      });
      navigate(`/booking/${appt.ref}`, { replace: true });
    } catch (err) {
      const e2 = err as ApiError;
      setFormError(e2.message);
      setFieldErrors(e2.fields ?? {});
      if (e2.status === 409) {
        // The slot was taken or closed: refresh the times and let the customer pick again.
        clientRef.current = newClientRef();
        api<Availability>(`/api/availability?treatmentId=${treatment.id}&date=${date}`).then(setAvailability, () => {});
        setTime('');
      }
      setSubmitting(false);
    }
  }

  if (loading && !treatments) return <Loading />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <div className="wrap narrow">
      <header className="page-head">
        <p className="eyebrow">Appointments</p>
        <h1>Book a treatment</h1>
        <p>Send a request and we will confirm your appointment by phone or WhatsApp.</p>
      </header>

      <form className="steps" onSubmit={submit} noValidate>
        <section className="step">
          <div className="step-head">
            <span className="step-num">01</span><h2>Treatment</h2>
            {treatment && <span className="step-summary">{treatment.showDuration && `${formatDuration(treatment.duration)} · `}{formatPrice(treatment.price, treatment.priceType)}</span>}
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="treatment" className="visually-hidden">Treatment</label>
            <select id="treatment" value={treatment?.slug ?? ''} onChange={(e) => {
              const t = treatments?.find((x) => x.slug === e.target.value);
              if (t) chooseTreatment(t);
            }}>
              <option value="" disabled>Choose a treatment</option>
              {TREATMENT_CATEGORIES.map((c) => (
                <optgroup key={c.slug} label={c.name}>
                  {(treatments ?? []).filter((t) => t.category === c.slug).map((t) => (
                    <option key={t.id} value={t.slug}>{t.name} · {formatPrice(t.price, t.priceType)}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </section>

        <section className="step" ref={dateRef} aria-disabled={!treatment}>
          <div className="step-head">
            <span className="step-num">02</span><h2>Date</h2>
            {date && <span className="step-summary">{formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</span>}
          </div>
          {!treatment ? <p className="muted">Choose a treatment first.</p> : (
            <div className="days" role="group" aria-label="Choose a date">
              {days.map((d) => (
                <button type="button" key={d.date} disabled={d.closed} className={`day${date === d.date ? ' active' : ''}`}
                  aria-pressed={date === d.date} onClick={() => setDate(d.date)}
                  aria-label={`${formatDate(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}${d.closed ? ', closed' : ''}`}>
                  <div className="dow">{formatDate(d.date, { weekday: 'short' })}</div>
                  <div className="dnum">{formatDate(d.date, { day: 'numeric' })}</div>
                  <div className="mon">{formatDate(d.date, { month: 'short' })}</div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="step">
          <div className="step-head">
            <span className="step-num">03</span><h2>Time</h2>
            {time && <span className="step-summary">{formatTime(time)}</span>}
          </div>
          {!treatment || !date ? <p className="muted">Choose a date to see available times.</p>
            : slotsError ? <p className="form-error">{slotsError}</p>
            : !availability ? <p className="muted">Checking available times…</p>
            : availability.closedReason ? <p className="notice">{availability.closedReason}</p>
            : (
              <div className="slots" role="group" aria-label="Choose a time">
                {availability.slots.map((s) => (
                  <button type="button" key={s.time} className={`slot${time === s.time ? ' active' : ''}`} disabled={!s.available}
                    aria-pressed={time === s.time} onClick={() => setTime(s.time)}
                    aria-label={`${formatTime(s.time)}${s.available ? '' : ', booked'}`}>
                    {formatTime(s.time)}
                  </button>
                ))}
              </div>
            )}
        </section>

        <section className="step">
          <div className="step-head"><span className="step-num">04</span><h2>Your details</h2></div>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="two-col">
            <div className={`field${fieldErrors.customerName ? ' has-error' : ''}`}>
              <label htmlFor="name">Name</label>
              <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
              {fieldErrors.customerName && <span className="field-error">{fieldErrors.customerName}</span>}
            </div>
            <div className={`field${fieldErrors.phone ? ' has-error' : ''}`}>
              <label htmlFor="phone">Phone number</label>
              <input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="012-345 6789" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />
              {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
            </div>
          </div>
          <div className={`field${fieldErrors.remarks ? ' has-error' : ''}`}>
            <label htmlFor="remarks">Remarks (optional)</label>
            <textarea id="remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={500}
              placeholder="Skin concerns, allergies or anything we should know" />
            {fieldErrors.remarks && <span className="field-error">{fieldErrors.remarks}</span>}
          </div>
          <p className="notice" style={{ marginBottom: 28 }}>
            This is a request. Your appointment is confirmed only after we approve it.
          </p>
          <button className="btn btn-block" type="submit" disabled={!treatment || !date || !time || submitting}>
            {submitting ? 'Sending request…' : 'Request Appointment'}
          </button>
        </section>
      </form>
    </div>
  );
}

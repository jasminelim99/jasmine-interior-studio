import { Link, useParams } from 'react-router-dom';
import { APPOINTMENT_STATUS_LABEL, formatDate, formatDuration, formatRM, formatTime, type PublicAppointment } from '../../shared/types';
import { Badge, ErrorState, Loading } from '../components/States';
import { api } from '../lib/api';
import { useSite } from '../lib/site';
import { useAsync } from '../lib/useAsync';
import { useTitle } from '../lib/useTitle';

const COPY: Record<PublicAppointment['status'], { title: string; lead: string }> = {
  pending: {
    title: 'Appointment received',
    lead: 'Thank you. Your request is pending. We will contact you shortly to confirm your appointment.',
  },
  confirmed: { title: 'Appointment confirmed', lead: 'Your appointment is confirmed. We look forward to seeing you.' },
  completed: { title: 'Thank you for visiting', lead: 'We hope you enjoyed your treatment.' },
  cancelled: { title: 'Appointment cancelled', lead: 'This appointment has been cancelled. You are welcome to book another time.' },
};

export function BookingStatus() {
  const { ref = '' } = useParams();
  const site = useSite();
  const { data: a, error, loading, reload } = useAsync(() => api<PublicAppointment>(`/api/appointments/${encodeURIComponent(ref)}`), [ref]);
  useTitle(a ? COPY[a.status].title : 'Appointment');

  if (loading && !a) return <Loading />;
  if (error || !a) return <ErrorState message={error?.message ?? 'Not found'} onRetry={reload} />;
  const copy = COPY[a.status];
  const wa = site?.business.whatsapp;

  return (
    <div className="wrap narrow confirm">
      <Badge status={a.status} label={APPOINTMENT_STATUS_LABEL[a.status]} />
      <h1>{copy.title}</h1>
      <p className="lead">{copy.lead}</p>
      <div className="panel rows">
        <div className="row"><span>Reference</span><strong>{a.ref}</strong></div>
        <div className="row"><span>Name</span><span>{a.firstName}</span></div>
        <div className="row"><span>Treatment</span><span>{a.treatmentName}</span></div>
        <div className="row"><span>Date</span><span>{formatDate(a.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
        <div className="row"><span>Time</span><span>{formatTime(a.time)} · {formatDuration(a.duration)}</span></div>
        <div className="row"><span>Price</span><span>{formatRM(a.price)}</span></div>
      </div>
      <p className="muted" style={{ marginTop: 24, fontSize: 14 }}>Save this page to check your status later.</p>
      <div className="hero-ctas" style={{ justifyContent: 'center' }}>
        {wa && (
          <a className="btn" href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hello, I sent an appointment request (${a.ref}).`)}`} target="_blank" rel="noreferrer">
            WhatsApp us
          </a>
        )}
        <Link to="/" className="btn btn-outline">Back to home</Link>
      </div>
    </div>
  );
}

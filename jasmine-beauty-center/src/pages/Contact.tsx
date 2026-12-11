import { summariseHours } from '../lib/hours';
import { useSite } from '../lib/site';
import { useTitle } from '../lib/useTitle';

export function Contact() {
  useTitle('Contact');
  const site = useSite();
  const b = site?.business;
  return (
    <div className="wrap">
      <header className="page-head">
        <p className="eyebrow">Contact</p>
        <h1>Visit us</h1>
      </header>
      <div className="contact-grid">
        <div>
          <div className="contact-item"><span className="eyebrow">Address</span><p>{b?.address}</p></div>
          <div className="contact-item"><span className="eyebrow">Phone</span>{b && <a href={`tel:${b.phone.replace(/[^\d+]/g, '')}`}>{b.phone}</a>}</div>
          {b?.whatsapp && (
            <div className="contact-item"><span className="eyebrow">WhatsApp</span>
              <a href={`https://wa.me/${b.whatsapp}`} target="_blank" rel="noreferrer">Message us</a></div>
          )}
          {b?.email && <div className="contact-item"><span className="eyebrow">Email</span><a href={`mailto:${b.email}`}>{b.email}</a></div>}
          <div className="contact-item">
            <span className="eyebrow">Hours</span>
            {site && summariseHours(site.hours).map(([d, t]) => <p key={d}>{d}: {t}</p>)}
          </div>
          {(b?.instagram || b?.facebook) && (
            <div className="contact-item" style={{ display: 'flex', gap: 28, borderBottom: 0 }}>
              {b.instagram && <a href={b.instagram} target="_blank" rel="noreferrer">Instagram</a>}
              {b.facebook && <a href={b.facebook} target="_blank" rel="noreferrer">Facebook</a>}
            </div>
          )}
        </div>
        {b && (
          <iframe className="map" title="Map to Jasmine Beauty Center" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
            src={`https://www.google.com/maps?q=${encodeURIComponent(b.mapsQuery || b.address)}&output=embed`} />
        )}
      </div>
    </div>
  );
}

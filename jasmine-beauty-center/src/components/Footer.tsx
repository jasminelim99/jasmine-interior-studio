import { Link } from 'react-router-dom';
import { summariseHours } from '../lib/hours';
import { useSite } from '../lib/site';

export function Footer() {
  const site = useSite();
  const b = site?.business;
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <div className="logo" style={{ marginBottom: 18 }}>
              <span className="logo-name">Jasmine</span>
              <span className="logo-sub">Beauty Center</span>
            </div>
          </div>
          <div>
            <h4>Visit</h4>
            <p>{b?.address}</p>
          </div>
          <div>
            <h4>Call</h4>
            <p>{b && <a href={`tel:${b.phone.replace(/[^\d+]/g, '')}`}>{b.phone}</a>}</p>
          </div>
          <div>
            <h4>Hours</h4>
            <ul>
              {site && summariseHours(site.hours).map(([days, time]) => (
                <li key={days}><span>{days}</span><span>{time}</span></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {b?.name ?? 'Jasmine Beauty Center'}</span>
          <nav aria-label="Footer">
            {b?.instagram && <a href={b.instagram} target="_blank" rel="noreferrer">Instagram</a>}
            {b?.facebook && <a href={b.facebook} target="_blank" rel="noreferrer">Facebook</a>}
            <Link to="/admin">Staff</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}

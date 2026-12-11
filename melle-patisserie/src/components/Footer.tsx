import { Link } from 'react-router-dom';
import { FacebookIcon, InstagramIcon, TiktokIcon } from './Icons';
import { Logo } from './Logo';

// Placeholder details — replace with the café's real information before launch.
export function Footer() {
  return (
    <footer id="contact" className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <Logo />
          <p>French-Inspired Cakes &amp; Desserts.</p>
          <ul className="social" aria-label="Social media">
            <li><a href="#" aria-label="Instagram (placeholder)"><InstagramIcon /></a></li>
            <li><a href="#" aria-label="Facebook (placeholder)"><FacebookIcon /></a></li>
            <li><a href="#" aria-label="TikTok (placeholder)"><TiktokIcon /></a></li>
          </ul>
        </div>
        <div>
          <h2 className="site-footer__heading">Visit</h2>
          <address className="site-footer__text">
            [Street address]<br />[City, Postcode]
          </address>
        </div>
        <div>
          <h2 className="site-footer__heading">Hours</h2>
          <ul className="site-footer__hours">
            <li><span>Tue – Fri</span><span>11:00 – 21:00</span></li>
            <li><span>Sat – Sun</span><span>10:00 – 22:00</span></li>
            <li><span>Monday</span><span>Closed</span></li>
          </ul>
        </div>
        <div>
          <h2 className="site-footer__heading">Contact</h2>
          <p className="site-footer__text">
            <a href="tel:+60000000000">+60 0-0000 0000</a><br />
            <a href="mailto:hello@example.com">hello@example.com</a>
          </p>
        </div>
      </div>
      <div className="container site-footer__base">
        <p>© {new Date().getFullYear()} MELLE PÂTISSERIE</p>
        <nav aria-label="Footer" className="site-footer__nav">
          <Link to="/menu">Menu</Link>
          <Link to="/track">Track order</Link>
          <Link to="/admin">Staff login</Link>
        </nav>
      </div>
    </footer>
  );
}

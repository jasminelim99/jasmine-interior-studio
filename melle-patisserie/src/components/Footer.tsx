import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../shared/types';
import { FacebookIcon, InstagramIcon, TiktokIcon } from './Icons';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <Logo />
          <p>French-Inspired Cakes &amp; Desserts.</p>
          <ul className="social" aria-label="Social media">
            {/* Placeholder links — replace with the café's real profiles. */}
            <li><a href="#" aria-label="Instagram (placeholder)"><InstagramIcon /></a></li>
            <li><a href="#" aria-label="Facebook (placeholder)"><FacebookIcon /></a></li>
            <li><a href="#" aria-label="TikTok (placeholder)"><TiktokIcon /></a></li>
          </ul>
        </div>
        <div>
          <h2 className="site-footer__heading">Explore</h2>
          <ul className="site-footer__links">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/menu">Menu</Link></li>
            <li><Link to="/#about">About Us</Link></li>
            <li><Link to="/#contact">Contact</Link></li>
            <li><Link to="/cart">Your Cart</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="site-footer__heading">Menu</h2>
          <ul className="site-footer__links">
            {CATEGORIES.map((c) => (
              <li key={c.slug}><Link to={`/menu?category=${c.slug}`}>{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="site-footer__heading">Opening Hours</h2>
          <ul className="site-footer__hours">
            <li><span>Tue – Fri</span><span>11:00 – 21:00</span></li>
            <li><span>Sat – Sun</span><span>10:00 – 22:00</span></li>
            <li><span>Monday</span><span>Closed</span></li>
          </ul>
        </div>
      </div>
      <div className="container site-footer__base">
        <p>© {new Date().getFullYear()} MELLE PÂTISSERIE. All rights reserved.</p>
        <Link to="/admin" className="site-footer__admin">Staff login</Link>
      </div>
    </footer>
  );
}

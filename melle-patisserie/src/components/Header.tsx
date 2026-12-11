import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useCart } from '../lib/cart';
import { BagIcon, CloseIcon, MenuIcon } from './Icons';
import { Logo } from './Logo';

const NAV = [
  { to: '/', label: 'Home', match: (p: string, h: string) => p === '/' && !h },
  { to: '/menu', label: 'Menu', match: (p: string) => p.startsWith('/menu') },
  { to: '/#about', label: 'About Us', match: (p: string, h: string) => p === '/' && h === '#about' },
  { to: '/#contact', label: 'Contact', match: (p: string, h: string) => p === '/' && h === '#contact' },
];

export function Header() {
  const { count } = useCart();
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname, hash]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <button
          type="button"
          className="icon-btn site-header__toggle"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>

        <Logo />

        <nav id="site-nav" className={`site-nav${open ? ' is-open' : ''}`} aria-label="Main">
          <ul>
            {NAV.map((n) => (
              <li key={n.label}>
                <NavLink
                  to={n.to}
                  className={() => `site-nav__link${n.match(pathname, hash) ? ' is-active' : ''}`}
                  aria-current={n.match(pathname, hash) ? 'page' : undefined}
                  end
                >
                  {n.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <Link to="/menu" className="btn btn--primary site-nav__cta">Order Now</Link>
        </nav>

        <Link to="/cart" className="icon-btn cart-link" aria-label={`Shopping cart, ${count} item${count === 1 ? '' : 's'}`}>
          <BagIcon />
          <span className={`cart-link__count${count ? '' : ' is-empty'}`} aria-hidden>{count}</span>
        </Link>
      </div>
    </header>
  );
}

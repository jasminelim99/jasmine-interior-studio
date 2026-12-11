import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useCart } from '../lib/cart';
import { CartIcon, CloseIcon, MenuIcon, SearchIcon, UserIcon } from './Icons';
import { Logo } from './Logo';
import { SearchPanel } from './SearchPanel';

const NAV = [
  { to: '/', label: 'Home', match: (p: string, h: string) => p === '/' && !h },
  { to: '/menu', label: 'Menu', match: (p: string) => p.startsWith('/menu') },
  { to: '/#about', label: 'About', match: (p: string, h: string) => p === '/' && h === '#about' },
  { to: '/#contact', label: 'Contact', match: (_p: string, h: string) => h === '#contact' },
];

export function Header() {
  const { count } = useCart();
  const { pathname, hash, search } = useLocation();
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const closeSearch = useCallback(() => setSearching(false), []);

  useEffect(() => {
    setOpen(false);
    setSearching(false);
  }, [pathname, hash, search]);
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
            {NAV.map((n) => {
              const active = n.match(pathname, hash);
              return (
                <li key={n.label}>
                  <NavLink
                    to={n.to}
                    className={() => `site-nav__link${active ? ' is-active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    end
                  >
                    {n.label}
                  </NavLink>
                </li>
              );
            })}
          </ul>
          <div className="site-nav__extra">
            <Link to="/track" className="btn btn--outline">Track your order</Link>
          </div>
        </nav>

        <div className="site-header__tools">
          <button
            type="button" className="icon-btn" aria-label="Search" aria-expanded={searching}
            onClick={() => setSearching((s) => !s)}
          >
            <SearchIcon />
          </button>
          <Link to="/track" className="icon-btn tool--account" aria-label="Track your order">
            <UserIcon />
          </Link>
          <Link to="/cart" className="icon-btn" aria-label={`Shopping cart, ${count} item${count === 1 ? '' : 's'}`}>
            <CartIcon />
            <span className="cart-link__count" aria-hidden>{count}</span>
          </Link>
        </div>
      </div>
      {searching && <SearchPanel onClose={closeSearch} />}
    </header>
  );
}

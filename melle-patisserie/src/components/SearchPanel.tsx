import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatRM, type Product } from '../../shared/types';
import { api } from '../lib/api';
import { CloseIcon, SearchIcon } from './Icons';

export function matchesQuery(p: Product, q: string) {
  const needle = q.trim().toLowerCase();
  return !needle || `${p.name} ${p.description}`.toLowerCase().includes(needle);
}

/** Drop-down product search under the header. */
export function SearchPanel({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [products, setProducts] = useState<Product[] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    inputRef.current?.focus();
    api.products().then(setProducts, () => setProducts([]));
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const results = useMemo(
    () => (q.trim() && products ? products.filter((p) => matchesQuery(p, q)).slice(0, 5) : []),
    [q, products],
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    navigate(`/menu?q=${encodeURIComponent(q.trim())}`);
    onClose();
  };

  return (
    <div className="search-panel" role="dialog" aria-label="Search the menu">
      <div className="container search-panel__inner">
        <form className="search-panel__form" role="search" onSubmit={submit}>
          <SearchIcon aria-hidden />
          <input
            ref={inputRef} type="search" value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Search desserts" aria-label="Search desserts"
          />
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close search"><CloseIcon /></button>
        </form>
        {results.length > 0 && (
          <ul className="search-results">
            {results.map((p) => (
              <li key={p.id}>
                <Link to={`/menu/${p.slug}`} onClick={onClose}>
                  <img src={p.image} alt="" />
                  <strong>{p.name}</strong>
                  <span>{formatRM(p.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {q.trim() && products && results.length === 0 && (
          <p className="search-panel__empty">No desserts found.</p>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PRODUCT_CATEGORIES, formatRM, type Product } from '../../shared/types';
import { ErrorState, Loading } from '../components/States';
import { api } from '../lib/api';
import { useCart } from '../lib/cart';
import { useAsync } from '../lib/useAsync';
import { useTitle } from '../lib/useTitle';

export function Products() {
  useTitle('Products');
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const valid = PRODUCT_CATEGORIES.some((c) => c.slug === category);
  const { data, error, loading, reload } = useAsync(() => api<Product[]>('/api/products'), []);
  const cart = useCart();
  const [toast, setToast] = useState<string | null>(null);
  const list = (data ?? []).filter((p) => !valid || p.category === category);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <div className="wrap">
      <header className="page-head">
        <p className="eyebrow">Products</p>
        <h1>Skincare to take home</h1>
        <p>Order online for pickup or delivery, or shop in store.</p>
      </header>

      <div className="filters" role="group" aria-label="Filter by category">
        <button className={`pill${!valid ? ' active' : ''}`} aria-pressed={!valid} onClick={() => setParams({}, { replace: true })}>All</button>
        {PRODUCT_CATEGORIES.map((c) => (
          <button key={c.slug} className={`pill${category === c.slug ? ' active' : ''}`} aria-pressed={category === c.slug}
            onClick={() => setParams({ category: c.slug }, { replace: true })}>
            {c.name}
          </button>
        ))}
      </div>

      {loading && !data ? <Loading /> : error ? <ErrorState message={error.message} onRetry={reload} /> : (
        <div className="p-grid">
          {list.map((p) => (
            <article key={p.id} className={`p-card${p.available ? '' : ' sold-out'}`}>
              <div className="img">
                <img src={p.image} alt={p.name} loading="lazy" />
                {!p.available && <span className="soldout-tag">Sold out</span>}
              </div>
              <h3>{p.name}</h3>
              <p className="size">{p.size}</p>
              <p className="desc">{p.description}</p>
              {p.benefits.length > 0 && <ul className="benefits">{p.benefits.map((b) => <li key={b}>{b}</li>)}</ul>}
              <div className="t-foot">
                <div>
                  <p className="t-meta">{formatRM(p.price)}</p>
                  <p className={`stock ${p.available ? 'in' : 'out'}`}>{p.available ? 'In stock' : 'Sold out'}</p>
                </div>
                <button className="btn btn-small" disabled={!p.available}
                  onClick={() => { cart.add(p); setToast(p.name); }}>
                  Add to Cart
                </button>
              </div>
            </article>
          ))}
          {list.length === 0 && <p className="muted">No products in this category yet.</p>}
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          <span>{toast} added to your cart</span>
          <Link to="/cart">View cart</Link>
        </div>
      )}
    </div>
  );
}

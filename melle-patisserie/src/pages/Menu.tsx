import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CATEGORIES } from '../../shared/types';
import { ProductCard } from '../components/ProductCard';
import { EmptyState, ErrorState, ProductGridSkeleton } from '../components/States';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';

export function Menu() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('category') ?? '';
  const active = CATEGORIES.find((c) => c.slug === requested);
  const products = useAsync(() => api.products(), []);
  const tabsRef = useRef<HTMLDivElement>(null);

  // Keep the active category chip visible on small screens.
  useEffect(() => {
    tabsRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [requested]);

  const select = (slug: string) => setParams(slug ? { category: slug } : {}, { replace: false });

  const visible = (products.data ?? []).filter((p) => !active || p.category === active.slug);
  const groups = active
    ? [{ cat: active, items: visible }]
    : CATEGORIES.map((cat) => ({ cat, items: visible.filter((p) => p.category === cat.slug) })).filter((g) => g.items.length);

  return (
    <div className="page">
      <header className="page-header">
        <div className="container">
          <p className="eyebrow">La Carte</p>
          <h1 className="page-header__title">Our Menu</h1>
          <p className="page-header__lead">
            {active ? active.blurb : 'Cakes, pastries and drinks — prepared fresh for pickup or delivery.'}
          </p>
        </div>
      </header>

      <div className="category-bar">
        <div className="container">
          <div className="category-tabs" ref={tabsRef} role="toolbar" aria-label="Filter by category">
            <button type="button" className="chip" aria-pressed={!active} onClick={() => select('')}>All</button>
            {CATEGORIES.map((c) => (
              <button
                key={c.slug}
                type="button"
                className="chip"
                aria-pressed={active?.slug === c.slug}
                onClick={() => select(c.slug)}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container section section--tight">
        {products.loading && !products.data ? (
          <ProductGridSkeleton count={6} />
        ) : products.error ? (
          <ErrorState message={products.error.message} onRetry={products.reload} />
        ) : groups.length === 0 ? (
          <EmptyState title="Nothing here yet">New desserts are on their way. Please check another category.</EmptyState>
        ) : (
          groups.map(({ cat, items }) => (
            <section key={cat.slug} className="menu-group" aria-labelledby={`cat-${cat.slug}`}>
              {!active && (
                <header className="menu-group__header">
                  <h2 id={`cat-${cat.slug}`} className="menu-group__title">{cat.name}</h2>
                  <p className="menu-group__blurb">{cat.blurb}</p>
                </header>
              )}
              {active && <h2 id={`cat-${cat.slug}`} className="visually-hidden">{cat.name}</h2>}
              <div className="product-grid">
                {items.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

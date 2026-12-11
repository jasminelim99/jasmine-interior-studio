import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CATEGORIES } from '../../shared/types';
import { CloseIcon } from '../components/Icons';
import { ProductCard } from '../components/ProductCard';
import { matchesQuery } from '../components/SearchPanel';
import { EmptyState, ErrorState, ProductGridSkeleton } from '../components/States';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';

export function Menu() {
  const [params, setParams] = useSearchParams();
  const active = CATEGORIES.find((c) => c.slug === params.get('category'));
  const query = (params.get('q') ?? '').trim();
  const products = useAsync(() => api.products(), []);
  const tabsRef = useRef<HTMLDivElement>(null);

  // Keep the active category chip visible on small screens.
  useEffect(() => {
    tabsRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [active]);

  const select = (slug: string) => setParams(slug ? { category: slug } : {});

  const visible = (products.data ?? []).filter(
    (p) => (!active || p.category === active.slug) && matchesQuery(p, query),
  );
  const groups = active || query
    ? [{ cat: active, items: visible }]
    : CATEGORIES.map((cat) => ({ cat, items: visible.filter((p) => p.category === cat.slug) })).filter((g) => g.items.length);

  return (
    <div className="page">
      <header className="page-header">
        <div className="container">
          <h1 className="page-header__title">{active ? active.name : 'Our Menu'}</h1>
          {query && (
            <p className="page-header__query">
              Results for “{query}”
              <Link to="/menu" className="icon-btn" aria-label="Clear search"><CloseIcon width={18} height={18} /></Link>
            </p>
          )}
        </div>
      </header>

      <div className="category-bar">
        <div className="container">
          <div className="category-tabs" ref={tabsRef} role="toolbar" aria-label="Filter by category">
            <button type="button" className="chip" aria-pressed={!active && !query} onClick={() => select('')}>All</button>
            {CATEGORIES.map((c) => (
              <button key={c.slug} type="button" className="chip" aria-pressed={active?.slug === c.slug} onClick={() => select(c.slug)}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container section section--tight">
        {products.loading && !products.data ? (
          <ProductGridSkeleton count={8} />
        ) : products.error ? (
          <ErrorState message={products.error.message} onRetry={products.reload} />
        ) : visible.length === 0 ? (
          <EmptyState title="No desserts found" action={<Link to="/menu" className="btn btn--primary">View full menu</Link>} />
        ) : (
          groups.map(({ cat, items }) => (
            <section key={cat?.slug ?? 'results'} className="menu-group" aria-label={cat?.name ?? 'Search results'}>
              {!active && !query && cat && <h2 className="menu-group__title">{cat.name}</h2>}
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

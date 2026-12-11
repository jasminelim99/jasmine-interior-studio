import { Link, useSearchParams } from 'react-router-dom';
import { TREATMENT_CATEGORIES, formatDuration, formatPrice, type Treatment } from '../../shared/types';
import { ErrorState, Loading } from '../components/States';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { useTitle } from '../lib/useTitle';

export function Treatments() {
  useTitle('Treatments');
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const valid = TREATMENT_CATEGORIES.some((c) => c.slug === category);
  const { data, error, loading, reload } = useAsync(() => api<Treatment[]>('/api/treatments'), []);
  const list = (data ?? []).filter((t) => !valid || t.category === category);
  const catName = (slug: string) => TREATMENT_CATEGORIES.find((c) => c.slug === slug)?.name ?? '';

  return (
    <div className="wrap">
      <header className="page-head">
        <p className="eyebrow">Treatments</p>
        <h1>Care, tailored to you</h1>
      </header>

      <div className="filters" role="group" aria-label="Filter by category">
        <button className={`pill${!valid ? ' active' : ''}`} aria-pressed={!valid} onClick={() => setParams({}, { replace: true })}>All</button>
        {TREATMENT_CATEGORIES.map((c) => (
          <button
            key={c.slug}
            className={`pill${category === c.slug ? ' active' : ''}`}
            aria-pressed={category === c.slug}
            onClick={() => setParams({ category: c.slug }, { replace: true })}
          >
            {c.name}
          </button>
        ))}
      </div>

      {loading && !data ? <Loading /> : error ? <ErrorState message={error.message} onRetry={reload} /> : (
        <div className="t-grid">
          {list.map((t) => (
            <article key={t.id} className="t-card" id={t.slug}>
              <div className="img"><img src={t.image} alt={t.name} loading="lazy" /></div>
              <p className="eyebrow cat">{catName(t.category)}</p>
              <h3>{t.name}</h3>
              {t.description && <p className="desc">{t.description}</p>}
              {t.suitableFor && <p className="suitable"><span>Suitable for</span> {t.suitableFor}</p>}
              {t.benefits.length > 0 && (
                <ul className="benefits">{t.benefits.map((b) => <li key={b}>{b}</li>)}</ul>
              )}
              <div className="t-foot">
                <p className="t-meta">{formatPrice(t.price, t.priceType)}{t.showDuration && <span> · {formatDuration(t.duration)}</span>}</p>
                <Link to={`/book?treatment=${t.slug}`} className="btn btn-small">Book Now</Link>
              </div>
            </article>
          ))}
          {list.length === 0 && <p className="muted">No treatments in this category yet.</p>}
        </div>
      )}
    </div>
  );
}

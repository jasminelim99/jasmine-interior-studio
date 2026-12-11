import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TREATMENT_CATEGORIES, formatDuration, formatPrice, type Treatment } from '../../shared/types';
import { api } from '../lib/api';
import { useSite } from '../lib/site';
import { useAsync } from '../lib/useAsync';
import { useTitle } from '../lib/useTitle';

export function Home() {
  useTitle();
  const site = useSite();
  const [heroFailed, setHeroFailed] = useState(false);
  const { data: treatments } = useAsync(() => api<Treatment[]>('/api/treatments'), []);
  const featured = (treatments ?? []).filter((t) => t.featured).slice(0, 3);

  return (
    <>
      <section className="hero">
        {site && !heroFailed && (
          <img className="hero-img" src={site.heroImage} alt="Woman with radiant, glowing skin" fetchPriority="high" onError={() => setHeroFailed(true)} />
        )}
        <div className="hero-shade" aria-hidden="true" />
        <div className="wrap">
          <div className="hero-copy">
            <p className="eyebrow">Jasmine Beauty Center</p>
            <h1>Radiant skin, <em>beautifully</em> cared for.</h1>
            <p className="hero-sub">Facial, acne and skin rejuvenation treatments in a calm, private space.</p>
            <div className="hero-ctas">
              <Link to="/book" className="btn">Book Appointment</Link>
              <Link to="/treatments" className="btn btn-outline">Explore Treatments</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <p className="eyebrow">Our treatments</p>
            <h2>Find your ritual</h2>
          </div>
          <div className="cat-grid">
            {TREATMENT_CATEGORIES.map((c) => (
              <Link key={c.slug} to={`/treatments?category=${c.slug}`} className="cat-card">
                <div className="img"><img src={c.image} alt="" loading="lazy" /></div>
                <h3>{c.name}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="section feature-section">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">Signature</p>
              <h2>Most loved treatments</h2>
            </div>
            <div className="feature-grid">
              {featured.map((t) => (
                <Link key={t.id} to={`/book?treatment=${t.slug}`} className="feature-card">
                  <div className="img"><img src={t.image} alt={t.name} loading="lazy" /></div>
                  <div className="body">
                    <div>
                      <h3>{t.name}</h3>
                      <p className="meta">{t.showDuration && `${formatDuration(t.duration)} · `}{formatPrice(t.price, t.priceType)}</p>
                    </div>
                    <span className="book">Book</span>
                  </div>
                </Link>
              ))}
            </div>
            <div className="center-cta">
              <Link to="/treatments" className="btn btn-outline">View all treatments</Link>
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap story">
          <div className="img"><img src="/images/about-spa.jpg" alt="The calm treatment space at Jasmine Beauty Center" loading="lazy" /></div>
          <div>
            <p className="eyebrow">About Jasmine</p>
            <h2>A quiet place for your skin</h2>
            <p>Every treatment is tailored to you by experienced therapists, using gentle, effective care.</p>
            <Link to="/about" className="link">Our story</Link>
          </div>
        </div>
      </section>
    </>
  );
}

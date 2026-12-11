import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { ErrorState, ProductGridSkeleton } from '../components/States';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';

const SHORTCUTS = [
  { label: 'Cakes', slug: 'signature-cakes', image: '/images/raspberry-pistachio-cake.jpg' },
  { label: 'Pastries', slug: 'pastries', image: '/images/butter-croissant.jpg' },
  { label: 'Waffles', slug: 'waffles', image: '/images/belgian-waffle.jpg' },
  { label: 'Ice Cream', slug: 'ice-cream', image: '/images/chocolate-gelato-cone.jpg' },
  { label: 'Beverages', slug: 'beverages', image: '/images/cafe-latte.jpg' },
];

export function Home() {
  const products = useAsync(() => api.products(), []);
  const featured = products.data?.filter((p) => p.featured).slice(0, 6) ?? [];

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__copy">
            <p className="eyebrow">French-Inspired Desserts</p>
            <h1 className="hero__title">Artisan Cakes &amp; Desserts</h1>
            <p className="hero__lead">Exquisite pastries, crafted with French elegance.</p>
            <div className="hero__actions">
              <Link to="/menu" className="btn btn--primary btn--lg">Order Now</Link>
              <Link to="/#about" className="btn btn--text">Our story</Link>
            </div>
            <ul className="hero__notes">
              <li>Baked fresh daily</li>
              <li>Pickup or delivery</li>
            </ul>
          </div>
          <figure className="hero__media">
            <img
              src="/images/hero-fraisier.jpg"
              alt="A strawberry fraisier cake with fresh strawberries and crème mousseline"
              fetchPriority="high"
            />
          </figure>
        </div>
      </section>

      <section className="section" aria-labelledby="categories-title">
        <div className="container">
          <header className="section__header section__header--center">
            <p className="eyebrow">Browse</p>
            <h2 id="categories-title" className="section__title">Menu Categories</h2>
          </header>
          <ul className="category-shortcuts">
            {SHORTCUTS.map((c) => (
              <li key={c.slug}>
                <Link to={`/menu?category=${c.slug}`} className="category-shortcut">
                  <span className="category-shortcut__img">
                    <img src={c.image} alt="" loading="lazy" />
                  </span>
                  <span className="category-shortcut__label">{c.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--cream" aria-labelledby="signature-title">
        <div className="container">
          <header className="section__header section__header--split">
            <div>
              <p className="eyebrow">Most loved</p>
              <h2 id="signature-title" className="section__title">Our Signature</h2>
            </div>
            <Link to="/menu" className="btn btn--outline">View full menu</Link>
          </header>
          {products.loading && !products.data ? (
            <ProductGridSkeleton count={6} />
          ) : products.error ? (
            <ErrorState message={products.error.message} onRetry={products.reload} />
          ) : (
            <div className="product-grid">
              {featured.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </section>

      <section id="about" className="section about" aria-labelledby="about-title">
        <div className="container about__inner">
          <figure className="about__media">
            <img src="/images/hero-cake.jpg" alt="A berry Chantilly cake decorated with fresh strawberries and blueberries" loading="lazy" />
          </figure>
          <div className="about__copy">
            <p className="eyebrow">About MELLE</p>
            <h2 id="about-title" className="section__title">A little sweetness, every day</h2>
            <p className="about__text">
              At MELLE, every dessert is crafted to bring a little sweetness to your day. Inspired by French
              patisserie, we celebrate beautiful flavours and timeless indulgence.
            </p>
            <dl className="about__facts">
              <div><dt>Made</dt><dd>Fresh every morning</dd></div>
              <div><dt>Inspired by</dt><dd>Parisian pâtisserie</dd></div>
              <div><dt>Served</dt><dd>In-café, pickup &amp; delivery</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section id="contact" className="section section--cream contact" aria-labelledby="contact-title">
        <div className="container">
          <header className="section__header section__header--center">
            <p className="eyebrow">Visit us</p>
            <h2 id="contact-title" className="section__title">Contact &amp; Opening Hours</h2>
          </header>
          {/* Placeholder details — replace with the café's real information before launch. */}
          <div className="contact__grid">
            <div className="contact__card">
              <h3>Location</h3>
              <p>[Street address]<br />[City, Postcode]<br />Malaysia</p>
              <p className="muted">Location placeholder</p>
            </div>
            <div className="contact__card">
              <h3>Opening Hours</h3>
              <p>Tue – Fri · 11:00 – 21:00<br />Sat – Sun · 10:00 – 22:00<br />Monday · Closed</p>
            </div>
            <div className="contact__card">
              <h3>Get in Touch</h3>
              <p>Phone: +60 0-0000 0000<br />Email: hello@example.com</p>
              <p className="muted">Placeholder contact details</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

import { Link } from 'react-router-dom';
import { Carousel } from '../components/Carousel';
import { ArrowRightIcon } from '../components/Icons';
import { ProductCard } from '../components/ProductCard';
import { ErrorState, ProductGridSkeleton } from '../components/States';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';

const CATEGORIES = [
  { label: 'Cakes', slug: 'signature-cakes', image: '/images/cutouts/cakes.webp' },
  { label: 'Pastries', slug: 'pastries', image: '/images/cutouts/pastries.webp' },
  { label: 'Waffles', slug: 'waffles', image: '/images/cutouts/waffles.webp' },
  { label: 'Ice Cream', slug: 'ice-cream', image: '/images/cutouts/ice-cream.webp' },
  { label: 'Beverages', slug: 'beverages', image: '/images/cutouts/beverages.webp' },
];

export function Home() {
  const products = useAsync(() => api.products(), []);
  const featured = products.data?.filter((p) => p.featured) ?? [];

  return (
    <>
      <section className="hero">
        <figure className="hero__media">
          <img src="/images/hero-fraisier.jpg" alt="Strawberry fraisier cake" fetchPriority="high" />
        </figure>
        <div className="container hero__inner">
          <div className="hero__copy">
            <p className="eyebrow">French-Inspired Desserts</p>
            <h1 className="hero__title">Artisan Cakes &amp; Desserts</h1>
            <p className="hero__lead">Made fresh. Loved every day.</p>
            <div className="hero__actions">
              <Link to="/menu" className="btn btn--primary btn--lg">Order Now <ArrowRightIcon /></Link>
            </div>
          </div>
        </div>
      </section>

      <nav className="category-strip" aria-label="Menu categories">
        <div className="container">
          <ul className="category-shortcuts">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link to={`/menu?category=${c.slug}`} className="category-shortcut">
                  <span className="category-shortcut__img"><img src={c.image} alt="" loading="lazy" /></span>
                  <span className="category-shortcut__label">{c.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <section className="section" aria-labelledby="signature-title">
        <div className="container">
          <header className="section__header">
            <h2 id="signature-title" className="section__title section__title--ruled">Our Signature</h2>
          </header>
          {products.loading && !products.data ? (
            <ProductGridSkeleton count={4} />
          ) : products.error ? (
            <ErrorState message={products.error.message} onRetry={products.reload} />
          ) : (
            <Carousel label="Our Signature desserts">
              {featured.map((p) => <ProductCard key={p.id} product={p} />)}
            </Carousel>
          )}
        </div>
      </section>

      <section id="about" className="about" aria-labelledby="about-title">
        <figure className="about__media">
          <img src="/images/vanilla-macarons.jpg" alt="" loading="lazy" />
        </figure>
        <div className="container about__inner">
          <h2 id="about-title" className="about__title"><em>About</em> <strong>MELLE</strong></h2>
          <div className="about__copy">
            <p className="about__text">
              At MELLE, every dessert is crafted to bring a little sweetness to your day. Inspired by French
              patisserie, we celebrate beautiful flavours and timeless indulgence.
            </p>
            <Link to="/menu" className="link-arrow">Explore the Menu <ArrowRightIcon /></Link>
          </div>
        </div>
      </section>
    </>
  );
}

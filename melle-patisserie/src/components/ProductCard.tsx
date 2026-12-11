import { Link } from 'react-router-dom';
import { defaultOptions, formatRM, type Product } from '../../shared/types';
import { useCart } from '../lib/cart';

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const hasOptions = product.options.length > 0;
  const href = `/menu/${product.slug}`;

  return (
    <article className={`product-card${product.available ? '' : ' is-sold-out'}`}>
      <Link to={href} className="product-card__media" tabIndex={-1} aria-hidden>
        <img src={product.image} alt="" loading="lazy" />
        {!product.available && <span className="badge badge--sold-out">Sold out</span>}
      </Link>
      <div className="product-card__body">
        <h3 className="product-card__name">
          <Link to={href}>{product.name}</Link>
        </h3>
        <p className="product-card__desc">{product.description}</p>
        <div className="product-card__footer">
          <p className="product-card__price">
            {hasOptions && <span className="product-card__from">from </span>}
            {formatRM(product.price)}
          </p>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            disabled={!product.available}
            onClick={() => add(product, defaultOptions(product))}
            aria-label={product.available ? `Add ${product.name} to cart` : `${product.name} is sold out`}
          >
            {product.available ? 'Add to Cart' : 'Sold Out'}
          </button>
        </div>
      </div>
    </article>
  );
}

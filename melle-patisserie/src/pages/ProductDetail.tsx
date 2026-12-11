import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CATEGORIES, defaultOptions, formatRM, unitPriceFor, type SelectedOptions,
} from '../../shared/types';
import { ArrowLeftIcon } from '../components/Icons';
import { QuantityStepper } from '../components/QuantityStepper';
import { EmptyState, ErrorState, Spinner } from '../components/States';
import { ApiError, api } from '../lib/api';
import { useCart } from '../lib/cart';
import { useAsync } from '../lib/useAsync';

export function ProductDetail() {
  const { slug = '' } = useParams();
  const { data: product, error, loading, reload } = useAsync(() => api.product(slug), [slug]);
  const { add } = useCart();
  const [options, setOptions] = useState<SelectedOptions>({});
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product) {
      setOptions(defaultOptions(product));
      setQty(1);
      document.title = `${product.name} — MELLE PÂTISSERIE`;
    }
  }, [product]);

  if (loading && !product) return <div className="container page"><Spinner label="Loading dessert" /></div>;
  if (error) {
    return (
      <div className="container page section">
        {error instanceof ApiError && error.status === 404 ? (
          <EmptyState
            title="Dessert not found"
            action={<Link to="/menu" className="btn btn--primary">Back to menu</Link>}
          >
            This item may have been removed from our menu.
          </EmptyState>
        ) : (
          <ErrorState message={error.message} onRetry={reload} />
        )}
      </div>
    );
  }
  if (!product) return null;

  const category = CATEGORIES.find((c) => c.slug === product.category);
  const unit = unitPriceFor(product, options);

  return (
    <div className="page container section section--tight">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to={category ? `/menu?category=${category.slug}` : '/menu'} className="breadcrumb__back">
          <ArrowLeftIcon /> {category?.name ?? 'Menu'}
        </Link>
      </nav>

      <div className="product-detail">
        <figure className="product-detail__media">
          <img src={product.image} alt={product.name} />
          {!product.available && <span className="badge badge--sold-out">Sold out</span>}
        </figure>

        <div className="product-detail__info">
          {category && <p className="eyebrow">{category.name}</p>}
          <h1 className="product-detail__name">{product.name}</h1>
          <p className="product-detail__price">{formatRM(unit)}</p>
          <p className="product-detail__desc">{product.description}</p>

          <form
            className="product-detail__form"
            onSubmit={(e) => {
              e.preventDefault();
              if (product.available) add(product, options, qty);
            }}
          >
            {product.options.map((group) => (
              <fieldset key={group.name} className="option-group" disabled={!product.available}>
                <legend className="field__label">{group.name}</legend>
                <div className="option-group__choices">
                  {group.choices.map((c) => (
                    <label key={c.label} className="option-pill">
                      <input
                        type="radio"
                        name={group.name}
                        value={c.label}
                        checked={options[group.name] === c.label}
                        onChange={() => setOptions((o) => ({ ...o, [group.name]: c.label }))}
                      />
                      <span>
                        {c.label}
                        {c.priceDelta > 0 && <small> +{formatRM(c.priceDelta)}</small>}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}

            <div className="product-detail__buy">
              <div>
                <span className="field__label" id="qty-label">Quantity</span>
                <QuantityStepper value={qty} onChange={setQty} label={product.name} />
              </div>
              <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={!product.available}>
                {product.available ? `Add to Cart · ${formatRM(unit * qty)}` : 'Sold Out'}
              </button>
            </div>
            {!product.available && (
              <p className="notice">This dessert is sold out today. Please check back tomorrow or explore our other treats.</p>
            )}
          </form>

          <Link to="/menu" className="btn btn--text">Continue browsing</Link>
        </div>
      </div>
    </div>
  );
}

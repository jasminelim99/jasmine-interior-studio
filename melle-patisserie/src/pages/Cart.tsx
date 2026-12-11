import { Link, useNavigate } from 'react-router-dom';
import { DELIVERY_FEE, formatRM } from '../../shared/types';
import { CloseIcon } from '../components/Icons';
import { OptionsText } from '../components/OptionsText';
import { QuantityStepper } from '../components/QuantityStepper';
import { EmptyState } from '../components/States';
import { useLiveCart } from '../lib/cart';

export function Cart() {
  const cart = useLiveCart();
  const navigate = useNavigate();

  if (cart.lines.length === 0) {
    return (
      <div className="page container section">
        <EmptyState
          title="Your cart is empty"
          action={<Link to="/menu" className="btn btn--primary">Browse the menu</Link>}
        >
          Treat yourself — our cakes and pastries are baked fresh every day.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="page container section section--tight">
      <h1 className="page-title">Your Cart</h1>

      <div className="cart-layout">
        <section aria-label="Cart items">
          {cart.hasIssues && (
            <p className="notice notice--warn" role="alert">
              Some items are no longer available. Please remove them to continue to checkout.
            </p>
          )}
          <ul className="cart-lines">
            {cart.lines.map((l) => {
              const status = cart.statusOf(l);
              return (
                <li key={l.key} className={`cart-line${status !== 'ok' ? ' is-unavailable' : ''}`}>
                  <Link to={`/menu/${l.slug}`} className="cart-line__img" tabIndex={-1} aria-hidden>
                    <img src={l.image} alt="" />
                  </Link>
                  <div className="cart-line__info">
                    <h2 className="cart-line__name"><Link to={`/menu/${l.slug}`}>{l.name}</Link></h2>
                    <OptionsText options={l.options} />
                    <p className="cart-line__unit">{formatRM(l.unitPrice)} each</p>
                    {status !== 'ok' && (
                      <p className="cart-line__status">{status === 'sold-out' ? 'Sold out today' : 'No longer on the menu'}</p>
                    )}
                  </div>
                  <div className="cart-line__qty">
                    {status === 'ok' && (
                      <QuantityStepper
                        size="sm"
                        value={l.quantity}
                        min={1}
                        label={l.name}
                        onChange={(n) => cart.setQuantity(l.key, n)}
                      />
                    )}
                  </div>
                  <p className="cart-line__total">{formatRM(l.unitPrice * l.quantity)}</p>
                  <button
                    type="button"
                    className="icon-btn cart-line__remove"
                    onClick={() => cart.remove(l.key)}
                    aria-label={`Remove ${l.name} from cart`}
                  >
                    <CloseIcon width={18} height={18} />
                  </button>
                </li>
              );
            })}
          </ul>
          <Link to="/menu" className="btn btn--text">← Continue shopping</Link>
        </section>

        <aside className="summary-card" aria-label="Order summary">
          <h2 className="summary-card__title">Summary</h2>
          <dl className="totals">
            <div><dt>Subtotal</dt><dd data-testid="cart-subtotal">{formatRM(cart.payableSubtotal)}</dd></div>
            <div className="totals__note"><dt>Delivery</dt><dd>{formatRM(DELIVERY_FEE)} if selected</dd></div>
            <div className="totals__grand"><dt>Total</dt><dd data-testid="cart-total">{formatRM(cart.payableSubtotal)}</dd></div>
          </dl>
          <button
            type="button"
            className="btn btn--primary btn--lg btn--block"
            disabled={cart.hasIssues || cart.checking}
            onClick={() => navigate('/checkout')}
          >
            Proceed to Checkout
          </button>
          {cart.checkError && <p className="field__error">Could not check latest prices. You can still continue.</p>}
        </aside>
      </div>
    </div>
  );
}

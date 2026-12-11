import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatRM, type Product } from '../../shared/types';
import { api } from '../lib/api';
import { useCart } from '../lib/cart';
import { useAsync } from '../lib/useAsync';
import { useTitle } from '../lib/useTitle';

export function Cart() {
  useTitle('Cart');
  const cart = useCart();
  const { data: products } = useAsync(() => api<Product[]>('/api/products'), []);
  const { sync } = cart;
  useEffect(() => { if (products) sync(products); }, [products, sync]);

  const problem = (id: number) => {
    if (!products) return null;
    const p = products.find((x) => x.id === id);
    if (!p) return 'No longer available';
    if (!p.available) return 'Sold out';
    return null;
  };
  const blocked = cart.lines.some((l) => problem(l.productId));

  if (cart.lines.length === 0) {
    return (
      <div className="wrap">
        <header className="page-head"><h1>Your cart</h1></header>
        <div className="empty">
          <p>Your cart is empty.</p>
          <Link to="/products" className="btn btn-outline">Shop products</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap">
      <header className="page-head"><h1>Your cart</h1></header>
      <div className="cart-layout">
        <div>
          {cart.lines.map((l) => {
            const issue = problem(l.productId);
            return (
              <div className="cart-line" key={l.productId}>
                <img src={l.image} alt="" />
                <div>
                  <h3>{l.name}</h3>
                  <p className="muted" style={{ fontSize: 14 }}>{l.size} · {formatRM(l.price)}</p>
                  {issue && <p className="field-error">{issue}. Please remove it to continue.</p>}
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <div className="qty">
                      <button aria-label={`Decrease ${l.name}`} onClick={() => cart.setQuantity(l.productId, l.quantity - 1)} disabled={l.quantity <= 1}>−</button>
                      <span aria-live="polite">{l.quantity}</span>
                      <button aria-label={`Increase ${l.name}`} onClick={() => cart.setQuantity(l.productId, l.quantity + 1)}>+</button>
                    </div>
                    <button className="remove" onClick={() => cart.remove(l.productId)}>Remove</button>
                  </div>
                </div>
                <strong>{formatRM(l.price * l.quantity)}</strong>
              </div>
            );
          })}
        </div>
        <aside className="panel rows">
          <div className="row"><span>Subtotal</span><span>{formatRM(cart.subtotal)}</span></div>
          <div className="row"><span>Delivery</span><span>Calculated at checkout</span></div>
          <div className="row total"><span>Total</span><span>{formatRM(cart.subtotal)}</span></div>
          <Link to={blocked ? '#' : '/checkout'} className="btn btn-block" style={{ marginTop: 24 }}
            aria-disabled={blocked} onClick={(e) => blocked && e.preventDefault()}>
            Checkout
          </Link>
          <Link to="/products" className="link" style={{ display: 'inline-block', marginTop: 22 }}>Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}

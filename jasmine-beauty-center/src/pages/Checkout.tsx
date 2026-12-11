import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { DELIVERY_FEE, formatRM, isValidPhone, type Fulfilment, type PublicOrder } from '../../shared/types';
import { ApiError, api, newClientRef } from '../lib/api';
import { useCart } from '../lib/cart';
import { useSite } from '../lib/site';
import { useTitle } from '../lib/useTitle';

export function Checkout() {
  useTitle('Checkout');
  const cart = useCart();
  const site = useSite();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [fulfilment, setFulfilment] = useState<Fulfilment>('pickup');
  const [address, setAddress] = useState('');
  const [remarks, setRemarks] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const clientRef = useRef(newClientRef());
  const placed = useRef(false);

  if (cart.lines.length === 0 && !placed.current) return <Navigate to="/cart" replace />;
  const deliveryFee = fulfilment === 'delivery' ? DELIVERY_FEE : 0;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const errs: Record<string, string> = {};
    if (name.trim().length < 2) errs.customerName = 'Please enter your name.';
    if (!phone.trim()) errs.phone = 'Please enter your phone number.';
    else if (!isValidPhone(phone)) errs.phone = 'Please enter a valid phone number, e.g. 012-345 6789.';
    if (fulfilment === 'delivery' && address.trim().length < 10) errs.address = 'Please enter your full delivery address.';
    setFields(errs);
    setFormError(null);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      const order = await api<PublicOrder>('/api/orders', {
        method: 'POST',
        body: {
          clientRef: clientRef.current, customerName: name, phone, fulfilment, address, remarks,
          items: cart.lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        },
      });
      placed.current = true;
      cart.clear();
      navigate(`/order/${order.ref}`, { replace: true });
    } catch (err) {
      const e2 = err as ApiError;
      setFormError(e2.message);
      setFields(e2.fields ?? {});
      setSubmitting(false);
    }
  }

  const err = (k: string) => fields[k] && <span className="field-error">{fields[k]}</span>;

  return (
    <div className="wrap">
      <header className="page-head"><h1>Checkout</h1></header>
      <form className="cart-layout" onSubmit={submit} noValidate>
        <div>
          {formError && <p className="form-error" role="alert">{formError} {formError.includes('sold out') && <Link to="/cart" style={{ textDecoration: 'underline' }}>Go to cart</Link>}</p>}
          <div className="two-col">
            <div className={`field${fields.customerName ? ' has-error' : ''}`}>
              <label htmlFor="name">Name</label>
              <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
              {err('customerName')}
            </div>
            <div className={`field${fields.phone ? ' has-error' : ''}`}>
              <label htmlFor="phone">Phone number</label>
              <input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="012-345 6789" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />
              {err('phone')}
            </div>
          </div>
          <div className="field">
            <span className="label">Fulfilment</span>
            <div className="choice-row" role="radiogroup" aria-label="Fulfilment">
              <button type="button" role="radio" aria-checked={fulfilment === 'pickup'} className={`choice${fulfilment === 'pickup' ? ' active' : ''}`} onClick={() => setFulfilment('pickup')}>
                <strong>Store pickup</strong><span>Free · Pay at store</span>
              </button>
              <button type="button" role="radio" aria-checked={fulfilment === 'delivery'} className={`choice${fulfilment === 'delivery' ? ' active' : ''}`} onClick={() => setFulfilment('delivery')}>
                <strong>Delivery</strong><span>{formatRM(DELIVERY_FEE)} · Pay on delivery</span>
              </button>
            </div>
          </div>
          {fulfilment === 'delivery' ? (
            <div className={`field${fields.address ? ' has-error' : ''}`}>
              <label htmlFor="address">Delivery address</label>
              <textarea id="address" autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} maxLength={300} />
              {err('address')}
            </div>
          ) : (
            <p className="notice" style={{ marginBottom: 22 }}>Pick up at {site?.business.address ?? 'our center'}. We will message you when your order is ready.</p>
          )}
          <div className="field">
            <label htmlFor="remarks">Remarks (optional)</label>
            <textarea id="remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={500} />
          </div>
        </div>

        <aside className="panel rows">
          {cart.lines.map((l) => (
            <div className="row" key={l.productId}><span>{l.name} × {l.quantity}</span><span>{formatRM(l.price * l.quantity)}</span></div>
          ))}
          <div className="row"><span>Subtotal</span><span>{formatRM(cart.subtotal)}</span></div>
          <div className="row"><span>Delivery</span><span>{deliveryFee ? formatRM(deliveryFee) : 'Free'}</span></div>
          <div className="row total"><span>Total</span><span>{formatRM(cart.subtotal + deliveryFee)}</span></div>
          <p className="muted" style={{ fontSize: 13, margin: '14px 0 22px' }}>No payment is taken online. {fulfilment === 'pickup' ? 'Pay at the store when you collect.' : 'Pay when your order arrives.'}</p>
          <button className="btn btn-block" type="submit" disabled={submitting}>{submitting ? 'Placing order…' : 'Place Order'}</button>
        </aside>
      </form>
    </div>
  );
}

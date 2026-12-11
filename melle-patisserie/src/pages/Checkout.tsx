import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { DELIVERY_FEE, formatRM, isValidPhone, type OrderType } from '../../shared/types';
import { OptionsText } from '../components/OptionsText';
import { Spinner } from '../components/States';
import { ApiError, api } from '../lib/api';
import { useLiveCart } from '../lib/cart';

interface FormState {
  customerName: string;
  phone: string;
  orderType: OrderType;
  address: string;
  instructions: string;
}

type Errors = Partial<Record<keyof FormState, string>>;

function validate(f: FormState): Errors {
  const e: Errors = {};
  if (f.customerName.trim().length < 2) e.customerName = 'Please enter your name.';
  if (!f.phone.trim()) e.phone = 'Please enter your phone number.';
  else if (!isValidPhone(f.phone)) e.phone = 'Please enter a valid phone number, e.g. 012-345 6789.';
  if (f.orderType === 'delivery' && f.address.trim().length < 10) e.address = 'Please enter your full delivery address.';
  if (f.instructions.length > 500) e.instructions = 'Please keep instructions under 500 characters.';
  return e;
}

export function Checkout() {
  const cart = useLiveCart();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>({
    customerName: '', phone: '', orderType: 'pickup', address: '', instructions: '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [placed, setPlaced] = useState(false);

  if (cart.lines.length === 0 && !placed) return <Navigate to="/cart" replace />;
  if (cart.checking) return <div className="container page"><Spinner label="Preparing checkout" /></div>;

  const deliveryFee = form.orderType === 'delivery' ? DELIVERY_FEE : 0;
  const total = cart.payableSubtotal + deliveryFee;

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    const next = { ...form, [k]: v };
    setForm(next);
    if (touched) setErrors(validate(next));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setSubmitError('');
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const order = await api.placeOrder({
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        orderType: form.orderType,
        address: form.orderType === 'delivery' ? form.address.trim() : undefined,
        instructions: form.instructions.trim() || undefined,
        items: cart.lines.map((l) => ({ productId: l.productId, quantity: l.quantity, options: l.options })),
      });
      setPlaced(true);
      cart.clear();
      navigate(`/order/${order.orderNumber}`, { replace: true, state: { order } });
    } catch (err) {
      if (err instanceof ApiError && err.fields) setErrors(err.fields as Errors);
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  };

  const fieldProps = (k: keyof FormState) => ({
    id: `f-${k}`,
    'aria-invalid': !!errors[k] || undefined,
    'aria-describedby': errors[k] ? `e-${k}` : undefined,
  });
  const err = (k: keyof FormState) =>
    errors[k] ? <p className="field__error" id={`e-${k}`}>{errors[k]}</p> : null;

  return (
    <div className="page container section section--tight">
      <Link to="/cart" className="btn btn--text">← Back to cart</Link>
      <h1 className="page-title">Checkout</h1>

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={onSubmit} noValidate>
          <fieldset className="form-section">
            <legend className="form-section__title">Your details</legend>
            <div className="field">
              <label className="field__label" htmlFor="f-customerName">Full name <span aria-hidden>*</span></label>
              <input
                {...fieldProps('customerName')} className="input" autoComplete="name" required
                value={form.customerName} onChange={(e) => update('customerName', e.target.value)}
              />
              {err('customerName')}
            </div>
            <div className="field">
              <label className="field__label" htmlFor="f-phone">Phone number <span aria-hidden>*</span></label>
              <input
                {...fieldProps('phone')} className="input" type="tel" inputMode="tel" autoComplete="tel"
                placeholder="012-345 6789" required
                value={form.phone} onChange={(e) => update('phone', e.target.value)}
              />
              {err('phone')}
            </div>
          </fieldset>

          <fieldset className="form-section">
            <legend className="form-section__title">Order type</legend>
            <div className="segmented" role="radiogroup" aria-label="Order type">
              {(['pickup', 'delivery'] as const).map((t) => (
                <label key={t} className="segmented__option">
                  <input
                    type="radio" name="orderType" value={t}
                    checked={form.orderType === t} onChange={() => update('orderType', t)}
                  />
                  <span>
                    <strong>{t === 'pickup' ? 'Pickup' : 'Delivery'}</strong>
                    <small>{t === 'pickup' ? 'Collect at the café · Free' : `To your door · ${formatRM(DELIVERY_FEE)}`}</small>
                  </span>
                </label>
              ))}
            </div>
            {form.orderType === 'delivery' && (
              <div className="field">
                <label className="field__label" htmlFor="f-address">Delivery address <span aria-hidden>*</span></label>
                <textarea
                  {...fieldProps('address')} className="input" rows={3} autoComplete="street-address" required
                  placeholder="Unit, street, area, postcode, city"
                  value={form.address} onChange={(e) => update('address', e.target.value)}
                />
                {err('address')}
              </div>
            )}
          </fieldset>

          <fieldset className="form-section">
            <legend className="form-section__title">Special instructions <span className="muted">(optional)</span></legend>
            <div className="field">
              <label className="visually-hidden" htmlFor="f-instructions">Special instructions</label>
              <textarea
                {...fieldProps('instructions')} className="input" rows={3} maxLength={500}
                placeholder="E.g. birthday message on the cake, allergies, preferred pickup time"
                value={form.instructions} onChange={(e) => update('instructions', e.target.value)}
              />
              <p className="field__hint">{form.instructions.length}/500</p>
              {err('instructions')}
            </div>
          </fieldset>

          {submitError && <p className="notice notice--error" role="alert">{submitError}</p>}

          <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting || cart.hasIssues}>
            {submitting ? 'Placing your order…' : `Place Order · ${formatRM(total)}`}
          </button>
          <p className="field__hint center">Payment is collected on pickup or delivery. No card details needed.</p>
        </form>

        <aside className="summary-card" aria-label="Order summary">
          <h2 className="summary-card__title">Order summary</h2>
          {cart.hasIssues && (
            <p className="notice notice--warn">Some items are sold out. <Link to="/cart">Review your cart</Link>.</p>
          )}
          <ul className="summary-lines">
            {cart.lines.map((l) => (
              <li key={l.key} className={cart.statusOf(l) !== 'ok' ? 'is-unavailable' : ''}>
                <img src={l.image} alt="" />
                <div>
                  <p className="summary-lines__name">{l.quantity} × {l.name}</p>
                  <OptionsText options={l.options} />
                </div>
                <p className="summary-lines__price">{formatRM(l.unitPrice * l.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="totals">
            <div><dt>Subtotal</dt><dd>{formatRM(cart.payableSubtotal)}</dd></div>
            <div><dt>Delivery</dt><dd>{deliveryFee ? formatRM(deliveryFee) : 'Free'}</dd></div>
            <div className="totals__grand"><dt>Total</dt><dd data-testid="checkout-total">{formatRM(total)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

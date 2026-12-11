import { Link, useLocation, useParams } from 'react-router-dom';
import { formatRM, type Order } from '../../shared/types';
import { CheckIcon } from '../components/Icons';
import { OptionsText } from '../components/OptionsText';
import { EmptyState, ErrorState, Spinner } from '../components/States';
import { ApiError, api } from '../lib/api';
import { useAsync } from '../lib/useAsync';

const STATUS_COPY: Record<Order['status'], string> = {
  pending: 'Received — we will start preparing it shortly.',
  preparing: 'Our pâtissiers are preparing your order.',
  ready: 'Ready for you!',
  completed: 'Completed. Thank you!',
};

export function OrderConfirmation() {
  const { orderNumber = '' } = useParams();
  const initial = (useLocation().state as { order?: Order } | null)?.order;
  const { data, error, loading, reload } = useAsync(
    () => (initial && initial.orderNumber === orderNumber ? Promise.resolve(initial) : api.order(orderNumber)),
    [orderNumber],
  );

  if (loading && !data) return <div className="container page"><Spinner label="Loading your order" /></div>;
  if (error) {
    return (
      <div className="container page section">
        {error instanceof ApiError && error.status === 404 ? (
          <EmptyState title="Order not found" action={<Link to="/menu" className="btn btn--primary">Back to menu</Link>}>
            Please check your order number.
          </EmptyState>
        ) : (
          <ErrorState message={error.message} onRetry={reload} />
        )}
      </div>
    );
  }
  if (!data) return null;
  const o = data;
  const placedAt = new Date(o.createdAt).toLocaleString('en-MY', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div className="page container section section--tight">
      <div className="confirmation">
        <span className="confirmation__icon" aria-hidden><CheckIcon width={30} height={30} /></span>
        <p className="eyebrow">Merci, {o.customerName.split(' ')[0]}</p>
        <h1 className="confirmation__title">Your order is confirmed</h1>
        <p className="confirmation__number">
          Order number <strong data-testid="order-number">{o.orderNumber}</strong>
        </p>
        <p className="muted">Placed {placedAt} · Status: {STATUS_COPY[o.status]}</p>

        <div className="confirmation__card">
          <div className="confirmation__meta">
            <div>
              <h2>{o.orderType === 'pickup' ? 'Pickup' : 'Delivery'}</h2>
              <p>{o.orderType === 'pickup' ? 'Collect at MELLE PÂTISSERIE. We will call you when it is ready.' : o.address}</p>
            </div>
            <div>
              <h2>Contact</h2>
              <p>{o.customerName}<br />{o.phone}</p>
            </div>
            {o.instructions && (
              <div className="confirmation__notes">
                <h2>Special instructions</h2>
                <p>{o.instructions}</p>
              </div>
            )}
          </div>

          <table className="order-table">
            <caption className="visually-hidden">Ordered items</caption>
            <thead>
              <tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Amount</th></tr>
            </thead>
            <tbody>
              {o.items.map((it, i) => (
                <tr key={i}>
                  <td>{it.name}<OptionsText options={it.options} /></td>
                  <td>{it.quantity}</td>
                  <td>{formatRM(it.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr><th scope="row" colSpan={2}>Subtotal</th><td>{formatRM(o.subtotal)}</td></tr>
              <tr><th scope="row" colSpan={2}>Delivery</th><td>{o.deliveryFee ? formatRM(o.deliveryFee) : 'Free'}</td></tr>
              <tr className="order-table__total">
                <th scope="row" colSpan={2}>Total</th><td data-testid="order-total">{formatRM(o.total)}</td>
              </tr>
            </tfoot>
          </table>
          <p className="field__hint">Payment of {formatRM(o.total)} is collected on {o.orderType}.</p>
        </div>

        <div className="confirmation__actions">
          <Link to="/menu" className="btn btn--primary">Order something else</Link>
          <Link to="/" className="btn btn--outline">Back to home</Link>
        </div>
      </div>
    </div>
  );
}

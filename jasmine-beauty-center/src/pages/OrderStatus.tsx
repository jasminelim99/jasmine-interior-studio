import { Link, useParams } from 'react-router-dom';
import { ORDER_STATUS_LABEL, formatRM, type PublicOrder } from '../../shared/types';
import { Badge, ErrorState, Loading } from '../components/States';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { useTitle } from '../lib/useTitle';

export function OrderStatus() {
  const { ref = '' } = useParams();
  const { data: o, error, loading, reload } = useAsync(() => api<PublicOrder>(`/api/orders/${encodeURIComponent(ref)}`), [ref]);
  useTitle('Order');

  if (loading && !o) return <Loading />;
  if (error || !o) return <ErrorState message={error?.message ?? 'Not found'} onRetry={reload} />;

  return (
    <div className="wrap narrow confirm">
      <Badge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />
      <h1>{o.status === 'pending' ? 'Thank you for your order' : `Order ${ORDER_STATUS_LABEL[o.status].toLowerCase()}`}</h1>
      <p className="lead">
        {o.status === 'pending'
          ? `Thank you, ${o.firstName}. We have received your order and will contact you to confirm it.`
          : o.status === 'ready' && o.fulfilment === 'pickup' ? 'Your order is ready for pickup.' : 'Thank you for shopping with us.'}
      </p>
      <div className="panel rows">
        <div className="row"><span>Order number</span><strong>{o.ref}</strong></div>
        {o.items.map((i) => (
          <div className="row" key={i.productId}><span>{i.name} × {i.quantity}</span><span>{formatRM(i.lineTotal)}</span></div>
        ))}
        <div className="row"><span>Subtotal</span><span>{formatRM(o.subtotal)}</span></div>
        <div className="row"><span>{o.fulfilment === 'delivery' ? 'Delivery' : 'Store pickup'}</span><span>{o.deliveryFee ? formatRM(o.deliveryFee) : 'Free'}</span></div>
        <div className="row total"><span>Total</span><span>{formatRM(o.total)}</span></div>
        <div className="row"><span>Payment</span><span>{o.paymentMethod}</span></div>
      </div>
      <p className="muted" style={{ marginTop: 24, fontSize: 14 }}>Save this page to check your order status later.</p>
      <div className="hero-ctas" style={{ justifyContent: 'center' }}>
        <Link to="/products" className="btn btn-outline">Continue shopping</Link>
      </div>
    </div>
  );
}

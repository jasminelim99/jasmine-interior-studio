import { useEffect, useState } from 'react';
import { ORDER_STATUSES, formatRM, type Order, type OrderStatus } from '../../../shared/types';
import { OptionsText } from '../../components/OptionsText';
import { EmptyState, ErrorState, Spinner } from '../../components/States';
import { ApiError, api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';

const LABEL: Record<OrderStatus, string> = {
  pending: 'Pending', preparing: 'Preparing', ready: 'Ready', completed: 'Completed',
};

export function OrdersPanel({ onAuthError }: { onAuthError: () => void }) {
  const orders = useAsync(() => api.admin.orders(), []);
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [local, setLocal] = useState<Order[] | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (orders.data) setLocal(orders.data);
  }, [orders.data]);
  useEffect(() => {
    if (orders.error instanceof ApiError && orders.error.status === 401) onAuthError();
  }, [orders.error, onAuthError]);

  // Refresh every 30 seconds so new orders appear automatically.
  const { reload } = orders;
  useEffect(() => {
    const t = setInterval(reload, 30_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setStatus = async (o: Order, status: OrderStatus) => {
    setSavingId(o.id);
    setError('');
    try {
      const updated = await api.admin.setStatus(o.id, status);
      setLocal((cur) => cur?.map((x) => (x.id === o.id ? updated : x)) ?? null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onAuthError();
      setError(e instanceof Error ? e.message : 'Could not update status.');
    } finally {
      setSavingId(null);
    }
  };

  if (!local && orders.loading) return <Spinner label="Loading orders" />;
  if (!local && orders.error) return <ErrorState message={orders.error.message} onRetry={orders.reload} />;
  const all = local ?? [];
  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, all.filter((o) => o.status === s).length]));
  const shown = filter === 'all' ? all : all.filter((o) => o.status === filter);
  const openTotal = all.filter((o) => o.status !== 'completed').reduce((s, o) => s + o.total, 0);

  return (
    <section aria-labelledby="orders-title">
      <div className="admin-toolbar">
        <div>
          <h1 id="orders-title" className="admin-title">Orders</h1>
          <p className="muted">{all.length} total · {all.length - counts.completed} open · {formatRM(openTotal)} in open orders</p>
        </div>
        <button type="button" className="btn btn--outline btn--sm" onClick={orders.reload} disabled={orders.loading}>
          {orders.loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <div className="category-tabs" role="toolbar" aria-label="Filter orders by status">
        <button type="button" className="chip" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
          All <span className="chip__count">{all.length}</span>
        </button>
        {ORDER_STATUSES.map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={filter === s} onClick={() => setFilter(s)}>
            {LABEL[s]} <span className="chip__count">{counts[s]}</span>
          </button>
        ))}
      </div>

      {error && <p className="notice notice--error" role="alert">{error}</p>}

      {shown.length === 0 ? (
        <EmptyState title={filter === 'all' ? 'No orders yet' : `No ${LABEL[filter as OrderStatus].toLowerCase()} orders`}>
          New orders appear here automatically.
        </EmptyState>
      ) : (
        <ul className="order-list">
          {shown.map((o) => (
            <li key={o.id} className="order-card" data-testid="admin-order">
              <header className="order-card__head">
                <div>
                  <p className="order-card__number">{o.orderNumber}</p>
                  <p className="muted">{new Date(o.createdAt).toLocaleString('en-MY', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                </div>
                <span className={`status status--${o.status}`}>{LABEL[o.status]}</span>
              </header>

              <div className="order-card__grid">
                <div>
                  <h3 className="order-card__label">Customer</h3>
                  <p>{o.customerName}<br /><a href={`tel:${o.phone.replace(/[^\d+]/g, '')}`}>{o.phone}</a></p>
                </div>
                <div>
                  <h3 className="order-card__label">{o.orderType === 'pickup' ? 'Pickup' : 'Delivery'}</h3>
                  <p>{o.orderType === 'delivery' ? o.address : 'Customer will collect'}</p>
                </div>
                <div className="order-card__items">
                  <h3 className="order-card__label">Items</h3>
                  <ul>
                    {o.items.map((it, i) => (
                      <li key={i}>
                        <span><strong>{it.quantity} ×</strong> {it.name}<OptionsText options={it.options} /></span>
                        <span>{formatRM(it.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {o.instructions && (
                  <div className="order-card__notes">
                    <h3 className="order-card__label">Special instructions</h3>
                    <p>{o.instructions}</p>
                  </div>
                )}
              </div>

              <footer className="order-card__foot">
                <p className="order-card__total">
                  Total <strong>{formatRM(o.total)}</strong>
                  {o.deliveryFee > 0 && <span className="muted"> (incl. {formatRM(o.deliveryFee)} delivery)</span>}
                </p>
                <label className="status-select">
                  <span className="field__label">Status</span>
                  <select
                    className="input input--sm"
                    value={o.status}
                    disabled={savingId === o.id}
                    onChange={(e) => setStatus(o, e.target.value as OrderStatus)}
                    aria-label={`Status for order ${o.orderNumber}`}
                  >
                    {ORDER_STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
                  </select>
                </label>
              </footer>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ORDER_STATUSES, ORDER_STATUS_LABEL, formatRM, type Order, type OrderStatus } from '../../../shared/types';
import { Badge, ErrorState, Loading } from '../../components/States';
import { ApiError, api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';

export function OrdersPanel() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as OrderStatus | '';
  const { data, error, loading, reload } = useAsync(() => api<Order[]>('/api/admin/orders', { admin: true }), []);
  const [actionError, setActionError] = useState<string | null>(null);

  async function update(o: Order, next: OrderStatus) {
    setActionError(null);
    try {
      await api(`/api/admin/orders/${o.id}`, { method: 'PATCH', admin: true, body: { status: next } });
      reload();
    } catch (e) {
      setActionError((e as ApiError).message);
    }
  }

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error?.message ?? ''} onRetry={reload} />;
  const list = data.filter((o) => !status || o.status === status);

  return (
    <>
      <div className="admin-head"><h1>Orders</h1></div>
      <div className="tabs" style={{ marginBottom: 20 }}>
        <button className={`pill${!status ? ' active' : ''}`} onClick={() => setParams({}, { replace: true })}>All<span className="count">{data.length}</span></button>
        {ORDER_STATUSES.map((s) => (
          <button key={s} className={`pill${status === s ? ' active' : ''}`} onClick={() => setParams({ status: s }, { replace: true })}>
            {ORDER_STATUS_LABEL[s]}<span className="count">{data.filter((o) => o.status === s).length}</span>
          </button>
        ))}
      </div>
      {actionError && <p className="form-error" role="alert">{actionError}</p>}
      {list.length === 0 ? <p className="muted">No orders here.</p> : (
        <div className="cards">
          {list.map((o) => (
            <article key={o.id} className="card">
              <div className="card-top">
                <div>
                  <h3>{o.customerName} · <a href={`tel:${o.phone.replace(/[^\d+]/g, '')}`}>{o.phone}</a></h3>
                  <p className="sub">{o.ref} · {new Date(o.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                  <p className="sub">{o.fulfilment === 'delivery' ? `Delivery to ${o.address}` : 'Store pickup'} · {o.paymentMethod}</p>
                  <ul className="items">
                    {o.items.map((i) => <li key={i.productId}>{i.quantity} × {i.name} ({i.size}) · {formatRM(i.lineTotal)}</li>)}
                  </ul>
                  {o.remarks && <p className="remarks">{o.remarks}</p>}
                </div>
                <div className="card-actions" style={{ flexDirection: 'column', alignItems: 'flex-end' }}>
                  <strong style={{ fontSize: 20, fontWeight: 450 }}>{formatRM(o.total)}</strong>
                  <Badge status={o.status} label={ORDER_STATUS_LABEL[o.status]} />
                  <select className="input-sm" aria-label={`Status of ${o.ref}`} value={o.status} onChange={(e) => update(o, e.target.value as OrderStatus)}>
                    {ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
                  </select>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

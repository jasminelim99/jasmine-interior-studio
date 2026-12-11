import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatRM, type Order } from '../../shared/types';
import { api } from '../lib/api';
import { getRecentOrders } from '../lib/recentOrders';
import { useAsync } from '../lib/useAsync';

const STATUS: Record<Order['status'], string> = {
  pending: 'Received', preparing: 'Preparing', ready: 'Ready', completed: 'Completed',
};

export function TrackOrder() {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const recent = useAsync(
    () => Promise.all(getRecentOrders().map((n) => api.order(n).catch(() => null))).then((list) => list.filter(Boolean) as Order[]),
    [],
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = value.trim().toUpperCase();
    if (!/^ML-\d{6}-[A-Z0-9]{5}$/.test(n)) return setError('Enter an order number like ML-261211-HCJEW.');
    navigate(`/order/${n}`);
  };

  return (
    <div className="page container section section--tight track">
      <h1 className="page-title">Track your order</h1>
      <form className="track__form" onSubmit={submit} noValidate>
        <label className="visually-hidden" htmlFor="track-number">Order number</label>
        <input
          id="track-number" className="input" placeholder="Order number" autoComplete="off"
          value={value} onChange={(e) => { setValue(e.target.value); setError(''); }}
          aria-invalid={!!error || undefined} aria-describedby={error ? 'track-error' : undefined}
        />
        <button type="submit" className="btn btn--primary">Track</button>
      </form>
      {error && <p className="field__error" id="track-error">{error}</p>}

      {recent.data && recent.data.length > 0 && (
        <section className="track__recent" aria-labelledby="recent-title">
          <h2 id="recent-title" className="track__heading">Your recent orders</h2>
          <ul>
            {recent.data.map((o) => (
              <li key={o.orderNumber}>
                <Link to={`/order/${o.orderNumber}`}>
                  <span className="track__number">{o.orderNumber}</span>
                  <span className={`status status--${o.status}`}>{STATUS[o.status]}</span>
                  <span className="track__total">{formatRM(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

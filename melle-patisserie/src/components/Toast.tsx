import { Link } from 'react-router-dom';
import { useCart } from '../lib/cart';
import { CheckIcon, CloseIcon } from './Icons';

export function CartToast() {
  const { toast, dismissToast } = useCart();
  return (
    <div className="toast-region" aria-live="polite">
      {toast && (
        <div className="toast" key={toast.id}>
          <CheckIcon className="toast__icon" />
          <p className="toast__msg">{toast.message}</p>
          <Link to="/cart" className="toast__link" onClick={dismissToast}>View cart</Link>
          <button type="button" className="toast__close" onClick={dismissToast} aria-label="Dismiss">
            <CloseIcon width={16} height={16} />
          </button>
        </div>
      )}
    </div>
  );
}

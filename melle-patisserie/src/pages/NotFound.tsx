import { Link } from 'react-router-dom';
import { EmptyState } from '../components/States';

export function NotFound() {
  return (
    <div className="page container section">
      <EmptyState title="Page not found" action={<Link to="/" className="btn btn--primary">Back to home</Link>}>
        The page you are looking for has crumbled away.
      </EmptyState>
    </div>
  );
}

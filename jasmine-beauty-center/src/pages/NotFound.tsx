import { Link } from 'react-router-dom';
import { useTitle } from '../lib/useTitle';

export function NotFound() {
  useTitle('Page not found');
  return (
    <div className="wrap confirm">
      <h1>Page not found</h1>
      <p className="lead">The page you are looking for does not exist.</p>
      <Link to="/" className="btn btn-outline">Back to home</Link>
    </div>
  );
}

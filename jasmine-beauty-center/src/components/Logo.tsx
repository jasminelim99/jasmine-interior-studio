import { Link } from 'react-router-dom';

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link to="/" className="logo" aria-label="Jasmine Beauty Center, home" onClick={onClick}>
      <span className="logo-name">Jasmine</span>
      <span className="logo-sub">Beauty Center</span>
    </Link>
  );
}

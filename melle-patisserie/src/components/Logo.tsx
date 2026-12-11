import { Link } from 'react-router-dom';

export function Logo({ to = '/', onClick }: { to?: string; onClick?: () => void }) {
  return (
    <Link to={to} className="logo" aria-label="MELLE PÂTISSERIE — home" onClick={onClick}>
      <span className="logo__mark" aria-hidden>MELLE</span>
      <span className="logo__sub" aria-hidden>PÂTISSERIE</span>
    </Link>
  );
}

export const Loading = ({ label = 'Loading…' }: { label?: string }) => <div className="loading" role="status">{label}</div>;

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="loading" role="alert">
      <p>{message}</p>
      {onRetry && <button className="btn btn-outline btn-small" style={{ marginTop: 20 }} onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function Badge({ status, label }: { status: string; label: string }) {
  return <span className={`badge ${status}`}>{label}</span>;
}

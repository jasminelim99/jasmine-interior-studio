import { useState } from 'react';
import { ApiError, api } from '../../lib/api';

export function ImageField({ id, value, onChange, error }: { id: string; value: string; onChange: (v: string) => void; error?: string }) {
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  function upload(file: File) {
    if (file.size > 4 * 1024 * 1024) { setUploadError('Image must be smaller than 4 MB.'); return; }
    const reader = new FileReader();
    reader.onload = async () => {
      setBusy(true);
      setUploadError(null);
      try {
        const { url } = await api<{ url: string }>('/api/admin/uploads', { method: 'POST', admin: true, body: { dataUrl: reader.result } });
        onChange(url);
      } catch (e) {
        setUploadError((e as ApiError).message);
      } finally {
        setBusy(false);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className={`field${error || uploadError ? ' has-error' : ''}`}>
      <label htmlFor={id}>Image</label>
      <div className="img-field">
        {value ? <img src={value} alt="" /> : <div style={{ width: 96, height: 96, background: 'var(--champagne)' }} />}
        <div style={{ flex: 1 }}>
          <input id={id} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
          <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>{busy ? 'Uploading…' : 'JPG, PNG or WebP, up to 4 MB.'}</p>
        </div>
      </div>
      <input aria-label="Image path or URL" value={value} onChange={(e) => onChange(e.target.value)} placeholder="/images/… or https://…" />
      {(uploadError || error) && <span className="field-error">{uploadError || error}</span>}
    </div>
  );
}

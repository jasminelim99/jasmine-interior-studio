import { useState } from 'react';
import { ApiError, api } from '../../lib/api';

const MAX_EDGE = 2000; // pixels on the longest side
const MAX_BYTES = 3 * 1024 * 1024; // what the server accepts (Vercel allows 4.5 MB per request)

/** Shrink large photos in the browser before uploading, so uploads stay small and fast. */
async function prepareImage(file: File): Promise<string> {
  const readAsDataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.readAsDataURL(blob);
  });
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error('Could not read that image. Please use a JPG, PNG or WebP file.');
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= 1.5 * 1024 * 1024 && file.type !== 'image/png') {
    bitmap.close();
    return readAsDataUrl(file); // already small: upload unchanged
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff'; // transparent areas become white in the JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.86, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality));
    if (blob && blob.size <= MAX_BYTES) return readAsDataUrl(blob);
  }
  throw new Error('That image is too large. Please choose a smaller photo.');
}

export function ImageField({ id, value, onChange, error }: { id: string; value: string; onChange: (v: string) => void; error?: string }) {
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function upload(file: File) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setUploadError('Please choose a JPG, PNG or WebP image.'); return; }
    if (file.size > 25 * 1024 * 1024) { setUploadError('Image must be smaller than 25 MB.'); return; }
    setBusy(true);
    setUploadError(null);
    try {
      const dataUrl = await prepareImage(file);
      const { url } = await api<{ url: string }>('/api/admin/uploads', { method: 'POST', admin: true, body: { dataUrl } });
      onChange(url);
    } catch (e) {
      setUploadError((e as ApiError | Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`field${error || uploadError ? ' has-error' : ''}`}>
      <label htmlFor={id}>Image</label>
      <div className="img-field">
        {value ? <img src={value} alt="" /> : <div style={{ width: 96, height: 96, background: 'var(--champagne)' }} />}
        <div style={{ flex: 1 }}>
          <input id={id} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
          <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>{busy ? 'Uploading…' : 'JPG, PNG or WebP. Large photos are resized automatically.'}</p>
        </div>
      </div>
      <input aria-label="Image path or URL" value={value} onChange={(e) => onChange(e.target.value)} placeholder="/images/… or https://…" />
      {(uploadError || error) && <span className="field-error">{uploadError || error}</span>}
    </div>
  );
}

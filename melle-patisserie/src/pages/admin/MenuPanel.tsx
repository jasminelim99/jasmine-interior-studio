import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CATEGORIES, formatRM, type OptionGroup, type Product } from '../../../shared/types';
import { CloseIcon } from '../../components/Icons';
import { ErrorState, Spinner } from '../../components/States';
import { ApiError, api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';

const catName = (slug: string) => CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;

export function MenuPanel({ onAuthError }: { onAuthError: () => void }) {
  const products = useAsync(() => api.admin.products(), []);
  const [list, setList] = useState<Product[] | null>(null);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (products.data) setList(products.data);
  }, [products.data]);
  useEffect(() => {
    if (products.error instanceof ApiError && products.error.status === 401) onAuthError();
  }, [products.error, onAuthError]);

  const handle = (e: unknown) => {
    if (e instanceof ApiError && e.status === 401) return onAuthError();
    setError(e instanceof Error ? e.message : 'Something went wrong.');
  };

  const toggle = async (p: Product) => {
    setBusyId(p.id);
    setError('');
    try {
      const updated = await api.admin.updateProduct(p.id, { available: !p.available });
      setList((cur) => cur?.map((x) => (x.id === p.id ? updated : x)) ?? null);
    } catch (e) {
      handle(e);
    } finally {
      setBusyId(null);
    }
  };

  const onSaved = (p: Product) => {
    setList((cur) => {
      if (!cur) return [p];
      return cur.some((x) => x.id === p.id) ? cur.map((x) => (x.id === p.id ? p : x)) : [...cur, p];
    });
    setEditing(null);
  };

  if (!list && products.loading) return <Spinner label="Loading menu" />;
  if (!list && products.error) return <ErrorState message={products.error.message} onRetry={products.reload} />;
  const q = query.trim().toLowerCase();
  const shown = (list ?? []).filter((p) => !q || p.name.toLowerCase().includes(q) || catName(p.category).toLowerCase().includes(q));
  const soldOut = (list ?? []).filter((p) => !p.available).length;

  return (
    <section aria-labelledby="menu-title">
      <div className="admin-toolbar">
        <div>
          <h1 id="menu-title" className="admin-title">Menu Management</h1>
          <p className="muted">{list?.length ?? 0} products · {soldOut} sold out</p>
        </div>
        <div className="admin-toolbar__actions">
          <input
            className="input input--sm" type="search" placeholder="Search products" aria-label="Search products"
            value={query} onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="btn btn--primary btn--sm" onClick={() => setEditing('new')}>+ Add product</button>
        </div>
      </div>

      {error && <p className="notice notice--error" role="alert">{error}</p>}

      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">Category</th>
              <th scope="col">Price</th>
              <th scope="col">Availability</th>
              <th scope="col"><span className="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id} data-testid="admin-product">
                <td>
                  <div className="admin-table__product">
                    <img src={p.image} alt="" />
                    <div>
                      <strong>{p.name}</strong>
                      {p.featured && <span className="tag">Signature</span>}
                    </div>
                  </div>
                </td>
                <td data-label="Category">{catName(p.category)}</td>
                <td data-label="Price"><span>{formatRM(p.price)}{p.options.length > 0 && <span className="muted"> + options</span>}</span></td>
                <td data-label="Availability">
                  <label className="switch">
                    <input
                      type="checkbox" role="switch" checked={p.available} disabled={busyId === p.id}
                      onChange={() => toggle(p)} aria-label={`${p.name} available`}
                    />
                    <span className="switch__track" aria-hidden />
                    <span className={`switch__text${p.available ? '' : ' is-off'}`}>{p.available ? 'Available' : 'Sold out'}</span>
                  </label>
                </td>
                <td className="admin-table__actions">
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditing(p)}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <ProductForm
          product={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
          onAuthError={onAuthError}
        />
      )}
    </section>
  );
}

// ---------------- Product form ----------------

/** Options are edited as text: one group per line, e.g. `Size: Slice | 6" Whole +100`. */
function optionsToText(groups: OptionGroup[]): string {
  return groups
    .map((g) => `${g.name}: ${g.choices.map((c) => (c.priceDelta ? `${c.label} +${(c.priceDelta / 100).toFixed(2)}` : c.label)).join(' | ')}`)
    .join('\n');
}

function textToOptions(text: string): OptionGroup[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(':');
      if (idx < 1) throw new Error(`Option line "${line}" needs a group name followed by a colon.`);
      const name = line.slice(0, idx).trim();
      const choices = line
        .slice(idx + 1)
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean)
        .map((c) => {
          const m = /^(.*?)\s*\+\s*(?:RM\s*)?(\d+(?:\.\d{1,2})?)$/i.exec(c);
          return m ? { label: m[1].trim(), priceDelta: Math.round(Number(m[2]) * 100) } : { label: c, priceDelta: 0 };
        });
      if (!choices.length) throw new Error(`Option group "${name}" needs at least one choice.`);
      return { name, choices };
    });
}

interface FormProps {
  product: Product | null;
  onClose: () => void;
  onSaved: (p: Product) => void;
  onAuthError: () => void;
}

function ProductForm({ product, onClose, onSaved, onAuthError }: FormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [f, setF] = useState({
    name: product?.name ?? '',
    category: product?.category ?? CATEGORIES[0].slug,
    description: product?.description ?? '',
    price: product ? (product.price / 100).toFixed(2) : '',
    image: product?.image ?? '',
    available: product?.available ?? true,
    featured: product?.featured ?? false,
    options: optionsToText(product?.options ?? []),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const d = dialogRef.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((cur) => ({ ...cur, [k]: v }));

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setErrors((e) => ({ ...e, image: 'Please choose a JPG, PNG or WebP image.' }));
    if (file.size > 4 * 1024 * 1024) return setErrors((e) => ({ ...e, image: 'Image must be smaller than 4 MB.' }));
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error('Could not read the file.'));
        r.readAsDataURL(file);
      });
      const { url } = await api.admin.upload(dataUrl);
      set('image', url);
      setErrors(({ image: _omit, ...rest }) => rest);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onAuthError();
      setErrors((er) => ({ ...er, image: e instanceof Error ? e.message : 'Upload failed.' }));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const errs: Record<string, string> = {};
    if (f.name.trim().length < 2) errs.name = 'Please enter a product name.';
    const priceNum = Number(f.price);
    if (!f.price || !Number.isFinite(priceNum) || priceNum < 0) errs.price = 'Enter a price in RM, e.g. 18.90.';
    if (!f.image.trim()) errs.image = 'Please upload an image or paste an image URL.';
    let options: OptionGroup[] = [];
    try {
      options = textToOptions(f.options);
    } catch (err) {
      errs.options = (err as Error).message;
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      name: f.name.trim(), category: f.category, description: f.description.trim(),
      price: Math.round(priceNum * 100), image: f.image.trim(), available: f.available, featured: f.featured, options,
    };
    setSaving(true);
    try {
      const saved = product ? await api.admin.updateProduct(product.id, payload) : await api.admin.createProduct(payload);
      onSaved(saved);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return onAuthError();
      if (err instanceof ApiError && err.fields) setErrors(err.fields);
      setFormError(err instanceof Error ? err.message : 'Could not save.');
      setSaving(false);
    }
  };

  const errEl = (k: string) => (errors[k] ? <p className="field__error" id={`pe-${k}`}>{errors[k]}</p> : null);
  const inv = (k: string) => ({ 'aria-invalid': !!errors[k] || undefined, 'aria-describedby': errors[k] ? `pe-${k}` : undefined });

  return (
    <dialog ref={dialogRef} className="dialog" onCancel={(e) => { e.preventDefault(); onClose(); }} aria-labelledby="pf-title">
      <form onSubmit={submit} noValidate className="dialog__body">
        <header className="dialog__header">
          <h2 id="pf-title">{product ? `Edit ${product.name}` : 'Add product'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        </header>

        <div className="form-grid">
          <div className="field form-grid__full">
            <label className="field__label" htmlFor="pf-name">Name</label>
            <input id="pf-name" className="input" value={f.name} onChange={(e) => set('name', e.target.value)} {...inv('name')} />
            {errEl('name')}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="pf-category">Category</label>
            <select id="pf-category" className="input" value={f.category} onChange={(e) => set('category', e.target.value as Product['category'])}>
              {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="pf-price">Base price (RM)</label>
            <input id="pf-price" className="input" inputMode="decimal" value={f.price} onChange={(e) => set('price', e.target.value)} {...inv('price')} />
            {errEl('price')}
          </div>
          <div className="field form-grid__full">
            <label className="field__label" htmlFor="pf-description">Description</label>
            <textarea id="pf-description" className="input" rows={3} maxLength={400} value={f.description} onChange={(e) => set('description', e.target.value)} {...inv('description')} />
            {errEl('description')}
          </div>
          <div className="field form-grid__full">
            <span className="field__label" id="pf-image-label">Image</span>
            <div className="image-field">
              {f.image ? <img src={f.image} alt="Current product" /> : <div className="image-field__empty">No image</div>}
              <div className="image-field__controls">
                <label className="btn btn--outline btn--sm">
                  {uploading ? 'Uploading…' : 'Upload image'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="visually-hidden" onChange={(e) => upload(e.target.files?.[0])} disabled={uploading} />
                </label>
                <input
                  className="input input--sm" placeholder="or paste https:// image URL" aria-labelledby="pf-image-label"
                  value={f.image} onChange={(e) => set('image', e.target.value)} {...inv('image')}
                />
              </div>
            </div>
            {errEl('image')}
          </div>
          <div className="field form-grid__full">
            <label className="field__label" htmlFor="pf-options">Options <span className="muted">(optional)</span></label>
            <textarea
              id="pf-options" className="input input--mono" rows={3} value={f.options}
              placeholder={'Size: Slice | 6" Whole cake +100 | 8" Whole cake +150'}
              onChange={(e) => set('options', e.target.value)} {...inv('options')}
            />
            <p className="field__hint">One option group per line. Separate choices with “|”. Add “+12.00” to charge extra (RM).</p>
            {errEl('options')}
          </div>
          <label className="checkbox">
            <input type="checkbox" checked={f.available} onChange={(e) => set('available', e.target.checked)} />
            <span>Available to order</span>
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={f.featured} onChange={(e) => set('featured', e.target.checked)} />
            <span>Show in “Our Signature”</span>
          </label>
        </div>

        {formError && <p className="notice notice--error" role="alert">{formError}</p>}

        <footer className="dialog__footer">
          <button type="button" className="btn btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={saving || uploading}>
            {saving ? 'Saving…' : product ? 'Save changes' : 'Add product'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

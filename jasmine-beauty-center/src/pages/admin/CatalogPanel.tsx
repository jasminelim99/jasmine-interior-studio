import { useState, type FormEvent } from 'react';
import {
  PRODUCT_CATEGORIES, TREATMENT_CATEGORIES, formatDuration, formatPrice, formatRM, type PriceType, type Product, type Treatment,
} from '../../../shared/types';
import { ErrorState, Loading } from '../../components/States';
import { ApiError, api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import { ImageField } from './ImageField';

type Kind = 'treatments' | 'products';
type Item = Treatment | Product;

interface Draft {
  id?: number;
  name: string; category: string; description: string; benefits: string; price: string; image: string;
  duration: string; size: string; active: boolean; featured: boolean; available: boolean;
  suitableFor: string; priceType: PriceType; showDuration: boolean;
}

const toDraft = (it: Item | null, kind: Kind): Draft => ({
  id: it?.id,
  name: it?.name ?? '',
  category: it?.category ?? (kind === 'treatments' ? TREATMENT_CATEGORIES[0].slug : PRODUCT_CATEGORIES[0].slug),
  description: it?.description ?? '',
  benefits: it?.benefits.join('\n') ?? '',
  price: it ? String(it.price / 100) : '',
  image: it?.image ?? '',
  duration: it && 'duration' in it ? String(it.duration) : '60',
  size: it && 'size' in it ? it.size : '',
  active: it?.active ?? true,
  featured: it?.featured ?? false,
  available: it && 'available' in it ? it.available : true,
  suitableFor: it && 'suitableFor' in it ? it.suitableFor : '',
  priceType: it && 'priceType' in it ? it.priceType : 'fixed',
  showDuration: it && 'showDuration' in it ? it.showDuration : true,
});

export function CatalogPanel({ kind }: { kind: Kind }) {
  const isT = kind === 'treatments';
  const { data, error, loading, reload } = useAsync(() => api<Item[]>(`/api/admin/${kind}`, { admin: true }), [kind]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const cats: { slug: string; name: string }[] = isT ? TREATMENT_CATEGORIES : PRODUCT_CATEGORIES;
  const catName = (s: string) => cats.find((c) => c.slug === s)?.name ?? s;

  async function patch(it: Item, body: Record<string, unknown>) {
    setListError(null);
    try {
      await api(`/api/admin/${kind}/${it.id}`, { method: 'PUT', admin: true, body });
      reload();
    } catch (e) {
      setListError((e as ApiError).message);
    }
  }

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error?.message ?? ''} onRetry={reload} />;
  const featuredCount = data.filter((d) => d.featured && d.active).length;

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>{isT ? 'Treatments' : 'Products'}</h1>
          <p className="muted">
            {isT
              ? `Categories: Facial Treatment, Acne Treatment and Skin Rejuvenation. The homepage shows the first 3 featured treatments (${featuredCount} featured now). Durations are used to plan booking slots; untick "Show duration on website" to keep an estimate private.`
              : 'Sold-out products stay visible but cannot be ordered. Hidden products are not shown.'}
          </p>
          {!isT && (
            <p className="admin-note">
              <strong>Demo products.</strong> These items are placeholders until the Jasmine Beauty Center product
              catalogue is ready. Edit them, or hide them and add the real products.
            </p>
          )}
        </div>
        <button className="btn btn-small" onClick={() => setDraft(toDraft(null, kind))}>Add {isT ? 'treatment' : 'product'}</button>
      </div>
      {listError && <p className="form-error" role="alert">{listError}</p>}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th></th><th>Name</th><th>Category</th><th>{isT ? 'Duration' : 'Size'}</th><th>Price</th>
              {!isT && <th>In stock</th>}<th>Featured</th><th>{isT ? 'Enabled' : 'Visible'}</th><th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((it) => (
              <tr key={it.id} className={it.active ? '' : 'off'}>
                <td><img src={it.image} alt="" /></td>
                <td>{it.name}</td>
                <td>{catName(it.category)}</td>
                <td>{'duration' in it ? <>{formatDuration(it.duration)}{!it.showDuration && <span className="muted"> (hidden)</span>}</> : it.size}</td>
                <td>{'priceType' in it ? formatPrice(it.price, it.priceType) : formatRM(it.price)}</td>
                {'available' in it && (
                  <td><label className="toggle"><input type="checkbox" checked={it.available} onChange={(e) => patch(it, { available: e.target.checked })} />{it.available ? 'Yes' : 'Sold out'}</label></td>
                )}
                <td><input type="checkbox" className="toggle" aria-label={`Feature ${it.name}`} checked={it.featured} onChange={(e) => patch(it, { featured: e.target.checked })} /></td>
                <td><input type="checkbox" className="toggle" aria-label={`${isT ? 'Enable' : 'Show'} ${it.name}`} checked={it.active} onChange={(e) => patch(it, { active: e.target.checked })} /></td>
                <td><button className="btn btn-small btn-ghost" onClick={() => setDraft(toDraft(it, kind))}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {draft && <Editor kind={kind} draft={draft} cats={cats} onClose={() => setDraft(null)} onSaved={() => { setDraft(null); reload(); }} />}
    </>
  );
}

function Editor({ kind, draft: initial, cats, onClose, onSaved }: {
  kind: Kind; draft: Draft; cats: { slug: string; name: string }[]; onClose: () => void; onSaved: () => void;
}) {
  const isT = kind === 'treatments';
  const [d, setD] = useState(initial);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const price = Math.round(Number(d.price) * 100);
    const body: Record<string, unknown> = {
      name: d.name, category: d.category, description: d.description, image: d.image,
      benefits: d.benefits.split('\n').map((b) => b.trim()).filter(Boolean),
      price: d.price.trim() === '' || Number.isNaN(price) ? -1 : price, active: d.active, featured: d.featured,
    };
    if (isT) {
      body.duration = Number(d.duration);
      body.suitableFor = d.suitableFor;
      body.priceType = d.priceType;
      body.showDuration = d.showDuration;
      if (d.priceType === 'enquire' && d.price.trim() === '') body.price = 0;
    }
    else { body.size = d.size; body.available = d.available; }
    setBusy(true);
    setFormError(null);
    try {
      await api(d.id ? `/api/admin/${kind}/${d.id}` : `/api/admin/${kind}`, { method: d.id ? 'PUT' : 'POST', admin: true, body });
      onSaved();
    } catch (err) {
      setFormError((err as ApiError).message);
      setFields((err as ApiError).fields ?? {});
      setBusy(false);
    }
  }

  const fe = (k: string) => fields[k] && <span className="field-error">{fields[k]}</span>;
  const cls = (k: string) => `field${fields[k] ? ' has-error' : ''}`;

  return (
    <div className="editor" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={save} role="dialog" aria-modal="true" aria-label={d.id ? 'Edit' : 'Add'}>
        <h2>{d.id ? `Edit ${isT ? 'treatment' : 'product'}` : `Add ${isT ? 'treatment' : 'product'}`}</h2>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <div className={cls('name')}><label htmlFor="e-name">Name</label><input id="e-name" value={d.name} onChange={(e) => set('name', e.target.value)} />{fe('name')}</div>
        <div className={cls('category')}>
          <label htmlFor="e-cat">Category</label>
          <select id="e-cat" value={d.category} onChange={(e) => set('category', e.target.value)}>
            {cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>{fe('category')}
        </div>
        {isT && (
          <div className={cls('priceType')}>
            <label htmlFor="e-ptype">Price shown as</label>
            <select id="e-ptype" value={d.priceType} onChange={(e) => set('priceType', e.target.value as PriceType)}>
              <option value="fixed">Fixed price (RM 128)</option>
              <option value="from">Starting price (From RM 98)</option>
              <option value="enquire">Price on consultation</option>
            </select>{fe('priceType')}
          </div>
        )}
        <div className="two-col">
          <div className={cls('price')}><label htmlFor="e-price">Price (RM)</label><input id="e-price" inputMode="decimal" value={d.price} onChange={(e) => set('price', e.target.value)} />{fe('price')}</div>
          {isT ? (
            <div className={cls('duration')}><label htmlFor="e-dur">Duration (minutes)</label><input id="e-dur" inputMode="numeric" value={d.duration} onChange={(e) => set('duration', e.target.value)} />{fe('duration')}</div>
          ) : (
            <div className={cls('size')}><label htmlFor="e-size">Size / volume</label><input id="e-size" value={d.size} onChange={(e) => set('size', e.target.value)} placeholder="30 ml" />{fe('size')}</div>
          )}
        </div>
        <div className={cls('description')}><label htmlFor="e-desc">Description</label><textarea id="e-desc" value={d.description} onChange={(e) => set('description', e.target.value)} maxLength={400} />{fe('description')}</div>
        {isT && (
          <div className={cls('suitableFor')}><label htmlFor="e-suit">Suitable for (optional)</label><textarea id="e-suit" value={d.suitableFor} onChange={(e) => set('suitableFor', e.target.value)} maxLength={300} />{fe('suitableFor')}</div>
        )}
        <div className={cls('benefits')}><label htmlFor="e-ben">Benefits (one per line)</label><textarea id="e-ben" value={d.benefits} onChange={(e) => set('benefits', e.target.value)} />{fe('benefits')}</div>
        <ImageField id="e-img" value={d.image} onChange={(v) => set('image', v)} error={fields.image} />
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 12 }}>
          <label className="toggle"><input type="checkbox" checked={d.active} onChange={(e) => set('active', e.target.checked)} />{isT ? 'Enabled' : 'Visible in shop'}</label>
          <label className="toggle"><input type="checkbox" checked={d.featured} onChange={(e) => set('featured', e.target.checked)} />Featured</label>
          {isT && <label className="toggle"><input type="checkbox" checked={d.showDuration} onChange={(e) => set('showDuration', e.target.checked)} />Show duration on website</label>}
          {!isT && <label className="toggle"><input type="checkbox" checked={d.available} onChange={(e) => set('available', e.target.checked)} />In stock</label>}
        </div>
        <div className="editor-actions">
          <button className="btn btn-small" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          <button type="button" className="btn btn-small btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

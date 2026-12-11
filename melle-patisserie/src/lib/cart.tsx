import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  MAX_QTY_PER_LINE, unitPriceFor, type Product, type SelectedOptions,
} from '../../shared/types';
import { api } from './api';
import { useAsync } from './useAsync';

export interface CartLine {
  key: string;
  productId: number;
  slug: string;
  name: string;
  image: string;
  options: SelectedOptions;
  unitPrice: number;
  quantity: number;
}

interface Toast {
  id: number;
  message: string;
}

interface CartContextValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (product: Product, options: SelectedOptions, quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  refresh: (products: Product[]) => void;
  toast: Toast | null;
  dismissToast: () => void;
}

const STORAGE_KEY = 'melle.cart.v1';
const CartContext = createContext<CartContextValue | null>(null);

const lineKey = (productId: number, options: SelectedOptions) =>
  `${productId}:${Object.keys(options).sort().map((k) => `${k}=${options[k]}`).join('|')}`;

function load(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((l) => l && typeof l.productId === 'number' && l.quantity > 0) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines]);

  // Keep multiple tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && setLines(load());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const add = useCallback((product: Product, options: SelectedOptions, quantity = 1) => {
    const key = lineKey(product.id, options);
    const unitPrice = unitPriceFor(product, options);
    setLines((cur) => {
      const existing = cur.find((l) => l.key === key);
      if (existing) {
        return cur.map((l) =>
          l.key === key ? { ...l, unitPrice, quantity: Math.min(MAX_QTY_PER_LINE, l.quantity + quantity) } : l,
        );
      }
      return [
        ...cur,
        { key, productId: product.id, slug: product.slug, name: product.name, image: product.image, options, unitPrice, quantity: Math.min(MAX_QTY_PER_LINE, quantity) },
      ];
    });
    setToast({ id: Date.now(), message: `${quantity} × ${product.name} added to your cart` });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setLines((cur) =>
      quantity <= 0
        ? cur.filter((l) => l.key !== key)
        : cur.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QTY_PER_LINE, quantity) } : l)),
    );
  }, []);

  const remove = useCallback((key: string) => setLines((cur) => cur.filter((l) => l.key !== key)), []);
  const clear = useCallback(() => setLines([]), []);

  /** Update stored prices, names and images from the live catalogue. */
  const refresh = useCallback((products: Product[]) => {
    const byId = new Map(products.map((p) => [p.id, p]));
    setLines((cur) => {
      let changed = false;
      const next = cur.map((l) => {
        const p = byId.get(l.productId);
        if (!p) return l;
        const unitPrice = unitPriceFor(p, l.options);
        if (unitPrice === l.unitPrice && p.name === l.name && p.image === l.image && p.slug === l.slug) return l;
        changed = true;
        return { ...l, unitPrice, name: p.name, image: p.image, slug: p.slug };
      });
      return changed ? next : cur;
    });
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0),
      add, setQuantity, remove, clear, refresh,
      toast, dismissToast: () => setToast(null),
    }),
    [lines, add, setQuantity, remove, clear, refresh, toast],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}

export type LineStatus = 'ok' | 'sold-out' | 'removed';

/**
 * Checks the cart against the live menu so customers see current prices and
 * any items that have sold out or been removed before they check out.
 */
export function useLiveCart() {
  const cart = useCart();
  const { refresh } = cart;
  const products = useAsync(() => api.products(), []);

  useEffect(() => {
    if (products.data) refresh(products.data);
  }, [products.data, refresh]);

  const statusOf = (l: CartLine): LineStatus => {
    if (!products.data) return 'ok';
    const p = products.data.find((x) => x.id === l.productId);
    if (!p) return 'removed';
    return p.available ? 'ok' : 'sold-out';
  };

  const okLines = cart.lines.filter((l) => statusOf(l) === 'ok');
  return {
    ...cart,
    checking: products.loading && !products.data,
    checkError: products.error,
    statusOf,
    hasIssues: cart.lines.length !== okLines.length,
    payableSubtotal: okLines.reduce((s, l) => s + l.unitPrice * l.quantity, 0),
  };
}

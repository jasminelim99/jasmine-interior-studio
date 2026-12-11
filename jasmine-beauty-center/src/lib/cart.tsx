import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MAX_QTY_PER_LINE, type Product } from '../../shared/types';

export interface CartLine {
  productId: number;
  slug: string;
  name: string;
  size: string;
  price: number;
  image: string;
  quantity: number;
}

interface CartApi {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (p: Product, qty?: number) => void;
  setQuantity: (productId: number, qty: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
  /** Refresh names/prices from the live catalogue. */
  sync: (products: Product[]) => void;
}

const KEY = 'jasmine-cart-v1';
const CartContext = createContext<CartApi | null>(null);

function load(): CartLine[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(lines)); }, [lines]);

  const add = useCallback((p: Product, qty = 1) => {
    setLines((ls) => {
      const found = ls.find((l) => l.productId === p.id);
      if (found) return ls.map((l) => (l.productId === p.id ? { ...l, quantity: Math.min(MAX_QTY_PER_LINE, l.quantity + qty) } : l));
      return [...ls, { productId: p.id, slug: p.slug, name: p.name, size: p.size, price: p.price, image: p.image, quantity: qty }];
    });
  }, []);
  const setQuantity = useCallback((id: number, qty: number) => {
    setLines((ls) => ls.map((l) => (l.productId === id ? { ...l, quantity: Math.max(1, Math.min(MAX_QTY_PER_LINE, qty)) } : l)));
  }, []);
  const remove = useCallback((id: number) => setLines((ls) => ls.filter((l) => l.productId !== id)), []);
  const clear = useCallback(() => setLines([]), []);
  const sync = useCallback((products: Product[]) => {
    setLines((ls) => ls.map((l) => {
      const p = products.find((x) => x.id === l.productId);
      return p ? { ...l, name: p.name, size: p.size, price: p.price, image: p.image, slug: p.slug } : l;
    }));
  }, []);

  const value = useMemo<CartApi>(() => ({
    lines,
    count: lines.reduce((s, l) => s + l.quantity, 0),
    subtotal: lines.reduce((s, l) => s + l.price * l.quantity, 0),
    add, setQuantity, remove, clear, sync,
  }), [lines, add, setQuantity, remove, clear, sync]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error('useCart outside CartProvider');
  return c;
}

import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  Order, OrderItem, OrderStatus, OrderType, OptionGroup, Product, CategorySlug,
} from '../shared/types.js';
import { SEED_PRODUCTS } from './catalog.js';

const DB_FILE = process.env.MELLE_DB ?? path.resolve('data', 'melle.db');

export type DB = Database.Database;

export function openDb(file = DB_FILE): DB {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  migrate(db);
  if ((db.prepare('SELECT COUNT(*) AS n FROM products').get() as { n: number }).n === 0) {
    seedProducts(db);
  }
  return db;
}

function migrate(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      slug        TEXT NOT NULL UNIQUE,
      name        TEXT NOT NULL,
      category    TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      price       INTEGER NOT NULL CHECK (price >= 0),
      image       TEXT NOT NULL DEFAULT '',
      available   INTEGER NOT NULL DEFAULT 1,
      featured    INTEGER NOT NULL DEFAULT 0,
      options     TEXT NOT NULL DEFAULT '[]',
      sort_order  INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number   TEXT NOT NULL UNIQUE,
      customer_name  TEXT NOT NULL,
      phone          TEXT NOT NULL,
      order_type     TEXT NOT NULL CHECK (order_type IN ('pickup','delivery')),
      address        TEXT,
      instructions   TEXT,
      subtotal       INTEGER NOT NULL,
      delivery_fee   INTEGER NOT NULL DEFAULT 0,
      total          INTEGER NOT NULL,
      status         TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','preparing','ready','completed')),
      created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id  INTEGER NOT NULL,
      name        TEXT NOT NULL,
      options     TEXT NOT NULL DEFAULT '{}',
      unit_price  INTEGER NOT NULL,
      quantity    INTEGER NOT NULL CHECK (quantity > 0),
      line_total  INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token       TEXT PRIMARY KEY,
      expires_at  INTEGER NOT NULL
    );
  `);
}

export function seedProducts(db: DB, reset = false) {
  const tx = db.transaction(() => {
    if (reset) db.exec('DELETE FROM products');
    const insert = db.prepare(`
      INSERT INTO products (slug, name, category, description, price, image, available, featured, options, sort_order)
      VALUES (@slug, @name, @category, @description, @price, @image, @available, @featured, @options, @sortOrder)
    `);
    SEED_PRODUCTS.forEach((p, i) =>
      insert.run({
        ...p,
        available: p.available === false ? 0 : 1,
        featured: p.featured ? 1 : 0,
        options: JSON.stringify(p.options ?? []),
        sortOrder: i * 10,
      }),
    );
  });
  tx();
}

// ---------- Products ----------

interface ProductRow {
  id: number; slug: string; name: string; category: string; description: string; price: number;
  image: string; available: number; featured: number; options: string; sort_order: number;
}

function toProduct(r: ProductRow): Product {
  return {
    id: r.id, slug: r.slug, name: r.name, category: r.category as CategorySlug,
    description: r.description, price: r.price, image: r.image,
    available: !!r.available, featured: !!r.featured,
    options: JSON.parse(r.options) as OptionGroup[], sortOrder: r.sort_order,
  };
}

export function listProducts(db: DB, category?: string): Product[] {
  const rows = category
    ? db.prepare('SELECT * FROM products WHERE category = ? ORDER BY sort_order, id').all(category)
    : db.prepare('SELECT * FROM products ORDER BY sort_order, id').all();
  return (rows as ProductRow[]).map(toProduct);
}

export function getProductBySlug(db: DB, slug: string): Product | undefined {
  const r = db.prepare('SELECT * FROM products WHERE slug = ?').get(slug) as ProductRow | undefined;
  return r && toProduct(r);
}

export function getProductById(db: DB, id: number): Product | undefined {
  const r = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as ProductRow | undefined;
  return r && toProduct(r);
}

export type ProductInput = Omit<Product, 'id' | 'slug' | 'sortOrder'> & { sortOrder?: number };

export function slugify(name: string): string {
  return name
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'product';
}

function uniqueSlug(db: DB, base: string, excludeId?: number): string {
  let slug = base;
  for (let n = 2; ; n++) {
    const hit = db.prepare('SELECT id FROM products WHERE slug = ?').get(slug) as { id: number } | undefined;
    if (!hit || hit.id === excludeId) return slug;
    slug = `${base}-${n}`;
  }
}

export function createProduct(db: DB, p: ProductInput): Product {
  const max = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM products').get() as { m: number }).m;
  const info = db.prepare(`
    INSERT INTO products (slug, name, category, description, price, image, available, featured, options, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    uniqueSlug(db, slugify(p.name)), p.name, p.category, p.description, p.price, p.image,
    p.available ? 1 : 0, p.featured ? 1 : 0, JSON.stringify(p.options), p.sortOrder ?? max + 10,
  );
  return getProductById(db, Number(info.lastInsertRowid))!;
}

export function updateProduct(db: DB, id: number, p: Partial<ProductInput>): Product | undefined {
  const cur = getProductById(db, id);
  if (!cur) return undefined;
  const next = { ...cur, ...p };
  db.prepare(`
    UPDATE products SET name = ?, category = ?, description = ?, price = ?, image = ?, available = ?,
      featured = ?, options = ?, sort_order = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE id = ?
  `).run(
    next.name, next.category, next.description, next.price, next.image, next.available ? 1 : 0,
    next.featured ? 1 : 0, JSON.stringify(next.options), next.sortOrder, id,
  );
  return getProductById(db, id);
}

// ---------- Orders ----------

interface OrderRow {
  id: number; order_number: string; customer_name: string; phone: string; order_type: string;
  address: string | null; instructions: string | null; subtotal: number; delivery_fee: number;
  total: number; status: string; created_at: string; updated_at: string;
}
interface ItemRow {
  order_id: number; product_id: number; name: string; options: string; unit_price: number;
  quantity: number; line_total: number;
}

function toOrder(r: OrderRow, items: ItemRow[]): Order {
  return {
    id: r.id, orderNumber: r.order_number, customerName: r.customer_name, phone: r.phone,
    orderType: r.order_type as OrderType, address: r.address, instructions: r.instructions,
    subtotal: r.subtotal, deliveryFee: r.delivery_fee, total: r.total,
    status: r.status as OrderStatus, createdAt: r.created_at, updatedAt: r.updated_at,
    items: items.map((i) => ({
      productId: i.product_id, name: i.name, options: JSON.parse(i.options),
      unitPrice: i.unit_price, quantity: i.quantity, lineTotal: i.line_total,
    })),
  };
}

// Unambiguous characters (no 0/O, 1/I/L).
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export function generateOrderNumber(now = new Date()): string {
  const ymd = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const bytes = crypto.randomBytes(5);
  let suffix = '';
  for (const b of bytes) suffix += ALPHABET[b % ALPHABET.length];
  return `ML-${ymd}-${suffix}`;
}

export interface NewOrder {
  customerName: string; phone: string; orderType: OrderType; address: string | null;
  instructions: string | null; items: OrderItem[]; subtotal: number; deliveryFee: number; total: number;
}

export function insertOrder(db: DB, o: NewOrder): Order {
  const insertOrderStmt = db.prepare(`
    INSERT INTO orders (order_number, customer_name, phone, order_type, address, instructions, subtotal, delivery_fee, total)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, name, options, unit_price, quantity, line_total)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const tx = db.transaction(() => {
    // Retry on the (very unlikely) chance of an order-number collision.
    for (let attempt = 0; attempt < 5; attempt++) {
      const number = generateOrderNumber();
      try {
        const info = insertOrderStmt.run(
          number, o.customerName, o.phone, o.orderType, o.address, o.instructions, o.subtotal, o.deliveryFee, o.total,
        );
        const orderId = Number(info.lastInsertRowid);
        for (const it of o.items) {
          insertItem.run(orderId, it.productId, it.name, JSON.stringify(it.options), it.unitPrice, it.quantity, it.lineTotal);
        }
        return orderId;
      } catch (e) {
        if (e instanceof Error && /UNIQUE constraint failed: orders.order_number/.test(e.message)) continue;
        throw e;
      }
    }
    throw new Error('Could not allocate an order number');
  });
  return getOrderById(db, tx())!;
}

export function getOrderById(db: DB, id: number): Order | undefined {
  const r = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as OrderRow | undefined;
  if (!r) return undefined;
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(id) as ItemRow[];
  return toOrder(r, items);
}

export function getOrderByNumber(db: DB, number: string): Order | undefined {
  const r = db.prepare('SELECT id FROM orders WHERE order_number = ?').get(number) as { id: number } | undefined;
  return r && getOrderById(db, r.id);
}

export function listOrders(db: DB, status?: OrderStatus): Order[] {
  const rows = (status
    ? db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC, id DESC').all(status)
    : db.prepare('SELECT * FROM orders ORDER BY created_at DESC, id DESC').all()) as OrderRow[];
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const items = db
    .prepare(`SELECT * FROM order_items WHERE order_id IN (${ids.map(() => '?').join(',')}) ORDER BY id`)
    .all(...ids) as ItemRow[];
  const byOrder = new Map<number, ItemRow[]>();
  for (const it of items) byOrder.set(it.order_id, [...(byOrder.get(it.order_id) ?? []), it]);
  return rows.map((r) => toOrder(r, byOrder.get(r.id) ?? []));
}

export function updateOrderStatus(db: DB, id: number, status: OrderStatus): Order | undefined {
  const info = db
    .prepare(`UPDATE orders SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`)
    .run(status, id);
  return info.changes ? getOrderById(db, id) : undefined;
}

// ---------- Admin sessions ----------

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export function createSession(db: DB): string {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO admin_sessions (token, expires_at) VALUES (?, ?)').run(token, Date.now() + SESSION_TTL_MS);
  return token;
}

export function isValidSession(db: DB, token: string): boolean {
  const r = db.prepare('SELECT expires_at FROM admin_sessions WHERE token = ?').get(token) as
    | { expires_at: number } | undefined;
  return !!r && r.expires_at > Date.now();
}

export function deleteSession(db: DB, token: string) {
  db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
}

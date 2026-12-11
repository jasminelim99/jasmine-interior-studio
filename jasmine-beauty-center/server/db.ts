import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  TREATMENT_CATEGORIES, overlaps, normalisePhone, type PriceType,
  type Appointment, type AppointmentStatus, type Customer, type Fulfilment, type Order, type OrderItem,
  type OrderStatus, type Product, type ProductCategorySlug, type Settings, type Treatment, type TreatmentCategorySlug,
} from '../shared/types.js';
import { DEFAULT_SETTINGS, SEED_PRODUCTS, SEED_TREATMENTS } from './catalog.js';

const DB_FILE = process.env.JASMINE_DB ?? path.resolve('data', 'jasmine.db');
export type DB = Database.Database;

export function openDb(file = DB_FILE): DB {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  migrate(db);
  if (count(db, 'treatments') === 0 && count(db, 'products') === 0) seedCatalogue(db);
  else upgradeCatalogue(db);
  return db;
}

const KNOWN_CATEGORIES = TREATMENT_CATEGORIES.map((c) => `'${c.slug}'`).join(',');

/**
 * Bring older databases up to the current catalogue (runs on every start, safe to repeat):
 * - treatments in retired categories (e.g. Hair Removal, Lash) are switched off and hidden;
 * - a database from the first demo catalogue gets the real catalogue added;
 * - once (catalogue v3): featured treatments and opening hours follow the new defaults.
 */
function upgradeCatalogue(db: DB) {
  db.transaction(() => {
    db.exec(`UPDATE treatments SET active = 0, featured = 0 WHERE category NOT IN (${KNOWN_CATEGORIES})`);

    const hasRealCatalogue = (db.prepare("SELECT COUNT(*) AS n FROM treatments WHERE category = 'acne'").get() as { n: number }).n > 0;
    if (!hasRealCatalogue) {
      db.exec('UPDATE treatments SET active = 0, featured = 0');
      const base = (db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS n FROM treatments').get() as { n: number }).n;
      SEED_TREATMENTS.forEach((t, i) => createTreatment(db, { ...t, active: true }, base + 1 + i));
    }

    if (!db.prepare("SELECT 1 FROM settings WHERE key = 'catalogue_v3'").get()) {
      const featured = SEED_TREATMENTS.filter((t) => t.featured).map((t) => t.name);
      const setFeatured = db.prepare('UPDATE treatments SET featured = ? WHERE name = ? AND active = 1');
      db.exec('UPDATE treatments SET featured = 0');
      featured.forEach((name) => setFeatured.run(1, name));
      const saved = db.prepare("SELECT value FROM settings WHERE key = 'site'").get() as { value: string } | undefined;
      if (saved) {
        const site = JSON.parse(saved.value) as Partial<Settings>;
        site.hours = DEFAULT_SETTINGS.hours;
        db.prepare("UPDATE settings SET value = ? WHERE key = 'site'").run(JSON.stringify(site));
      }
      db.prepare("INSERT INTO settings (key, value) VALUES ('catalogue_v3', '1')").run();
    }
  })();
}

function addColumn(db: DB, table: string, column: string, ddl: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
}

const count = (db: DB, table: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
const NOW = `(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`;

function migrate(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS treatments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      suitable_for TEXT NOT NULL DEFAULT '',
      benefits TEXT NOT NULL DEFAULT '[]',
      duration INTEGER NOT NULL CHECK (duration > 0),
      show_duration INTEGER NOT NULL DEFAULT 1,
      price INTEGER NOT NULL CHECK (price >= 0),
      price_type TEXT NOT NULL DEFAULT 'fixed',
      image TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT ${NOW},
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      benefits TEXT NOT NULL DEFAULT '[]',
      size TEXT NOT NULL DEFAULT '',
      price INTEGER NOT NULL CHECK (price >= 0),
      image TEXT NOT NULL DEFAULT '',
      available INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT ${NOW},
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT ${NOW},
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ref TEXT NOT NULL UNIQUE,
      client_ref TEXT UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      treatment_id INTEGER NOT NULL REFERENCES treatments(id),
      treatment_name TEXT NOT NULL,
      duration INTEGER NOT NULL,
      price INTEGER NOT NULL,
      price_type TEXT NOT NULL DEFAULT 'fixed',
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      remarks TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','completed','cancelled')),
      admin_note TEXT,
      created_at TEXT NOT NULL DEFAULT ${NOW},
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE INDEX IF NOT EXISTS idx_appt_date ON appointments(date, status);
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ref TEXT NOT NULL UNIQUE,
      client_ref TEXT UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      fulfilment TEXT NOT NULL CHECK (fulfilment IN ('pickup','delivery')),
      address TEXT,
      remarks TEXT,
      subtotal INTEGER NOT NULL,
      delivery_fee INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','ready','completed','cancelled')),
      created_at TEXT NOT NULL DEFAULT ${NOW},
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      size TEXT NOT NULL DEFAULT '',
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      line_total INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL
    );
  `);
  addColumn(db, 'treatments', 'suitable_for', "TEXT NOT NULL DEFAULT ''");
  addColumn(db, 'treatments', 'show_duration', 'INTEGER NOT NULL DEFAULT 1');
  addColumn(db, 'treatments', 'price_type', "TEXT NOT NULL DEFAULT 'fixed'");
  addColumn(db, 'appointments', 'price_type', "TEXT NOT NULL DEFAULT 'fixed'");
}

// ---------- Slugs ----------

export function slugify(name: string): string {
  return name.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
}

function uniqueSlug(db: DB, table: 'treatments' | 'products', base: string, excludeId?: number): string {
  let slug = base;
  for (let i = 2; ; i++) {
    const row = db.prepare(`SELECT id FROM ${table} WHERE slug = ?`).get(slug) as { id: number } | undefined;
    if (!row || row.id === excludeId) return slug;
    slug = `${base}-${i}`;
  }
}

// ---------- Seed ----------

export function seedCatalogue(db: DB, reset = false) {
  db.transaction(() => {
    if (reset) {
      db.exec('DELETE FROM order_items; DELETE FROM orders; DELETE FROM appointments; DELETE FROM customers; DELETE FROM treatments; DELETE FROM products; DELETE FROM settings;');
    }
    SEED_TREATMENTS.forEach((t, i) => createTreatment(db, { ...t, active: true }, i));
    SEED_PRODUCTS.forEach((p, i) => createProduct(db, { ...p, active: true }, i));
    db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('catalogue_v3', '1')").run();
  })();
}

// ---------- Treatments ----------

export type TreatmentInput = Omit<Treatment, 'id' | 'slug'>;

interface TreatmentRow {
  id: number; slug: string; name: string; category: string; description: string; suitable_for: string; benefits: string;
  duration: number; show_duration: number; price: number; price_type: string; image: string; active: number; featured: number;
}

const toTreatment = (r: TreatmentRow): Treatment => ({
  id: r.id, slug: r.slug, name: r.name, category: r.category as TreatmentCategorySlug, description: r.description,
  suitableFor: r.suitable_for, benefits: JSON.parse(r.benefits), duration: r.duration, showDuration: !!r.show_duration,
  price: r.price, priceType: r.price_type as PriceType, image: r.image, active: !!r.active, featured: !!r.featured,
});

export function listTreatments(db: DB, opts: { includeInactive?: boolean; category?: string } = {}): Treatment[] {
  const where: string[] = [];
  const args: unknown[] = [];
  where.push(`category IN (${KNOWN_CATEGORIES})`); // retired categories are never listed
  if (!opts.includeInactive) where.push('active = 1');
  if (opts.category) { where.push('category = ?'); args.push(opts.category); }
  const sql = `SELECT * FROM treatments ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY sort_order, id`;
  return (db.prepare(sql).all(...args) as TreatmentRow[]).map(toTreatment);
}

export function getTreatment(db: DB, idOrSlug: number | string): Treatment | undefined {
  const col = typeof idOrSlug === 'number' ? 'id' : 'slug';
  const r = db.prepare(`SELECT * FROM treatments WHERE ${col} = ?`).get(idOrSlug) as TreatmentRow | undefined;
  return r && toTreatment(r);
}

export function createTreatment(db: DB, t: TreatmentInput, sortOrder?: number): Treatment {
  const order = sortOrder ?? (db.prepare('SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM treatments').get() as { n: number }).n;
  const info = db.prepare(`INSERT INTO treatments (slug, name, category, description, suitable_for, benefits, duration, show_duration, price, price_type, image, active, featured, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    uniqueSlug(db, 'treatments', slugify(t.name)), t.name, t.category, t.description, t.suitableFor, JSON.stringify(t.benefits),
    t.duration, t.showDuration ? 1 : 0, t.price, t.priceType, t.image, t.active ? 1 : 0, t.featured ? 1 : 0, order,
  );
  return getTreatment(db, Number(info.lastInsertRowid))!;
}

export function updateTreatment(db: DB, id: number, patch: Partial<TreatmentInput>): Treatment | undefined {
  const cur = getTreatment(db, id);
  if (!cur) return undefined;
  const t = { ...cur, ...patch };
  const slug = patch.name && patch.name !== cur.name ? uniqueSlug(db, 'treatments', slugify(t.name), id) : cur.slug;
  db.prepare(`UPDATE treatments SET slug=?, name=?, category=?, description=?, suitable_for=?, benefits=?, duration=?, show_duration=?, price=?, price_type=?, image=?, active=?, featured=?, updated_at=${NOW} WHERE id=?`)
    .run(slug, t.name, t.category, t.description, t.suitableFor, JSON.stringify(t.benefits), t.duration, t.showDuration ? 1 : 0, t.price, t.priceType, t.image, t.active ? 1 : 0, t.featured ? 1 : 0, id);
  return getTreatment(db, id);
}

// ---------- Products ----------

export type ProductInput = Omit<Product, 'id' | 'slug'>;

interface ProductRow {
  id: number; slug: string; name: string; category: string; description: string; benefits: string; size: string;
  price: number; image: string; available: number; active: number; featured: number;
}

const toProduct = (r: ProductRow): Product => ({
  id: r.id, slug: r.slug, name: r.name, category: r.category as ProductCategorySlug, description: r.description,
  benefits: JSON.parse(r.benefits), size: r.size, price: r.price, image: r.image,
  available: !!r.available, active: !!r.active, featured: !!r.featured,
});

export function listProducts(db: DB, opts: { includeInactive?: boolean; category?: string } = {}): Product[] {
  const where: string[] = [];
  const args: unknown[] = [];
  if (!opts.includeInactive) where.push('active = 1');
  if (opts.category) { where.push('category = ?'); args.push(opts.category); }
  const sql = `SELECT * FROM products ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY sort_order, id`;
  return (db.prepare(sql).all(...args) as ProductRow[]).map(toProduct);
}

export function getProduct(db: DB, idOrSlug: number | string): Product | undefined {
  const col = typeof idOrSlug === 'number' ? 'id' : 'slug';
  const r = db.prepare(`SELECT * FROM products WHERE ${col} = ?`).get(idOrSlug) as ProductRow | undefined;
  return r && toProduct(r);
}

export function createProduct(db: DB, p: ProductInput, sortOrder?: number): Product {
  const order = sortOrder ?? (db.prepare('SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM products').get() as { n: number }).n;
  const info = db.prepare(`INSERT INTO products (slug, name, category, description, benefits, size, price, image, available, active, featured, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    uniqueSlug(db, 'products', slugify(p.name)), p.name, p.category, p.description, JSON.stringify(p.benefits), p.size,
    p.price, p.image, p.available ? 1 : 0, p.active ? 1 : 0, p.featured ? 1 : 0, order,
  );
  return getProduct(db, Number(info.lastInsertRowid))!;
}

export function updateProduct(db: DB, id: number, patch: Partial<ProductInput>): Product | undefined {
  const cur = getProduct(db, id);
  if (!cur) return undefined;
  const p = { ...cur, ...patch };
  const slug = patch.name && patch.name !== cur.name ? uniqueSlug(db, 'products', slugify(p.name), id) : cur.slug;
  db.prepare(`UPDATE products SET slug=?, name=?, category=?, description=?, benefits=?, size=?, price=?, image=?, available=?, active=?, featured=?, updated_at=${NOW} WHERE id=?`)
    .run(slug, p.name, p.category, p.description, JSON.stringify(p.benefits), p.size, p.price, p.image, p.available ? 1 : 0, p.active ? 1 : 0, p.featured ? 1 : 0, id);
  return getProduct(db, id);
}

// ---------- Settings ----------

export function getSettings(db: DB): Settings {
  const r = db.prepare("SELECT value FROM settings WHERE key = 'site'").get() as { value: string } | undefined;
  if (!r) return structuredClone(DEFAULT_SETTINGS);
  const saved = JSON.parse(r.value) as Partial<Settings>;
  return { ...structuredClone(DEFAULT_SETTINGS), ...saved, business: { ...DEFAULT_SETTINGS.business, ...saved.business } };
}

export function saveSettings(db: DB, s: Settings): Settings {
  db.prepare("INSERT INTO settings (key, value) VALUES ('site', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(JSON.stringify(s));
  return getSettings(db);
}

// ---------- References ----------

const REF_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomRef(prefix: string): string {
  const bytes = crypto.randomBytes(6);
  let s = '';
  for (const b of bytes) s += REF_CHARS[b % REF_CHARS.length];
  return `${prefix}-${s}`;
}

function uniqueRef(db: DB, table: 'appointments' | 'orders', prefix: string): string {
  for (;;) {
    const ref = randomRef(prefix);
    if (!db.prepare(`SELECT 1 FROM ${table} WHERE ref = ?`).get(ref)) return ref;
  }
}

// ---------- Customers ----------

export function upsertCustomer(db: DB, name: string, phone: string): number {
  const key = normalisePhone(phone);
  const row = db.prepare('SELECT id FROM customers WHERE phone = ?').get(key) as { id: number } | undefined;
  if (row) {
    db.prepare(`UPDATE customers SET name = ?, updated_at = ${NOW} WHERE id = ?`).run(name, row.id);
    return row.id;
  }
  return Number(db.prepare('INSERT INTO customers (phone, name) VALUES (?, ?)').run(key, name).lastInsertRowid);
}

interface CustomerRow { id: number; name: string; phone: string; created_at: string; appointment_count: number; order_count: number; last_activity: string | null }

const CUSTOMER_SQL = `
  SELECT c.id, c.name, c.phone, c.created_at,
    (SELECT COUNT(*) FROM appointments a WHERE a.customer_id = c.id) AS appointment_count,
    (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS order_count,
    MAX(COALESCE((SELECT MAX(created_at) FROM appointments a WHERE a.customer_id = c.id), ''),
        COALESCE((SELECT MAX(created_at) FROM orders o WHERE o.customer_id = c.id), '')) AS last_activity
  FROM customers c`;

const toCustomer = (r: CustomerRow): Customer => ({
  id: r.id, name: r.name, phone: r.phone, createdAt: r.created_at,
  appointmentCount: r.appointment_count, orderCount: r.order_count, lastActivity: r.last_activity || null,
});

export function listCustomers(db: DB, q?: string): Customer[] {
  const rows = q
    ? db.prepare(`${CUSTOMER_SQL} WHERE c.name LIKE ? OR c.phone LIKE ? ORDER BY last_activity DESC`).all(`%${q}%`, `%${normalisePhone(q) || q}%`)
    : db.prepare(`${CUSTOMER_SQL} ORDER BY last_activity DESC`).all();
  return (rows as CustomerRow[]).map(toCustomer);
}

export function getCustomer(db: DB, id: number): Customer | undefined {
  const r = db.prepare(`${CUSTOMER_SQL} WHERE c.id = ?`).get(id) as CustomerRow | undefined;
  return r && toCustomer(r);
}

// ---------- Appointments ----------

interface AppointmentRow {
  id: number; ref: string; customer_id: number; customer_name: string; phone: string; treatment_id: number;
  treatment_name: string; duration: number; price: number; price_type: string; date: string; time: string; remarks: string | null;
  status: AppointmentStatus; admin_note: string | null; created_at: string; updated_at: string;
}

const toAppointment = (r: AppointmentRow): Appointment => ({
  id: r.id, ref: r.ref, customerId: r.customer_id, customerName: r.customer_name, phone: r.phone,
  treatmentId: r.treatment_id, treatmentName: r.treatment_name, duration: r.duration, price: r.price,
  priceType: r.price_type as PriceType, date: r.date, time: r.time, remarks: r.remarks, status: r.status, adminNote: r.admin_note,
  createdAt: r.created_at, updatedAt: r.updated_at,
});

export function getAppointment(db: DB, idOrRef: number | string): Appointment | undefined {
  const col = typeof idOrRef === 'number' ? 'id' : 'ref';
  const r = db.prepare(`SELECT * FROM appointments WHERE ${col} = ?`).get(idOrRef) as AppointmentRow | undefined;
  return r && toAppointment(r);
}

export function getAppointmentByClientRef(db: DB, clientRef: string): Appointment | undefined {
  const r = db.prepare('SELECT * FROM appointments WHERE client_ref = ?').get(clientRef) as AppointmentRow | undefined;
  return r && toAppointment(r);
}

export function listAppointments(db: DB, f: { status?: AppointmentStatus; date?: string; from?: string; customerId?: number } = {}): Appointment[] {
  const where: string[] = [];
  const args: unknown[] = [];
  if (f.status) { where.push('status = ?'); args.push(f.status); }
  if (f.date) { where.push('date = ?'); args.push(f.date); }
  if (f.from) { where.push('date >= ?'); args.push(f.from); }
  if (f.customerId) { where.push('customer_id = ?'); args.push(f.customerId); }
  const sql = `SELECT * FROM appointments ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY date, time, id`;
  return (db.prepare(sql).all(...args) as AppointmentRow[]).map(toAppointment);
}

export function confirmedOnDate(db: DB, date: string): { id: number; time: string; duration: number }[] {
  return db.prepare("SELECT id, time, duration FROM appointments WHERE date = ? AND status = 'confirmed'").all(date) as never;
}

/** A confirmed appointment on the same date whose time overlaps, if any. */
export function findConfirmedConflict(db: DB, date: string, time: string, duration: number, excludeId?: number) {
  return confirmedOnDate(db, date).find((a) => a.id !== excludeId && overlaps(a.time, a.duration, time, duration));
}

export interface NewAppointment {
  clientRef: string | null; customerName: string; phone: string; treatmentId: number; treatmentName: string;
  duration: number; price: number; priceType: PriceType; date: string; time: string; remarks: string | null;
}

export function insertAppointment(db: DB, a: NewAppointment): Appointment {
  return db.transaction(() => {
    const customerId = upsertCustomer(db, a.customerName, a.phone);
    const ref = uniqueRef(db, 'appointments', 'JB');
    db.prepare(`INSERT INTO appointments (ref, client_ref, customer_id, customer_name, phone, treatment_id, treatment_name, duration, price, price_type, date, time, remarks)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      ref, a.clientRef, customerId, a.customerName, a.phone, a.treatmentId, a.treatmentName, a.duration, a.price, a.priceType, a.date, a.time, a.remarks,
    );
    return getAppointment(db, ref)!;
  })();
}

export function updateAppointmentStatus(db: DB, id: number, status: AppointmentStatus, adminNote?: string | null): Appointment | undefined {
  if (adminNote !== undefined) {
    db.prepare(`UPDATE appointments SET status = ?, admin_note = ?, updated_at = ${NOW} WHERE id = ?`).run(status, adminNote, id);
  } else {
    db.prepare(`UPDATE appointments SET status = ?, updated_at = ${NOW} WHERE id = ?`).run(status, id);
  }
  return getAppointment(db, id);
}

// ---------- Orders ----------

interface OrderRow {
  id: number; ref: string; customer_id: number; customer_name: string; phone: string; fulfilment: Fulfilment;
  address: string | null; remarks: string | null; subtotal: number; delivery_fee: number; total: number;
  payment_method: string; status: OrderStatus; created_at: string; updated_at: string;
}
interface ItemRow { product_id: number; name: string; size: string; unit_price: number; quantity: number; line_total: number }

function toOrder(db: DB, r: OrderRow): Order {
  const items = (db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id').all(r.id) as ItemRow[]).map((i) => ({
    productId: i.product_id, name: i.name, size: i.size, unitPrice: i.unit_price, quantity: i.quantity, lineTotal: i.line_total,
  }));
  return {
    id: r.id, ref: r.ref, customerId: r.customer_id, customerName: r.customer_name, phone: r.phone, fulfilment: r.fulfilment,
    address: r.address, remarks: r.remarks, items, subtotal: r.subtotal, deliveryFee: r.delivery_fee, total: r.total,
    paymentMethod: r.payment_method, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at,
  };
}

export function getOrder(db: DB, idOrRef: number | string): Order | undefined {
  const col = typeof idOrRef === 'number' ? 'id' : 'ref';
  const r = db.prepare(`SELECT * FROM orders WHERE ${col} = ?`).get(idOrRef) as OrderRow | undefined;
  return r && toOrder(db, r);
}

export function getOrderByClientRef(db: DB, clientRef: string): Order | undefined {
  const r = db.prepare('SELECT * FROM orders WHERE client_ref = ?').get(clientRef) as OrderRow | undefined;
  return r && toOrder(db, r);
}

export function listOrders(db: DB, f: { status?: OrderStatus; customerId?: number } = {}): Order[] {
  const where: string[] = [];
  const args: unknown[] = [];
  if (f.status) { where.push('status = ?'); args.push(f.status); }
  if (f.customerId) { where.push('customer_id = ?'); args.push(f.customerId); }
  const sql = `SELECT * FROM orders ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC, id DESC`;
  return (db.prepare(sql).all(...args) as OrderRow[]).map((r) => toOrder(db, r));
}

export interface NewOrder {
  clientRef: string | null; customerName: string; phone: string; fulfilment: Fulfilment; address: string | null;
  remarks: string | null; items: OrderItem[]; subtotal: number; deliveryFee: number; total: number; paymentMethod: string;
}

export function insertOrder(db: DB, o: NewOrder): Order {
  return db.transaction(() => {
    const customerId = upsertCustomer(db, o.customerName, o.phone);
    const ref = uniqueRef(db, 'orders', 'JO');
    const info = db.prepare(`INSERT INTO orders (ref, client_ref, customer_id, customer_name, phone, fulfilment, address, remarks, subtotal, delivery_fee, total, payment_method)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      ref, o.clientRef, customerId, o.customerName, o.phone, o.fulfilment, o.address, o.remarks, o.subtotal, o.deliveryFee, o.total, o.paymentMethod,
    );
    const ins = db.prepare('INSERT INTO order_items (order_id, product_id, name, size, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const i of o.items) ins.run(info.lastInsertRowid, i.productId, i.name, i.size, i.unitPrice, i.quantity, i.lineTotal);
    return getOrder(db, ref)!;
  })();
}

export function updateOrderStatus(db: DB, id: number, status: OrderStatus): Order | undefined {
  db.prepare(`UPDATE orders SET status = ?, updated_at = ${NOW} WHERE id = ?`).run(status, id);
  return getOrder(db, id);
}

// ---------- Dashboard ----------

export function dashboardStats(db: DB) {
  const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
  const recentAppointments = (db.prepare('SELECT * FROM appointments ORDER BY created_at DESC, id DESC LIMIT 8').all() as AppointmentRow[]).map(toAppointment);
  const recentOrders = (db.prepare('SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 8').all() as OrderRow[]).map((r) => toOrder(db, r));
  const activity = [
    ...recentAppointments.map((a) => ({
      kind: 'appointment' as const, id: a.id, ref: a.ref, at: a.updatedAt, status: a.status as string,
      title: `${a.customerName} · ${a.treatmentName}`, detail: `${a.date} ${a.time}`,
    })),
    ...recentOrders.map((o) => ({
      kind: 'order' as const, id: o.id, ref: o.ref, at: o.updatedAt, status: o.status as string,
      title: `${o.customerName} · ${o.items.reduce((s, i) => s + i.quantity, 0)} item(s)`, detail: o.fulfilment === 'delivery' ? 'Delivery' : 'Store pickup',
    })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10);
  return {
    totalAppointments: n('SELECT COUNT(*) AS n FROM appointments'),
    pendingAppointments: n("SELECT COUNT(*) AS n FROM appointments WHERE status = 'pending'"),
    confirmedAppointments: n("SELECT COUNT(*) AS n FROM appointments WHERE status = 'confirmed'"),
    totalOrders: n('SELECT COUNT(*) AS n FROM orders'),
    pendingOrders: n("SELECT COUNT(*) AS n FROM orders WHERE status = 'pending'"),
    activity,
  };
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
  const r = db.prepare('SELECT expires_at FROM admin_sessions WHERE token = ?').get(token) as { expires_at: number } | undefined;
  return !!r && r.expires_at > Date.now();
}

export function deleteSession(db: DB, token: string) {
  db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
}

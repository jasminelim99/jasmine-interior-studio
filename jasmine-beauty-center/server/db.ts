// Data layer: PostgreSQL (Neon in production, any Postgres locally).
import pg from 'pg';
import crypto from 'node:crypto';
import {
  TREATMENT_CATEGORIES, overlaps, normalisePhone, type PriceType,
  type Appointment, type AppointmentStatus, type Customer, type Fulfilment, type Order, type OrderItem,
  type OrderStatus, type Product, type ProductCategorySlug, type Settings, type Treatment, type TreatmentCategorySlug,
} from '../shared/types.js';
import { DEFAULT_SETTINGS, SEED_PRODUCTS, SEED_TREATMENTS } from './catalog.js';

// Return BIGINT (COUNT, SUM) as numbers; values here are small.
pg.types.setTypeParser(20, (v) => Number(v));

/** A connection to the database, or one transaction on it. */
export interface DB {
  q<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  one<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;
  /** Run fn in a transaction (or inside the current one). Rolls back if fn throws. */
  tx<T>(fn: (db: DB) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** Write SQL with `?` placeholders; they become $1, $2, … */
const toPg = (sql: string) => {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
};

type Queryable = pg.Pool | pg.PoolClient;

function wrap(conn: Queryable, inTx: boolean, pool: pg.Pool): DB {
  const db: DB = {
    async q(sql, params = []) {
      return (await conn.query(toPg(sql), params)).rows as never;
    },
    async one(sql, params = []) {
      return (await db.q(sql, params))[0] as never;
    },
    async tx(fn) {
      if (inTx) return fn(db);
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(wrap(client, true, pool));
        await client.query('COMMIT');
        return result;
      } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
    async close() {
      await pool.end();
    },
  };
  return db;
}

/** The connection string: DATABASE_URL (set by the Neon integration on Vercel), or POSTGRES_URL. */
export function databaseUrl(): string {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
  if (!url) throw new Error('DATABASE_URL is not set. Add your Neon connection string (see README).');
  return url;
}

/** Open a pool, create the tables and add the catalogue if the database is new. */
export async function openDb(url = databaseUrl(), opts: { max?: number } = {}): Promise<DB> {
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const pool = new pg.Pool({
    connectionString: url,
    max: opts.max ?? (process.env.VERCEL ? 3 : 10),
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 15_000, // Neon's free compute can take a few seconds to wake up
    ssl: local || /sslmode=disable/.test(url) ? undefined : { rejectUnauthorized: true },
  });
  pool.on('error', (e) => console.error('[jasmine] database connection error', e.message));
  const db = wrap(pool, false, pool);
  await init(db);
  return db;
}

let shared: Promise<DB> | undefined;
/** One pool per server instance (and per Vercel function instance). */
export function getDb(): Promise<DB> {
  shared ??= openDb().catch((e) => {
    shared = undefined; // try again on the next request
    throw e;
  });
  return shared;
}

async function init(db: DB) {
  await db.tx(async (t) => {
    // Several Vercel instances may start at once: only one sets up the database.
    await t.q('SELECT pg_advisory_xact_lock(712001)');
    await migrate(t);
    const counts = await t.one<{ t: number; p: number }>('SELECT (SELECT COUNT(*) FROM treatments) AS t, (SELECT COUNT(*) FROM products) AS p');
    if (counts!.t === 0 && counts!.p === 0) await seedCatalogue(t);
    else await upgradeCatalogue(t);
  });
}

const KNOWN_CATEGORIES = TREATMENT_CATEGORIES.map((c) => `'${c.slug}'`).join(',');

/** Treatments in retired categories (e.g. Hair Removal, Lash) are switched off and hidden. */
async function upgradeCatalogue(db: DB) {
  await db.q(`UPDATE treatments SET active = 0, featured = 0 WHERE category NOT IN (${KNOWN_CATEGORIES}) AND (active = 1 OR featured = 1)`);
}

const NOW = `to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

async function migrate(db: DB) {
  await db.q(`
    CREATE TABLE IF NOT EXISTS treatments (
      id SERIAL PRIMARY KEY,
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
      id SERIAL PRIMARY KEY,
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
      id SERIAL PRIMARY KEY,
      phone TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT ${NOW},
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE TABLE IF NOT EXISTS appointments (
      id SERIAL PRIMARY KEY,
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
    CREATE INDEX IF NOT EXISTS idx_appt_customer ON appointments(customer_id);
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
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
    CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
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
      expires_at BIGINT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS login_attempts (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at BIGINT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS uploads (
      name TEXT PRIMARY KEY,
      mime TEXT NOT NULL,
      data BYTEA NOT NULL,
      created_at TEXT NOT NULL DEFAULT ${NOW}
    );
  `);
}

// ---------- Slugs ----------

export function slugify(name: string): string {
  return name.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
}

async function uniqueSlug(db: DB, table: 'treatments' | 'products', base: string, excludeId?: number): Promise<string> {
  let slug = base;
  for (let i = 2; ; i++) {
    const row = await db.one<{ id: number }>(`SELECT id FROM ${table} WHERE slug = ?`, [slug]);
    if (!row || row.id === excludeId) return slug;
    slug = `${base}-${i}`;
  }
}

// ---------- Seed and reset ----------

/** Add the 13 treatments and 8 demo products. With reset, everything is cleared first. */
export async function seedCatalogue(db: DB, reset = false) {
  await db.tx(async (t) => {
    if (reset) {
      await t.q('TRUNCATE order_items, orders, appointments, customers, treatments, products, settings, admin_sessions, login_attempts, uploads RESTART IDENTITY CASCADE');
    }
    for (const [i, x] of SEED_TREATMENTS.entries()) await createTreatment(t, { ...x, active: true }, i);
    for (const [i, x] of SEED_PRODUCTS.entries()) await createProduct(t, { ...x, active: true }, i);
  });
}

/** Remove all bookings, orders and customers. The catalogue, settings and photos stay. */
export async function clearActivity(db: DB) {
  await db.q('TRUNCATE order_items, orders, appointments, customers RESTART IDENTITY CASCADE');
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

export async function listTreatments(db: DB, opts: { includeInactive?: boolean; category?: string } = {}): Promise<Treatment[]> {
  const where: string[] = [`category IN (${KNOWN_CATEGORIES})`]; // retired categories are never listed
  const args: unknown[] = [];
  if (!opts.includeInactive) where.push('active = 1');
  if (opts.category) { where.push('category = ?'); args.push(opts.category); }
  return (await db.q<TreatmentRow>(`SELECT * FROM treatments WHERE ${where.join(' AND ')} ORDER BY sort_order, id`, args)).map(toTreatment);
}

const idOrKey = (v: number | string, key: string) => (typeof v === 'number' ? (Number.isSafeInteger(v) && v > 0 && v < 2 ** 31 ? 'id' : null) : key);

export async function getTreatment(db: DB, idOrSlug: number | string): Promise<Treatment | undefined> {
  const col = idOrKey(idOrSlug, 'slug');
  if (!col) return undefined;
  const r = await db.one<TreatmentRow>(`SELECT * FROM treatments WHERE ${col} = ?`, [idOrSlug]);
  return r && toTreatment(r);
}

export async function createTreatment(db: DB, t: TreatmentInput, sortOrder?: number): Promise<Treatment> {
  const order = sortOrder ?? (await db.one<{ n: number }>('SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM treatments'))!.n;
  const row = await db.one<{ id: number }>(`INSERT INTO treatments (slug, name, category, description, suitable_for, benefits, duration, show_duration, price, price_type, image, active, featured, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`, [
    await uniqueSlug(db, 'treatments', slugify(t.name)), t.name, t.category, t.description, t.suitableFor, JSON.stringify(t.benefits),
    t.duration, t.showDuration ? 1 : 0, t.price, t.priceType, t.image, t.active ? 1 : 0, t.featured ? 1 : 0, order,
  ]);
  return (await getTreatment(db, row!.id))!;
}

export async function updateTreatment(db: DB, id: number, patch: Partial<TreatmentInput>): Promise<Treatment | undefined> {
  const cur = await getTreatment(db, id);
  if (!cur) return undefined;
  const t = { ...cur, ...patch };
  const slug = patch.name && patch.name !== cur.name ? await uniqueSlug(db, 'treatments', slugify(t.name), id) : cur.slug;
  await db.q(`UPDATE treatments SET slug=?, name=?, category=?, description=?, suitable_for=?, benefits=?, duration=?, show_duration=?, price=?, price_type=?, image=?, active=?, featured=?, updated_at=${NOW} WHERE id=?`,
    [slug, t.name, t.category, t.description, t.suitableFor, JSON.stringify(t.benefits), t.duration, t.showDuration ? 1 : 0, t.price, t.priceType, t.image, t.active ? 1 : 0, t.featured ? 1 : 0, id]);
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

export async function listProducts(db: DB, opts: { includeInactive?: boolean; category?: string } = {}): Promise<Product[]> {
  const where: string[] = [];
  const args: unknown[] = [];
  if (!opts.includeInactive) where.push('active = 1');
  if (opts.category) { where.push('category = ?'); args.push(opts.category); }
  const sql = `SELECT * FROM products ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY sort_order, id`;
  return (await db.q<ProductRow>(sql, args)).map(toProduct);
}

export async function getProduct(db: DB, idOrSlug: number | string): Promise<Product | undefined> {
  const col = idOrKey(idOrSlug, 'slug');
  if (!col) return undefined;
  const r = await db.one<ProductRow>(`SELECT * FROM products WHERE ${col} = ?`, [idOrSlug]);
  return r && toProduct(r);
}

export async function createProduct(db: DB, p: ProductInput, sortOrder?: number): Promise<Product> {
  const order = sortOrder ?? (await db.one<{ n: number }>('SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM products'))!.n;
  const row = await db.one<{ id: number }>(`INSERT INTO products (slug, name, category, description, benefits, size, price, image, available, active, featured, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`, [
    await uniqueSlug(db, 'products', slugify(p.name)), p.name, p.category, p.description, JSON.stringify(p.benefits), p.size,
    p.price, p.image, p.available ? 1 : 0, p.active ? 1 : 0, p.featured ? 1 : 0, order,
  ]);
  return (await getProduct(db, row!.id))!;
}

export async function updateProduct(db: DB, id: number, patch: Partial<ProductInput>): Promise<Product | undefined> {
  const cur = await getProduct(db, id);
  if (!cur) return undefined;
  const p = { ...cur, ...patch };
  const slug = patch.name && patch.name !== cur.name ? await uniqueSlug(db, 'products', slugify(p.name), id) : cur.slug;
  await db.q(`UPDATE products SET slug=?, name=?, category=?, description=?, benefits=?, size=?, price=?, image=?, available=?, active=?, featured=?, updated_at=${NOW} WHERE id=?`,
    [slug, p.name, p.category, p.description, JSON.stringify(p.benefits), p.size, p.price, p.image, p.available ? 1 : 0, p.active ? 1 : 0, p.featured ? 1 : 0, id]);
  return getProduct(db, id);
}

// ---------- Settings ----------

export async function getSettings(db: DB): Promise<Settings> {
  const r = await db.one<{ value: string }>("SELECT value FROM settings WHERE key = 'site'");
  if (!r) return structuredClone(DEFAULT_SETTINGS);
  const saved = JSON.parse(r.value) as Partial<Settings>;
  return { ...structuredClone(DEFAULT_SETTINGS), ...saved, business: { ...DEFAULT_SETTINGS.business, ...saved.business } };
}

export async function saveSettings(db: DB, s: Settings): Promise<Settings> {
  await db.q("INSERT INTO settings (key, value) VALUES ('site', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value", [JSON.stringify(s)]);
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

async function uniqueRef(db: DB, table: 'appointments' | 'orders', prefix: string): Promise<string> {
  for (;;) {
    const ref = randomRef(prefix);
    if (!(await db.one(`SELECT 1 FROM ${table} WHERE ref = ?`, [ref]))) return ref;
  }
}

// ---------- Customers ----------

export async function upsertCustomer(db: DB, name: string, phone: string): Promise<number> {
  const row = await db.one<{ id: number }>(
    `INSERT INTO customers (phone, name) VALUES (?, ?) ON CONFLICT (phone) DO UPDATE SET name = excluded.name, updated_at = ${NOW} RETURNING id`,
    [normalisePhone(phone), name],
  );
  return row!.id;
}

interface CustomerRow { id: number; name: string; phone: string; created_at: string; appointment_count: number; order_count: number; last_activity: string | null }

const CUSTOMER_SQL = `
  SELECT * FROM (
    SELECT c.id, c.name, c.phone, c.created_at,
      (SELECT COUNT(*) FROM appointments a WHERE a.customer_id = c.id) AS appointment_count,
      (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id) AS order_count,
      NULLIF(GREATEST(COALESCE((SELECT MAX(created_at) FROM appointments a WHERE a.customer_id = c.id), ''),
                      COALESCE((SELECT MAX(created_at) FROM orders o WHERE o.customer_id = c.id), '')), '') AS last_activity
    FROM customers c
  ) x`;

const toCustomer = (r: CustomerRow): Customer => ({
  id: r.id, name: r.name, phone: r.phone, createdAt: r.created_at,
  appointmentCount: r.appointment_count, orderCount: r.order_count, lastActivity: r.last_activity || null,
});

export async function listCustomers(db: DB, q?: string): Promise<Customer[]> {
  const rows = q
    ? await db.q<CustomerRow>(`${CUSTOMER_SQL} WHERE name ILIKE ? OR phone LIKE ? ORDER BY last_activity DESC NULLS LAST, id DESC`, [`%${q}%`, `%${normalisePhone(q) || q}%`])
    : await db.q<CustomerRow>(`${CUSTOMER_SQL} ORDER BY last_activity DESC NULLS LAST, id DESC`);
  return rows.map(toCustomer);
}

export async function getCustomer(db: DB, id: number): Promise<Customer | undefined> {
  if (!idOrKey(id, '')) return undefined;
  const r = await db.one<CustomerRow>(`${CUSTOMER_SQL} WHERE id = ?`, [id]);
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

export async function getAppointment(db: DB, idOrRef: number | string): Promise<Appointment | undefined> {
  const col = idOrKey(idOrRef, 'ref');
  if (!col) return undefined;
  const r = await db.one<AppointmentRow>(`SELECT * FROM appointments WHERE ${col} = ?`, [idOrRef]);
  return r && toAppointment(r);
}

export async function getAppointmentByClientRef(db: DB, clientRef: string): Promise<Appointment | undefined> {
  const r = await db.one<AppointmentRow>('SELECT * FROM appointments WHERE client_ref = ?', [clientRef]);
  return r && toAppointment(r);
}

export async function listAppointments(db: DB, f: { status?: AppointmentStatus; date?: string; from?: string; customerId?: number } = {}): Promise<Appointment[]> {
  const where: string[] = [];
  const args: unknown[] = [];
  if (f.status) { where.push('status = ?'); args.push(f.status); }
  if (f.date) { where.push('date = ?'); args.push(f.date); }
  if (f.from) { where.push('date >= ?'); args.push(f.from); }
  if (f.customerId) { where.push('customer_id = ?'); args.push(f.customerId); }
  const sql = `SELECT * FROM appointments ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY date, time, id`;
  return (await db.q<AppointmentRow>(sql, args)).map(toAppointment);
}

export async function confirmedOnDate(db: DB, date: string): Promise<{ id: number; time: string; duration: number }[]> {
  return db.q("SELECT id, time, duration FROM appointments WHERE date = ? AND status = 'confirmed'", [date]);
}

/** A confirmed appointment on the same date whose time overlaps, if any. */
export async function findConfirmedConflict(db: DB, date: string, time: string, duration: number, excludeId?: number) {
  return (await confirmedOnDate(db, date)).find((a) => a.id !== excludeId && overlaps(a.time, a.duration, time, duration));
}

/** Serialise bookings and approvals for one date until the transaction ends (prevents double-booking). */
export async function lockDate(db: DB, date: string) {
  await db.q("SELECT pg_advisory_xact_lock(712002, hashtext(?))", [date]);
}

export interface NewAppointment {
  clientRef: string | null; customerName: string; phone: string; treatmentId: number; treatmentName: string;
  duration: number; price: number; priceType: PriceType; date: string; time: string; remarks: string | null;
}

export async function insertAppointment(db: DB, a: NewAppointment): Promise<Appointment> {
  return db.tx(async (t) => {
    const customerId = await upsertCustomer(t, a.customerName, a.phone);
    const ref = await uniqueRef(t, 'appointments', 'JB');
    await t.q(`INSERT INTO appointments (ref, client_ref, customer_id, customer_name, phone, treatment_id, treatment_name, duration, price, price_type, date, time, remarks)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      ref, a.clientRef, customerId, a.customerName, a.phone, a.treatmentId, a.treatmentName, a.duration, a.price, a.priceType, a.date, a.time, a.remarks,
    ]);
    return (await getAppointment(t, ref))!;
  });
}

export async function updateAppointmentStatus(db: DB, id: number, status: AppointmentStatus, adminNote?: string | null): Promise<Appointment | undefined> {
  if (adminNote !== undefined) {
    await db.q(`UPDATE appointments SET status = ?, admin_note = ?, updated_at = ${NOW} WHERE id = ?`, [status, adminNote, id]);
  } else {
    await db.q(`UPDATE appointments SET status = ?, updated_at = ${NOW} WHERE id = ?`, [status, id]);
  }
  return getAppointment(db, id);
}

// ---------- Orders ----------

interface OrderRow {
  id: number; ref: string; customer_id: number; customer_name: string; phone: string; fulfilment: Fulfilment;
  address: string | null; remarks: string | null; subtotal: number; delivery_fee: number; total: number;
  payment_method: string; status: OrderStatus; created_at: string; updated_at: string;
}
interface ItemRow { order_id: number; product_id: number; name: string; size: string; unit_price: number; quantity: number; line_total: number }

/** Turn order rows into orders, loading all their items in one query. */
async function toOrders(db: DB, rows: OrderRow[]): Promise<Order[]> {
  if (!rows.length) return [];
  const items = await db.q<ItemRow>('SELECT * FROM order_items WHERE order_id = ANY(?::int[]) ORDER BY id', [rows.map((r) => r.id)]);
  return rows.map((r) => ({
    id: r.id, ref: r.ref, customerId: r.customer_id, customerName: r.customer_name, phone: r.phone, fulfilment: r.fulfilment,
    address: r.address, remarks: r.remarks,
    items: items.filter((i) => i.order_id === r.id).map((i) => ({
      productId: i.product_id, name: i.name, size: i.size, unitPrice: i.unit_price, quantity: i.quantity, lineTotal: i.line_total,
    })),
    subtotal: r.subtotal, deliveryFee: r.delivery_fee, total: r.total,
    paymentMethod: r.payment_method, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at,
  }));
}

export async function getOrder(db: DB, idOrRef: number | string): Promise<Order | undefined> {
  const col = idOrKey(idOrRef, 'ref');
  if (!col) return undefined;
  const r = await db.one<OrderRow>(`SELECT * FROM orders WHERE ${col} = ?`, [idOrRef]);
  return r && (await toOrders(db, [r]))[0];
}

export async function getOrderByClientRef(db: DB, clientRef: string): Promise<Order | undefined> {
  const r = await db.one<OrderRow>('SELECT * FROM orders WHERE client_ref = ?', [clientRef]);
  return r && (await toOrders(db, [r]))[0];
}

export async function listOrders(db: DB, f: { status?: OrderStatus; customerId?: number } = {}): Promise<Order[]> {
  const where: string[] = [];
  const args: unknown[] = [];
  if (f.status) { where.push('status = ?'); args.push(f.status); }
  if (f.customerId) { where.push('customer_id = ?'); args.push(f.customerId); }
  const sql = `SELECT * FROM orders ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC, id DESC`;
  return toOrders(db, await db.q<OrderRow>(sql, args));
}

export interface NewOrder {
  clientRef: string | null; customerName: string; phone: string; fulfilment: Fulfilment; address: string | null;
  remarks: string | null; items: OrderItem[]; subtotal: number; deliveryFee: number; total: number; paymentMethod: string;
}

export async function insertOrder(db: DB, o: NewOrder): Promise<Order> {
  return db.tx(async (t) => {
    const customerId = await upsertCustomer(t, o.customerName, o.phone);
    const ref = await uniqueRef(t, 'orders', 'JO');
    const row = await t.one<{ id: number }>(`INSERT INTO orders (ref, client_ref, customer_id, customer_name, phone, fulfilment, address, remarks, subtotal, delivery_fee, total, payment_method)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`, [
      ref, o.clientRef, customerId, o.customerName, o.phone, o.fulfilment, o.address, o.remarks, o.subtotal, o.deliveryFee, o.total, o.paymentMethod,
    ]);
    for (const i of o.items) {
      await t.q('INSERT INTO order_items (order_id, product_id, name, size, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [row!.id, i.productId, i.name, i.size, i.unitPrice, i.quantity, i.lineTotal]);
    }
    return (await getOrder(t, ref))!;
  });
}

export async function updateOrderStatus(db: DB, id: number, status: OrderStatus): Promise<Order | undefined> {
  if (!idOrKey(id, '')) return undefined;
  await db.q(`UPDATE orders SET status = ?, updated_at = ${NOW} WHERE id = ?`, [status, id]);
  return getOrder(db, id);
}

// ---------- Dashboard ----------

export async function dashboardStats(db: DB) {
  const [counts, recentAppointments, recentOrders] = await Promise.all([
    db.one<Record<string, number>>(`SELECT
      (SELECT COUNT(*) FROM appointments) AS total_appointments,
      (SELECT COUNT(*) FROM appointments WHERE status = 'pending') AS pending_appointments,
      (SELECT COUNT(*) FROM appointments WHERE status = 'confirmed') AS confirmed_appointments,
      (SELECT COUNT(*) FROM orders) AS total_orders,
      (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS pending_orders`),
    db.q<AppointmentRow>('SELECT * FROM appointments ORDER BY created_at DESC, id DESC LIMIT 8').then((r) => r.map(toAppointment)),
    db.q<OrderRow>('SELECT * FROM orders ORDER BY created_at DESC, id DESC LIMIT 8').then((r) => toOrders(db, r)),
  ]);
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
    totalAppointments: counts!.total_appointments,
    pendingAppointments: counts!.pending_appointments,
    confirmedAppointments: counts!.confirmed_appointments,
    totalOrders: counts!.total_orders,
    pendingOrders: counts!.pending_orders,
    activity,
  };
}

// ---------- Admin sessions and sign-in limits ----------

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export async function createSession(db: DB): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  await db.q('DELETE FROM admin_sessions WHERE expires_at < ?', [Date.now()]);
  await db.q('INSERT INTO admin_sessions (token, expires_at) VALUES (?, ?)', [token, Date.now() + SESSION_TTL_MS]);
  return token;
}

export async function isValidSession(db: DB, token: string): Promise<boolean> {
  const r = await db.one<{ expires_at: number }>('SELECT expires_at FROM admin_sessions WHERE token = ?', [token]);
  return !!r && Number(r.expires_at) > Date.now();
}

export async function deleteSession(db: DB, token: string) {
  await db.q('DELETE FROM admin_sessions WHERE token = ?', [token]);
}

const LOGIN_WINDOW_MS = 15 * 60 * 1000;

/** Failed sign-ins for this key in the current window. */
export async function loginFailures(db: DB, key: string): Promise<number> {
  const r = await db.one<{ count: number; reset_at: number }>('SELECT count, reset_at FROM login_attempts WHERE key = ?', [key]);
  return r && Number(r.reset_at) > Date.now() ? r.count : 0;
}

export async function recordLoginFailure(db: DB, key: string) {
  const t = Date.now();
  await db.q(`INSERT INTO login_attempts (key, count, reset_at) VALUES (?, 1, ?)
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN login_attempts.reset_at > ? THEN login_attempts.count + 1 ELSE 1 END,
      reset_at = CASE WHEN login_attempts.reset_at > ? THEN login_attempts.reset_at ELSE excluded.reset_at END`,
  [key, t + LOGIN_WINDOW_MS, t, t]);
}

export async function clearLoginFailures(db: DB, key: string) {
  await db.q('DELETE FROM login_attempts WHERE key = ? OR reset_at < ?', [key, Date.now()]);
}

// ---------- Uploaded images ----------

export async function saveUpload(db: DB, name: string, mime: string, data: Buffer) {
  await db.q('INSERT INTO uploads (name, mime, data) VALUES (?, ?, ?)', [name, mime, data]);
}

export async function getUpload(db: DB, name: string): Promise<{ mime: string; data: Buffer } | undefined> {
  return db.one('SELECT mime, data FROM uploads WHERE name = ?', [name]);
}

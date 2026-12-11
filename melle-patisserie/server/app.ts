import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  CATEGORIES, DELIVERY_FEE, MAX_QTY_PER_LINE, ORDER_STATUSES, isValidPhone, unitPriceFor,
  type OptionGroup, type OrderItem, type OrderStatus, type SelectedOptions,
} from '../shared/types.js';
import * as store from './db.js';
import type { DB } from './db.js';

export interface AppOptions {
  db: DB;
  adminPassword: string;
  uploadDir: string;
  staticDir?: string;
}

class HttpError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

const categorySlugs = new Set(CATEGORIES.map((c) => c.slug));
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export function createApp(opts: AppOptions) {
  const { db } = opts;
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '6mb' }));

  fs.mkdirSync(opts.uploadDir, { recursive: true });
  app.use('/uploads', express.static(opts.uploadDir, { maxAge: '7d' }));

  // ---------------- Public API ----------------

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.get('/api/categories', (_req, res) => res.json(CATEGORIES));

  app.get('/api/products', (req, res) => {
    const category = str(req.query.category);
    if (category && !categorySlugs.has(category as never)) throw new HttpError(400, 'Unknown category');
    res.json(store.listProducts(db, category || undefined));
  });

  app.get('/api/products/:slug', (req, res) => {
    const p = store.getProductBySlug(db, req.params.slug);
    if (!p) throw new HttpError(404, 'This dessert could not be found.');
    res.json(p);
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body ?? {};
    const fields: Record<string, string> = {};

    const customerName = str(body.customerName);
    const phone = str(body.phone);
    const orderType = body.orderType;
    const address = str(body.address);
    const instructions = str(body.instructions);

    if (customerName.length < 2) fields.customerName = 'Please enter your name.';
    else if (customerName.length > 80) fields.customerName = 'Name is too long.';
    if (!phone) fields.phone = 'Please enter your phone number.';
    else if (!isValidPhone(phone)) fields.phone = 'Please enter a valid phone number, e.g. 012-345 6789.';
    if (orderType !== 'pickup' && orderType !== 'delivery') fields.orderType = 'Please choose pickup or delivery.';
    if (orderType === 'delivery') {
      if (address.length < 10) fields.address = 'Please enter your full delivery address.';
      else if (address.length > 300) fields.address = 'Address is too long.';
    }
    if (instructions.length > 500) fields.instructions = 'Please keep instructions under 500 characters.';

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) throw new HttpError(400, 'Your cart is empty.');
    if (rawItems.length > 50) throw new HttpError(400, 'Too many items in one order.');
    if (Object.keys(fields).length) throw new HttpError(400, 'Please check the highlighted fields.', fields);

    const items: OrderItem[] = [];
    const unavailable: string[] = [];
    for (const raw of rawItems) {
      const productId = Number(raw?.productId);
      const quantity = Number(raw?.quantity);
      if (!Number.isInteger(productId)) throw new HttpError(400, 'Invalid product in cart.');
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_LINE) {
        throw new HttpError(400, `Quantities must be between 1 and ${MAX_QTY_PER_LINE}.`);
      }
      const product = store.getProductById(db, productId);
      if (!product) throw new HttpError(400, 'An item in your cart is no longer on the menu. Please remove it and try again.');
      if (!product.available) { unavailable.push(product.name); continue; }

      const options = normaliseOptions(product.options, raw?.options);
      const unitPrice = unitPriceFor(product, options);
      items.push({ productId, name: product.name, options, unitPrice, quantity, lineTotal: unitPrice * quantity });
    }
    if (unavailable.length) {
      throw new HttpError(409, `Sorry, ${unavailable.join(', ')} ${unavailable.length > 1 ? 'are' : 'is'} sold out. Please remove ${unavailable.length > 1 ? 'them' : 'it'} from your cart.`);
    }

    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    const deliveryFee = orderType === 'delivery' ? DELIVERY_FEE : 0;
    const order = store.insertOrder(db, {
      customerName, phone, orderType,
      address: orderType === 'delivery' ? address : null,
      instructions: instructions || null,
      items, subtotal, deliveryFee, total: subtotal + deliveryFee,
    });
    res.status(201).json(order);
  });

  app.get('/api/orders/:orderNumber', (req, res) => {
    const order = store.getOrderByNumber(db, req.params.orderNumber.toUpperCase());
    if (!order) throw new HttpError(404, 'We could not find that order.');
    res.json(order);
  });

  // ---------------- Admin API ----------------

  const loginAttempts = new Map<string, { count: number; resetAt: number }>();
  const passwordDigest = sha256(opts.adminPassword);

  app.post('/api/admin/login', (req, res) => {
    const key = req.ip ?? 'unknown';
    const now = Date.now();
    const entry = loginAttempts.get(key);
    if (entry && entry.resetAt > now && entry.count >= 10) {
      throw new HttpError(429, 'Too many attempts. Please wait 15 minutes and try again.');
    }
    const ok = crypto.timingSafeEqual(sha256(str(req.body?.password)), passwordDigest);
    if (!ok) {
      const next = entry && entry.resetAt > now ? entry : { count: 0, resetAt: now + 15 * 60 * 1000 };
      next.count++;
      loginAttempts.set(key, next);
      throw new HttpError(401, 'Incorrect password.');
    }
    loginAttempts.delete(key);
    res.json({ token: store.createSession(db) });
  });

  const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
    const token = (req.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!token || !store.isValidSession(db, token)) throw new HttpError(401, 'Please sign in again.');
    next();
  };

  app.post('/api/admin/logout', requireAdmin, (req, res) => {
    store.deleteSession(db, (req.get('authorization') ?? '').replace(/^Bearer\s+/i, ''));
    res.json({ ok: true });
  });

  app.get('/api/admin/session', requireAdmin, (_req, res) => res.json({ ok: true }));

  app.get('/api/admin/orders', requireAdmin, (req, res) => {
    const status = str(req.query.status);
    if (status && !ORDER_STATUSES.includes(status as OrderStatus)) throw new HttpError(400, 'Unknown status');
    res.json(store.listOrders(db, (status || undefined) as OrderStatus | undefined));
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const status = req.body?.status;
    if (!ORDER_STATUSES.includes(status)) throw new HttpError(400, 'Unknown status');
    const order = store.updateOrderStatus(db, Number(req.params.id), status);
    if (!order) throw new HttpError(404, 'Order not found');
    res.json(order);
  });

  app.get('/api/admin/products', requireAdmin, (_req, res) => res.json(store.listProducts(db)));

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    res.status(201).json(store.createProduct(db, parseProductInput(req.body, false) as store.ProductInput));
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const p = store.updateProduct(db, Number(req.params.id), parseProductInput(req.body, true));
    if (!p) throw new HttpError(404, 'Product not found');
    res.json(p);
  });

  app.post('/api/admin/uploads', requireAdmin, (req, res) => {
    const m = /^data:(image\/(png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(str(req.body?.dataUrl));
    if (!m) throw new HttpError(400, 'Please upload a JPG, PNG or WebP image.');
    const buf = Buffer.from(m[3], 'base64');
    if (buf.length > 4 * 1024 * 1024) throw new HttpError(400, 'Image must be smaller than 4 MB.');
    const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
    const name = `${crypto.randomBytes(8).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(opts.uploadDir, name), buf);
    res.status(201).json({ url: `/uploads/${name}` });
  });

  app.use('/api', (_req, _res) => {
    throw new HttpError(404, 'Not found');
  });

  // ---------------- Static client (production) ----------------
  if (opts.staticDir && fs.existsSync(opts.staticDir)) {
    app.use(express.static(opts.staticDir, { maxAge: '1h', index: false }));
    app.get(/^\/(?!api|uploads).*/, (_req, res) => res.sendFile(path.join(opts.staticDir!, 'index.html')));
  }

  // ---------------- Errors ----------------
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message, fields: err.fields });
      return;
    }
    if (err instanceof SyntaxError && 'body' in (err as object)) {
      res.status(400).json({ error: 'Malformed request.' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
  });

  return app;
}

function sha256(s: string) {
  return crypto.createHash('sha256').update(s).digest();
}

/** Keep only valid choices; fall back to the first choice for anything missing. */
function normaliseOptions(groups: OptionGroup[], raw: unknown): SelectedOptions {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: SelectedOptions = {};
  for (const g of groups) {
    const wanted = input[g.name];
    const choice = g.choices.find((c) => c.label === wanted) ?? g.choices[0];
    if (wanted !== undefined && choice.label !== wanted) {
      throw new HttpError(400, `"${String(wanted)}" is not a valid ${g.name.toLowerCase()} option.`);
    }
    if (choice) out[g.name] = choice.label;
  }
  return out;
}

function parseProductInput(body: Record<string, unknown> | undefined, partial: boolean) {
  const b = body ?? {};
  const fields: Record<string, string> = {};
  const out: Partial<store.ProductInput> = {};
  const has = (k: string) => b[k] !== undefined;

  if (!partial || has('name')) {
    const name = str(b.name);
    if (name.length < 2 || name.length > 80) fields.name = 'Name must be 2–80 characters.';
    out.name = name;
  }
  if (!partial || has('category')) {
    if (!categorySlugs.has(b.category as never)) fields.category = 'Choose a category.';
    out.category = b.category as store.ProductInput['category'];
  }
  if (!partial || has('description')) {
    const d = str(b.description);
    if (d.length > 400) fields.description = 'Description must be under 400 characters.';
    out.description = d;
  }
  if (!partial || has('price')) {
    const price = Number(b.price);
    if (!Number.isInteger(price) || price < 0 || price > 10_000_00) fields.price = 'Enter a valid price.';
    out.price = price;
  }
  if (!partial || has('image')) {
    const image = str(b.image);
    if (!/^(\/(images|uploads)\/[\w.-]+|https:\/\/\S+)$/.test(image)) fields.image = 'Use an uploaded image or an https:// URL.';
    out.image = image;
  }
  if (has('available') || !partial) out.available = b.available !== false;
  if (has('featured') || !partial) out.featured = b.featured === true;
  if (!partial || has('options')) {
    const opts = b.options ?? [];
    if (!validOptions(opts)) fields.options = 'Options are not in a valid format.';
    out.options = opts as OptionGroup[];
  }
  if (Object.keys(fields).length) throw new HttpError(400, 'Please check the highlighted fields.', fields);
  return out;
}

function validOptions(v: unknown): v is OptionGroup[] {
  return (
    Array.isArray(v) && v.length <= 5 &&
    v.every(
      (g) =>
        g && typeof g.name === 'string' && g.name.trim().length > 0 &&
        Array.isArray(g.choices) && g.choices.length > 0 && g.choices.length <= 8 &&
        g.choices.every(
          (c: { label: unknown; priceDelta: unknown }) =>
            c && typeof c.label === 'string' && c.label.trim().length > 0 && Number.isInteger(c.priceDelta),
        ),
    )
  );
}

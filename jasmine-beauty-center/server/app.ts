import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  APPOINTMENT_STATUSES, DAY_NAMES, PRICE_TYPES, DELIVERY_FEE, MAX_QTY_PER_LINE, ORDER_STATUSES, PRODUCT_CATEGORIES, TREATMENT_CATEGORIES,
  addDays, dayOfWeek, firstName, generateSlots, isValidDate, isValidPhone, normalisePhone, nowAtCenter, overlaps, toMinutes,
  type Appointment, type AppointmentStatus, type Availability, type Order, type OrderItem, type OrderStatus,
  type PublicAppointment, type PublicOrder, type Settings, type SiteInfo, type Treatment,
} from '../shared/types.js';
import * as store from './db.js';
import type { DB } from './db.js';

export interface AppOptions {
  /** The database, or a function that opens it on the first request (used on Vercel). */
  db: DB | (() => Promise<DB>);
  adminPassword: string;
  staticDir?: string;
  /** Behind Vercel's proxy the visitor's address comes from X-Forwarded-For. */
  trustProxy?: boolean;
  /** If set, every API request answers 500 with this message (e.g. a missing setting). */
  configError?: string;
  now?: () => Date; // injectable clock for tests
}

export class HttpError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const treatmentSlugs = new Set<string>(TREATMENT_CATEGORIES.map((c) => c.slug));
const productSlugs = new Set<string>(PRODUCT_CATEGORIES.map((c) => c.slug));
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const IMAGE_RE = /^(\/(images|uploads)\/[\w.-]+|https:\/\/\S+)$/;
const UPLOAD_NAME_RE = /^[a-f0-9]{16}\.(jpg|png|webp)$/;
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // Vercel accepts request bodies up to 4.5 MB

export async function computeAvailability(db: DB, treatment: Treatment, date: string, now: Date): Promise<Availability> {
  const s = await store.getSettings(db);
  const at = nowAtCenter(now);
  const closed = (closedReason: string): Availability => ({ date, closedReason, slots: [] });

  if (date < at.date) return closed('This date has already passed.');
  if (date > addDays(at.date, s.bookingWindowDays)) return closed(`Bookings open up to ${s.bookingWindowDays} days ahead.`);
  if (s.unavailableDates.includes(date)) return closed('We are closed on this date.');
  const day = s.hours[dayOfWeek(date)];
  if (day.closed) return closed(`We are closed on ${DAY_NAMES[dayOfWeek(date)]}s.`);

  const confirmed = await store.confirmedOnDate(db, date);
  const slots = generateSlots(day, s.slotInterval, treatment.duration)
    .filter((t) => date !== at.date || toMinutes(t) >= at.minutes + s.minNoticeMinutes)
    .map((time) => ({ time, available: !confirmed.some((c) => overlaps(c.time, c.duration, time, treatment.duration)) }));
  return { date, closedReason: slots.length ? null : 'No times are left on this date.', slots };
}

const publicAppointment = (a: Appointment): PublicAppointment => ({
  ref: a.ref, firstName: firstName(a.customerName), treatmentName: a.treatmentName, duration: a.duration, price: a.price, priceType: a.priceType,
  date: a.date, time: a.time, status: a.status, createdAt: a.createdAt,
});

const publicOrder = (o: Order): PublicOrder => {
  const { id: _id, customerId: _c, customerName, phone: _p, address: _a, ...rest } = o;
  return { ...rest, firstName: firstName(customerName) };
};

export function createApp(opts: AppOptions) {
  const now = opts.now ?? (() => new Date());
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', opts.trustProxy ? true : 'loopback');
  app.use(express.json({ limit: '4.5mb' }));
  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Connect on the first request that needs the database.
  let db!: DB;
  const openDb = typeof opts.db === 'function' ? opts.db : null;
  if (!openDb) db = opts.db as DB;
  const needDb = async (_req: Request, _res: Response, next: NextFunction) => {
    if (opts.configError) throw new HttpError(500, opts.configError);
    if (!db) db = await openDb!();
    next();
  };
  app.use('/api', needDb);
  app.use('/uploads', needDb);

  // Photos uploaded in the admin are kept in the database.
  app.get('/uploads/:name', async (req, res) => {
    const name = String(req.params.name);
    const file = UPLOAD_NAME_RE.test(name) ? await store.getUpload(db, name) : undefined;
    if (!file) throw new HttpError(404, 'Not found');
    res.set('Content-Type', file.mime);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(file.data);
  });

  // ---------------- Public API ----------------

  app.get('/api/health', async (_req, res) => res.json({ ok: true }));

  app.get('/api/site', async (_req, res) => {
    const s = await store.getSettings(db);
    const info: SiteInfo = {
      business: s.business, hours: s.hours, unavailableDates: s.unavailableDates,
      bookingWindowDays: s.bookingWindowDays, heroImage: s.heroImage, today: nowAtCenter(now()).date,
    };
    res.json(info);
  });

  app.get('/api/treatments', async (req, res) => {
    const category = str(req.query.category);
    if (category && !treatmentSlugs.has(category)) throw new HttpError(400, 'Unknown category');
    res.json(await store.listTreatments(db, { category: category || undefined }));
  });

  app.get('/api/treatments/:slug', async (req, res) => {
    const t = await store.getTreatment(db, req.params.slug);
    if (!t || !t.active) throw new HttpError(404, 'This treatment could not be found.');
    res.json(t);
  });

  app.get('/api/products', async (req, res) => {
    const category = str(req.query.category);
    if (category && !productSlugs.has(category)) throw new HttpError(400, 'Unknown category');
    res.json(await store.listProducts(db, { category: category || undefined }));
  });

  app.get('/api/availability', async (req, res) => {
    const treatment = await store.getTreatment(db, Number(req.query.treatmentId));
    const date = str(req.query.date);
    if (!treatment || !treatment.active) throw new HttpError(400, 'Please choose a treatment.');
    if (!isValidDate(date)) throw new HttpError(400, 'Please choose a valid date.');
    res.set('Cache-Control', 'no-store');
    res.json(await computeAvailability(db, treatment, date, now()));
  });

  app.post('/api/appointments', async (req, res) => {
    const b = req.body ?? {};
    const clientRef = str(b.clientRef).slice(0, 64) || null;
    if (clientRef) {
      const existing = await store.getAppointmentByClientRef(db, clientRef);
      if (existing) { res.status(200).json(publicAppointment(existing)); return; }
    }

    const fields: Record<string, string> = {};
    const customerName = str(b.customerName);
    const phone = str(b.phone);
    const remarks = str(b.remarks);
    const date = str(b.date);
    const time = str(b.time);
    const treatment = await store.getTreatment(db, Number(b.treatmentId));

    if (!treatment || !treatment.active) fields.treatmentId = 'Please choose a treatment.';
    if (!isValidDate(date)) fields.date = 'Please choose a date.';
    if (!TIME_RE.test(time)) fields.time = 'Please choose a time.';
    if (customerName.length < 2) fields.customerName = 'Please enter your name.';
    else if (customerName.length > 80) fields.customerName = 'Name is too long.';
    if (!phone) fields.phone = 'Please enter your phone number.';
    else if (!isValidPhone(phone)) fields.phone = 'Please enter a valid phone number, e.g. 012-345 6789.';
    if (remarks.length > 500) fields.remarks = 'Please keep remarks under 500 characters.';
    if (Object.keys(fields).length) throw new HttpError(400, 'Please check the highlighted fields.', fields);

    try {
      const appt = await db.tx(async (t) => {
        await store.lockDate(t, date); // one booking or approval per date at a time
        const availability = await computeAvailability(t, treatment!, date, now());
        if (availability.closedReason) throw new HttpError(409, availability.closedReason);
        const slot = availability.slots.find((s) => s.time === time);
        if (!slot) throw new HttpError(409, 'That time is not available. Please choose another time.');
        if (!slot.available) throw new HttpError(409, 'Sorry, that time has just been booked. Please choose another time.');

        const phoneKey = normalisePhone(phone);
        const duplicate = (await store.listAppointments(t, { date })).find(
          (a) => normalisePhone(a.phone) === phoneKey && a.time === time && (a.status === 'pending' || a.status === 'confirmed'),
        );
        if (duplicate) throw new HttpError(409, `You already have a request for this time (reference ${duplicate.ref}).`);

        return store.insertAppointment(t, {
          clientRef, customerName, phone, treatmentId: treatment!.id, treatmentName: treatment!.name,
          duration: treatment!.duration, price: treatment!.price, priceType: treatment!.priceType, date, time, remarks: remarks || null,
        });
      });
      res.status(201).json(publicAppointment(appt));
    } catch (e) {
      // The same form sent twice at the same moment: answer with the first one.
      const existing = clientRef && isUniqueViolation(e) ? await store.getAppointmentByClientRef(db, clientRef) : undefined;
      if (!existing) throw e;
      res.status(200).json(publicAppointment(existing));
    }
  });

  app.get('/api/appointments/:ref', async (req, res) => {
    const a = await store.getAppointment(db, req.params.ref.toUpperCase());
    if (!a) throw new HttpError(404, 'We could not find that appointment.');
    res.set('Cache-Control', 'no-store');
    res.json(publicAppointment(a));
  });

  app.post('/api/orders', async (req, res) => {
    const b = req.body ?? {};
    const clientRef = str(b.clientRef).slice(0, 64) || null;
    if (clientRef) {
      const existing = await store.getOrderByClientRef(db, clientRef);
      if (existing) { res.status(200).json(publicOrder(existing)); return; }
    }

    const fields: Record<string, string> = {};
    const customerName = str(b.customerName);
    const phone = str(b.phone);
    const fulfilment = b.fulfilment;
    const address = str(b.address);
    const remarks = str(b.remarks);

    if (customerName.length < 2) fields.customerName = 'Please enter your name.';
    else if (customerName.length > 80) fields.customerName = 'Name is too long.';
    if (!phone) fields.phone = 'Please enter your phone number.';
    else if (!isValidPhone(phone)) fields.phone = 'Please enter a valid phone number, e.g. 012-345 6789.';
    if (fulfilment !== 'pickup' && fulfilment !== 'delivery') fields.fulfilment = 'Please choose store pickup or delivery.';
    if (fulfilment === 'delivery') {
      if (address.length < 10) fields.address = 'Please enter your full delivery address.';
      else if (address.length > 300) fields.address = 'Address is too long.';
    }
    if (remarks.length > 500) fields.remarks = 'Please keep remarks under 500 characters.';

    const rawItems = Array.isArray(b.items) ? b.items : [];
    if (rawItems.length === 0) throw new HttpError(400, 'Your cart is empty.');
    if (rawItems.length > 50) throw new HttpError(400, 'Too many items in one order.');
    if (Object.keys(fields).length) throw new HttpError(400, 'Please check the highlighted fields.', fields);

    const items: OrderItem[] = [];
    const soldOut: string[] = [];
    const seen = new Set<number>();
    for (const raw of rawItems) {
      const productId = Number(raw?.productId);
      const quantity = Number(raw?.quantity);
      if (!Number.isInteger(productId) || seen.has(productId)) throw new HttpError(400, 'Invalid product in cart.');
      seen.add(productId);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_LINE) {
        throw new HttpError(400, `Quantities must be between 1 and ${MAX_QTY_PER_LINE}.`);
      }
      const product = await store.getProduct(db, productId);
      if (!product || !product.active) throw new HttpError(409, 'A product in your cart is no longer available. Please remove it and try again.');
      if (!product.available) { soldOut.push(product.name); continue; }
      items.push({ productId, name: product.name, size: product.size, unitPrice: product.price, quantity, lineTotal: product.price * quantity });
    }
    if (soldOut.length) {
      throw new HttpError(409, `Sorry, ${soldOut.join(', ')} ${soldOut.length > 1 ? 'are' : 'is'} sold out. Please remove ${soldOut.length > 1 ? 'them' : 'it'} from your cart.`);
    }

    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    const deliveryFee = fulfilment === 'delivery' ? DELIVERY_FEE : 0;
    try {
      const order = await store.insertOrder(db, {
        clientRef, customerName, phone, fulfilment, address: fulfilment === 'delivery' ? address : null,
        remarks: remarks || null, items, subtotal, deliveryFee, total: subtotal + deliveryFee,
        paymentMethod: fulfilment === 'delivery' ? 'Pay on delivery' : 'Pay at store',
      });
      res.status(201).json(publicOrder(order));
    } catch (e) {
      const existing = clientRef && isUniqueViolation(e) ? await store.getOrderByClientRef(db, clientRef) : undefined;
      if (!existing) throw e;
      res.status(200).json(publicOrder(existing));
    }
  });

  app.get('/api/orders/:ref', async (req, res) => {
    const o = await store.getOrder(db, req.params.ref.toUpperCase());
    if (!o) throw new HttpError(404, 'We could not find that order.');
    res.set('Cache-Control', 'no-store');
    res.json(publicOrder(o));
  });

  // ---------------- Admin API ----------------

  const passwordDigest = sha256(opts.adminPassword);

  app.post('/api/admin/login', async (req, res) => {
    const key = `ip:${req.ip ?? 'unknown'}`;
    if ((await store.loginFailures(db, key)) >= 10) {
      throw new HttpError(429, 'Too many attempts. Please wait 15 minutes and try again.');
    }
    if (!crypto.timingSafeEqual(sha256(str(req.body?.password)), passwordDigest)) {
      await store.recordLoginFailure(db, key);
      throw new HttpError(401, 'Incorrect password.');
    }
    await store.clearLoginFailures(db, key);
    res.json({ token: await store.createSession(db) });
  });

  const tokenOf = (req: Request) => (req.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
    const token = tokenOf(req);
    if (!token || !(await store.isValidSession(db, token))) throw new HttpError(401, 'Please sign in again.');
    res.set('Cache-Control', 'no-store');
    next();
  };
  app.use('/api/admin', (req, res, next) => (req.path === '/login' ? next() : requireAdmin(req, res, next)));

  app.post('/api/admin/logout', async (req, res) => {
    await store.deleteSession(db, tokenOf(req));
    res.json({ ok: true });
  });

  app.get('/api/admin/session', async (_req, res) => res.json({ ok: true }));
  app.get('/api/admin/dashboard', async (_req, res) => res.json(await store.dashboardStats(db)));

  // Appointments
  app.get('/api/admin/appointments', async (req, res) => {
    const status = str(req.query.status);
    const date = str(req.query.date);
    if (status && !APPOINTMENT_STATUSES.includes(status as AppointmentStatus)) throw new HttpError(400, 'Unknown status');
    if (date && !isValidDate(date)) throw new HttpError(400, 'Invalid date');
    res.json(await store.listAppointments(db, { status: (status || undefined) as AppointmentStatus | undefined, date: date || undefined }));
  });

  app.patch('/api/admin/appointments/:id', async (req, res) => {
    const id = Number(req.params.id);
    const appt = await store.getAppointment(db, id);
    if (!appt) throw new HttpError(404, 'Appointment not found');
    const status = req.body?.status as AppointmentStatus;
    if (!APPOINTMENT_STATUSES.includes(status)) throw new HttpError(400, 'Unknown status');
    const note = req.body?.adminNote === undefined ? undefined : str(req.body.adminNote).slice(0, 500) || null;
    const updated = await db.tx(async (t) => {
      if (status === 'confirmed' && appt.status !== 'confirmed') {
        await store.lockDate(t, appt.date); // two approvals for the same time cannot both succeed
        const clash = await store.findConfirmedConflict(t, appt.date, appt.time, appt.duration, appt.id);
        if (clash) {
          const other = (await store.getAppointment(t, clash.id))!;
          throw new HttpError(409, `This time overlaps a confirmed appointment (${other.ref}, ${other.time}, ${other.treatmentName}). Cancel or move that one first.`);
        }
      }
      return store.updateAppointmentStatus(t, id, status, note);
    });
    res.json(updated);
  });

  // Orders
  app.get('/api/admin/orders', async (req, res) => {
    const status = str(req.query.status);
    if (status && !ORDER_STATUSES.includes(status as OrderStatus)) throw new HttpError(400, 'Unknown status');
    res.json(await store.listOrders(db, { status: (status || undefined) as OrderStatus | undefined }));
  });

  app.patch('/api/admin/orders/:id', async (req, res) => {
    const status = req.body?.status;
    if (!ORDER_STATUSES.includes(status)) throw new HttpError(400, 'Unknown status');
    const order = await store.updateOrderStatus(db, Number(req.params.id), status);
    if (!order) throw new HttpError(404, 'Order not found');
    res.json(order);
  });

  // Customers
  app.get('/api/admin/customers', async (req, res) => res.json(await store.listCustomers(db, str(req.query.q) || undefined)));
  app.get('/api/admin/customers/:id', async (req, res) => {
    const id = Number(req.params.id);
    const customer = await store.getCustomer(db, id);
    if (!customer) throw new HttpError(404, 'Customer not found');
    res.json({
      customer,
      appointments: (await store.listAppointments(db, { customerId: id })).reverse(),
      orders: await store.listOrders(db, { customerId: id }),
    });
  });

  // Treatments
  app.get('/api/admin/treatments', async (_req, res) => res.json(await store.listTreatments(db, { includeInactive: true })));
  app.post('/api/admin/treatments', async (req, res) => {
    res.status(201).json(await store.createTreatment(db, parseTreatment(req.body, false) as store.TreatmentInput));
  });
  app.put('/api/admin/treatments/:id', async (req, res) => {
    const t = await store.updateTreatment(db, Number(req.params.id), parseTreatment(req.body, true));
    if (!t) throw new HttpError(404, 'Treatment not found');
    res.json(t);
  });

  // Products
  app.get('/api/admin/products', async (_req, res) => res.json(await store.listProducts(db, { includeInactive: true })));
  app.post('/api/admin/products', async (req, res) => {
    res.status(201).json(await store.createProduct(db, parseProduct(req.body, false) as store.ProductInput));
  });
  app.put('/api/admin/products/:id', async (req, res) => {
    const p = await store.updateProduct(db, Number(req.params.id), parseProduct(req.body, true));
    if (!p) throw new HttpError(404, 'Product not found');
    res.json(p);
  });

  // Settings
  app.get('/api/admin/settings', async (_req, res) => res.json(await store.getSettings(db)));
  app.put('/api/admin/settings', async (req, res) => res.json(await store.saveSettings(db, parseSettings(req.body))));

  // Image uploads
  app.post('/api/admin/uploads', async (req, res) => {
    const m = /^data:(image\/(png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(str(req.body?.dataUrl));
    if (!m) throw new HttpError(400, 'Please upload a JPG, PNG or WebP image.');
    const buf = Buffer.from(m[3], 'base64');
    if (buf.length > MAX_UPLOAD_BYTES) throw new HttpError(400, 'Image must be smaller than 3 MB.');
    const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
    const name = `${crypto.randomBytes(8).toString('hex')}.${ext}`;
    await store.saveUpload(db, name, m[1], buf);
    res.status(201).json({ url: `/uploads/${name}` });
  });

  app.use('/api', () => {
    throw new HttpError(404, 'Not found');
  });

  // ---------------- Static client (production) ----------------
  if (opts.staticDir && fs.existsSync(opts.staticDir)) {
    app.use(express.static(opts.staticDir, { maxAge: '1h', index: false }));
    app.get(/^\/(?!api|uploads).*/, async (_req, res) => res.sendFile(path.join(opts.staticDir!, 'index.html')));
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
    if ((err as { type?: string })?.type === 'entity.too.large') {
      res.status(413).json({ error: 'That is too large to upload. Please choose a smaller image.' });
      return;
    }
    if (isDatabaseUnavailable(err)) {
      // Neon's free compute may be waking up, or its monthly free limit may be used up
      // (Neon then pauses the database until next month; nothing is charged).
      console.error('[jasmine] database unavailable:', (err as Error).message);
      res.status(503).json({ error: 'Bookings and orders are temporarily unavailable. Please try again later, or contact us by phone or WhatsApp.' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
  });

  return app;
}

/** The database could not be reached or refused work (asleep, paused at the free limit, or offline). */
function isDatabaseUnavailable(e: unknown) {
  const err = e as { code?: string; message?: string } | null;
  if (!err) return false;
  const code = String(err.code ?? '');
  if (/^(08|53|57P)/.test(code) || ['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN'].includes(code)) return true;
  return /quota|connection terminated|timeout exceeded when trying to connect|too many connections|could not connect/i.test(err.message ?? '');
}

function isUniqueViolation(e: unknown) {
  return (e as { code?: string })?.code === '23505';
}

function sha256(s: string) {
  return crypto.createHash('sha256').update(s).digest();
}

function parseBenefits(v: unknown, fields: Record<string, string>): string[] {
  const list = (Array.isArray(v) ? v : []).map(str).filter(Boolean);
  if (list.length > 6 || list.some((b) => b.length > 80)) fields.benefits = 'Up to 6 benefits, each under 80 characters.';
  return list;
}

function parseCommon(b: Record<string, unknown>, partial: boolean, fields: Record<string, string>) {
  const out: Record<string, unknown> = {};
  const has = (k: string) => b[k] !== undefined;
  if (!partial || has('name')) {
    const name = str(b.name);
    if (name.length < 2 || name.length > 80) fields.name = 'Name must be 2–80 characters.';
    out.name = name;
  }
  if (!partial || has('description')) {
    const d = str(b.description);
    if (d.length > 400) fields.description = 'Description must be under 400 characters.';
    out.description = d;
  }
  if (!partial || has('benefits')) out.benefits = parseBenefits(b.benefits, fields);
  if (!partial || has('price')) {
    const price = Number(b.price);
    if (!Number.isInteger(price) || price < 0 || price > 10_000_00) fields.price = 'Enter a valid price.';
    out.price = price;
  }
  if (!partial || has('image')) {
    const image = str(b.image);
    if (!IMAGE_RE.test(image)) fields.image = 'Upload an image or use an https:// URL.';
    out.image = image;
  }
  if (!partial || has('active')) out.active = b.active !== false;
  if (!partial || has('featured')) out.featured = b.featured === true;
  return out;
}

function parseTreatment(body: unknown, partial: boolean): Partial<store.TreatmentInput> {
  const b = (body ?? {}) as Record<string, unknown>;
  const fields: Record<string, string> = {};
  const out = parseCommon(b, partial, fields);
  if (!partial || b.category !== undefined) {
    if (!treatmentSlugs.has(String(b.category))) fields.category = 'Choose a category.';
    out.category = b.category;
  }
  if (!partial || b.duration !== undefined) {
    const d = Number(b.duration);
    if (!Number.isInteger(d) || d < 10 || d > 480) fields.duration = 'Duration must be 10–480 minutes.';
    out.duration = d;
  }
  if (!partial || b.suitableFor !== undefined) {
    const v = str(b.suitableFor);
    if (v.length > 300) fields.suitableFor = 'Please keep this under 300 characters.';
    out.suitableFor = v;
  }
  if (!partial || b.showDuration !== undefined) out.showDuration = b.showDuration !== false;
  if (!partial || b.priceType !== undefined) {
    const pt = b.priceType ?? 'fixed';
    if (!PRICE_TYPES.includes(pt as never)) fields.priceType = 'Choose how the price is shown.';
    out.priceType = pt;
  }
  if (Object.keys(fields).length) throw new HttpError(400, 'Please check the highlighted fields.', fields);
  return out as Partial<store.TreatmentInput>;
}

function parseProduct(body: unknown, partial: boolean): Partial<store.ProductInput> {
  const b = (body ?? {}) as Record<string, unknown>;
  const fields: Record<string, string> = {};
  const out = parseCommon(b, partial, fields);
  if (!partial || b.category !== undefined) {
    if (!productSlugs.has(String(b.category))) fields.category = 'Choose a category.';
    out.category = b.category;
  }
  if (!partial || b.size !== undefined) {
    const size = str(b.size);
    if (size.length > 40) fields.size = 'Size must be under 40 characters.';
    out.size = size;
  }
  if (!partial || b.available !== undefined) out.available = b.available !== false;
  if (Object.keys(fields).length) throw new HttpError(400, 'Please check the highlighted fields.', fields);
  return out as Partial<store.ProductInput>;
}

function parseSettings(body: unknown): Settings {
  const b = (body ?? {}) as Partial<Settings>;
  const fields: Record<string, string> = {};
  const hours = Array.isArray(b.hours) ? b.hours : [];
  if (hours.length !== 7 || hours.some((h) => !h || !TIME_RE.test(h.open) || !TIME_RE.test(h.close) || (!h.closed && toMinutes(h.open) >= toMinutes(h.close)))) {
    fields.hours = 'Each open day needs an opening time before its closing time.';
  }
  const slotInterval = Number(b.slotInterval);
  if (![15, 20, 30, 45, 60, 90, 120].includes(slotInterval)) fields.slotInterval = 'Choose a slot interval.';
  const unavailableDates = [...new Set((Array.isArray(b.unavailableDates) ? b.unavailableDates : []).map(str))].sort();
  if (unavailableDates.length > 400 || unavailableDates.some((d) => !isValidDate(d))) fields.unavailableDates = 'Some dates are not valid.';
  const bookingWindowDays = Number(b.bookingWindowDays);
  if (!Number.isInteger(bookingWindowDays) || bookingWindowDays < 1 || bookingWindowDays > 365) fields.bookingWindowDays = 'Enter 1–365 days.';
  const minNoticeMinutes = Number(b.minNoticeMinutes);
  if (!Number.isInteger(minNoticeMinutes) || minNoticeMinutes < 0 || minNoticeMinutes > 2880) fields.minNoticeMinutes = 'Enter 0–2880 minutes.';
  const heroImage = str(b.heroImage);
  if (!IMAGE_RE.test(heroImage)) fields.heroImage = 'Upload an image or use an https:// URL.';

  const bi = (b.business ?? {}) as Partial<Settings['business']>;
  const business = {
    name: str(bi.name), address: str(bi.address), phone: str(bi.phone), whatsapp: str(bi.whatsapp).replace(/\D/g, ''),
    email: str(bi.email), instagram: str(bi.instagram), facebook: str(bi.facebook), mapsQuery: str(bi.mapsQuery),
  };
  if (business.name.length < 2 || business.name.length > 80) fields['business.name'] = 'Enter the business name.';
  if (business.address.length < 5 || business.address.length > 200) fields['business.address'] = 'Enter the address.';
  if (!isValidPhone(business.phone)) fields['business.phone'] = 'Enter a valid phone number.';
  if (business.whatsapp && (business.whatsapp.length < 9 || business.whatsapp.length > 15)) fields['business.whatsapp'] = 'Digits with country code, e.g. 60123456789.';
  if (business.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(business.email)) fields['business.email'] = 'Enter a valid email.';
  for (const k of ['instagram', 'facebook'] as const) {
    if (business[k] && !/^https:\/\/\S+$/.test(business[k])) fields[`business.${k}`] = 'Use a full https:// link.';
  }
  if (business.mapsQuery.length > 200) fields['business.mapsQuery'] = 'Too long.';
  if (Object.keys(fields).length) throw new HttpError(400, 'Please check the highlighted fields.', fields);

  return {
    hours: hours.map((h) => ({ closed: !!h.closed, open: h.open, close: h.close })),
    slotInterval, unavailableDates, bookingWindowDays, minNoticeMinutes, heroImage, business,
  };
}

// Types and rules shared by the website and the API.

export const TIMEZONE = 'Asia/Kuala_Lumpur';
export const DELIVERY_FEE = 1000; // sen (RM 10.00)
export const MAX_QTY_PER_LINE = 20;

// ---------- Catalogue ----------

export type TreatmentCategorySlug = 'facial' | 'acne' | 'skin' | 'hair-removal' | 'lash';

export interface TreatmentCategory {
  slug: TreatmentCategorySlug;
  name: string;
  image: string;
}

/** The five main treatment categories shown on the homepage. */
export const TREATMENT_CATEGORIES: TreatmentCategory[] = [
  { slug: 'facial', name: 'Facial', image: '/images/cat-facial.jpg' },
  { slug: 'acne', name: 'Acne Treatment', image: '/images/cat-acne.jpg' },
  { slug: 'skin', name: 'Skin Rejuvenation', image: '/images/cat-skin.jpg' },
  { slug: 'hair-removal', name: 'Hair Removal', image: '/images/cat-hair.jpg' },
  { slug: 'lash', name: 'Lash', image: '/images/cat-lash.jpg' },
];

export type ProductCategorySlug = 'cleanse' | 'treat' | 'moisturise' | 'body-tools';

export const PRODUCT_CATEGORIES: { slug: ProductCategorySlug; name: string }[] = [
  { slug: 'cleanse', name: 'Cleanse' },
  { slug: 'treat', name: 'Serums & Oils' },
  { slug: 'moisturise', name: 'Moisturise' },
  { slug: 'body-tools', name: 'Body & Tools' },
];

/** fixed: "RM 128"; from: "From RM 98"; enquire: price given at consultation. */
export const PRICE_TYPES = ['fixed', 'from', 'enquire'] as const;
export type PriceType = (typeof PRICE_TYPES)[number];

export interface Treatment {
  id: number;
  slug: string;
  name: string;
  category: TreatmentCategorySlug;
  description: string;
  suitableFor: string;
  benefits: string[];
  duration: number; // minutes, used to plan appointment slots
  showDuration: boolean; // false = duration not published (not in the catalogue)
  price: number; // sen
  priceType: PriceType;
  image: string;
  active: boolean;
  featured: boolean;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  category: ProductCategorySlug;
  description: string;
  benefits: string[];
  size: string;
  price: number; // sen
  image: string;
  available: boolean; // false = sold out
  active: boolean; // false = hidden from the shop
  featured: boolean;
}

// ---------- Appointments ----------

export const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export interface Appointment {
  id: number;
  ref: string;
  customerId: number;
  customerName: string;
  phone: string;
  treatmentId: number;
  treatmentName: string;
  duration: number;
  price: number;
  priceType: PriceType;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  remarks: string | null;
  status: AppointmentStatus;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
}

/** What anyone holding the reference can see: no phone number, first name only. */
export interface PublicAppointment {
  ref: string;
  firstName: string;
  treatmentName: string;
  duration: number;
  price: number;
  priceType: PriceType;
  date: string;
  time: string;
  status: AppointmentStatus;
  createdAt: string;
}

// ---------- Orders ----------

export const ORDER_STATUSES = ['pending', 'confirmed', 'ready', 'completed', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type Fulfilment = 'pickup' | 'delivery';

export interface OrderItem {
  productId: number;
  name: string;
  size: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  ref: string;
  customerId: number;
  customerName: string;
  phone: string;
  fulfilment: Fulfilment;
  address: string | null;
  remarks: string | null;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export type PublicOrder = Omit<Order, 'id' | 'customerId' | 'customerName' | 'phone' | 'address'> & {
  firstName: string;
};

export interface Customer {
  id: number;
  name: string;
  phone: string;
  createdAt: string;
  appointmentCount: number;
  orderCount: number;
  lastActivity: string | null;
}

// ---------- Settings ----------

export interface DayHours {
  closed: boolean;
  open: string; // HH:MM
  close: string; // HH:MM
}

export interface BusinessInfo {
  name: string;
  address: string;
  phone: string;
  whatsapp: string; // digits with country code, e.g. 60123456789
  email: string;
  instagram: string;
  facebook: string;
  mapsQuery: string;
}

export interface Settings {
  /** Index 0 = Sunday … 6 = Saturday. */
  hours: DayHours[];
  slotInterval: number; // minutes between bookable start times
  unavailableDates: string[]; // YYYY-MM-DD
  bookingWindowDays: number;
  minNoticeMinutes: number;
  heroImage: string;
  business: BusinessInfo;
}

export interface SiteInfo {
  business: BusinessInfo;
  hours: DayHours[];
  unavailableDates: string[];
  bookingWindowDays: number;
  heroImage: string;
  today: string;
}

export interface Slot {
  time: string;
  available: boolean;
}

export interface Availability {
  date: string;
  closedReason: string | null;
  slots: Slot[];
}

// ---------- Helpers ----------

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function formatRM(sen: number): string {
  const rm = sen / 100;
  return `RM ${Number.isInteger(rm) ? rm.toLocaleString('en-MY') : rm.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatPrice(price: number, priceType: PriceType): string {
  if (priceType === 'enquire') return 'Price on consultation';
  return priceType === 'from' ? `From ${formatRM(price)}` : formatRM(price);
}

export function formatDuration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function fromMinutes(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

export function formatTime(hhmm: string): string {
  const min = toMinutes(hhmm);
  const h = Math.floor(min / 60);
  const m = min % 60;
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${String(m).padStart(2, '0')} ${suffix}` : `${h12} ${suffix}`;
}

export function formatDate(ymd: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }): string {
  return new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });
}

export function dayOfWeek(ymd: string): number {
  return new Date(`${ymd}T12:00:00Z`).getUTCDay();
}

export function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Current date and minute-of-day at the beauty center. */
export function nowAtCenter(now = new Date()): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

/** Start times within opening hours where a treatment of `duration` finishes by closing. */
export function generateSlots(day: DayHours, interval: number, duration: number): string[] {
  if (day.closed) return [];
  const open = toMinutes(day.open);
  const close = toMinutes(day.close);
  const out: string[] = [];
  for (let t = open; t + duration <= close; t += interval) out.push(fromMinutes(t));
  return out;
}

export function overlaps(aStart: string, aDuration: number, bStart: string, bDuration: number): boolean {
  const a = toMinutes(aStart);
  const b = toMinutes(bStart);
  return a < b + bDuration && b < a + aDuration;
}

export function normalisePhone(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('60')) d = `0${d.slice(2)}`;
  return d;
}

export function isValidPhone(raw: string): boolean {
  if (!/^[+\d][\d\s-]*$/.test(raw.trim())) return false;
  const d = normalisePhone(raw);
  return d.length >= 9 && d.length <= 12;
}

export function isValidDate(ymd: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  const d = new Date(`${ymd}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === ymd;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? '';
}

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

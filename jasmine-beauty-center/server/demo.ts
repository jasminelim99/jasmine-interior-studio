// Realistic demo activity (appointments, orders, customers) relative to today.
import { addDays, nowAtCenter } from '../shared/types.js';
import * as store from './db.js';
import type { DB } from './db.js';

const people = [
  { name: 'Nur Aisyah Rahman', phone: '012-338 4521' },
  { name: 'Mei Ling Tan', phone: '016-712 9083' },
  { name: 'Priya Devi', phone: '019-245 6610' },
  { name: 'Sarah Lim', phone: '017-880 1247' },
  { name: 'Farah Hanim', phone: '013-401 7756' },
  { name: 'Joanne Wong', phone: '011-2654 3389' },
];

export function seedDemoActivity(db: DB) {
  const today = nowAtCenter().date;
  const settings = store.getSettings(db);
  const openDay = (offset: number) => {
    let d = addDays(today, offset);
    while (settings.hours[new Date(`${d}T12:00:00Z`).getUTCDay()].closed) d = addDays(d, 1);
    return d;
  };
  const t = (slug: string) => store.getTreatment(db, slug)!;
  const book = (p: number, slug: string, dayOffset: number, time: string, status: 'pending' | 'confirmed' | 'completed' | 'cancelled', remarks: string | null = null) => {
    const tr = t(slug);
    const a = store.insertAppointment(db, {
      clientRef: null, customerName: people[p].name, phone: people[p].phone, treatmentId: tr.id, treatmentName: tr.name,
      duration: tr.duration, price: tr.price, priceType: tr.priceType, date: dayOffset < 0 ? addDays(today, dayOffset) : openDay(dayOffset), time, remarks,
    });
    if (status !== 'pending') store.updateAppointmentStatus(db, a.id, status, status === 'cancelled' ? 'Customer asked to cancel' : undefined);
  };

  db.transaction(() => {
    book(0, 'hydration-facial', -12, '11:00', 'completed');
    book(1, 'blue-led-acne-care', -5, '15:00', 'completed');
    book(2, 'calming-and-soothing-facial', -2, '14:00', 'cancelled');
    book(0, 'skin-booster', 1, '11:00', 'confirmed');
    book(3, 'collagen-rejuvenation', 1, '15:00', 'confirmed', 'First time trying a rejuvenation treatment.');
    book(4, 'acne-extraction-treatment', 2, '10:30', 'pending', 'Sensitive skin, please use gentle products.');
    book(5, 'basic-facial', 2, '16:00', 'pending');
    book(1, 'post-acne-marks-treatment', 3, '13:00', 'pending');
    book(2, 'back-acne-treatment', 4, '12:00', 'confirmed');

    const p = (slug: string) => store.getProduct(db, slug)!;
    const order = (who: number, lines: [string, number][], fulfilment: 'pickup' | 'delivery', status: 'pending' | 'confirmed' | 'ready' | 'completed') => {
      const items = lines.map(([slug, qty]) => {
        const pr = p(slug);
        return { productId: pr.id, name: pr.name, size: pr.size, unitPrice: pr.price, quantity: qty, lineTotal: pr.price * qty };
      });
      const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
      const deliveryFee = fulfilment === 'delivery' ? 1000 : 0;
      const o = store.insertOrder(db, {
        clientRef: null, customerName: people[who].name, phone: people[who].phone, fulfilment,
        address: fulfilment === 'delivery' ? 'Lot 1123, Jalan Merpati, 98000 Miri, Sarawak' : null,
        remarks: null, items, subtotal, deliveryFee, total: subtotal + deliveryFee,
        paymentMethod: fulfilment === 'delivery' ? 'Pay on delivery' : 'Pay at store',
      });
      if (status !== 'pending') store.updateOrderStatus(db, o.id, status);
    };
    order(0, [['hydra-essence-serum', 1], ['gentle-cream-cleanser', 1]], 'pickup', 'completed');
    order(3, [['vitamin-c-brightening-serum', 1]], 'delivery', 'ready');
    order(5, [['ceramide-repair-cream', 2], ['rose-quartz-facial-roller', 1]], 'pickup', 'pending');
  })();
}

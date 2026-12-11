// DEMO CATALOGUE. Replace these entries with the Jasmine Beauty Center catalogue.
// Seeded into an empty database on first start (or with `npm run seed`). After that,
// treatments and products are managed from the admin dashboard.
import type { Product, Settings, Treatment } from '../shared/types.js';

type SeedTreatment = Omit<Treatment, 'id' | 'slug' | 'active'>;
type SeedProduct = Omit<Product, 'id' | 'slug' | 'active'>;

export const SEED_TREATMENTS: SeedTreatment[] = [
  // Facials
  {
    name: 'Signature Hydrating Facial', category: 'facial', featured: true,
    description: 'A deeply nourishing facial that floods the skin with moisture for a soft, dewy glow.',
    benefits: ['Restores lasting hydration', 'Calms dull, tired skin', 'Suitable for all skin types'],
    duration: 75, price: 18800, image: '/images/t-hydrating-facial.jpg',
  },
  {
    name: 'Deep Cleansing Facial', category: 'facial', featured: false,
    description: 'Gentle extraction and purifying mask to clear congestion and refine pores.',
    benefits: ['Clears blackheads and congestion', 'Refines the look of pores', 'Balances oily areas'],
    duration: 60, price: 15800, image: '/images/t-deep-cleansing-facial.jpg',
  },
  {
    name: 'Gold Radiance Facial', category: 'facial', featured: false,
    description: 'A luminous treatment with a warming mask and lifting facial massage.',
    benefits: ['Brightens uneven tone', 'Visibly firmer contours', 'Instant radiance before events'],
    duration: 90, price: 26800, image: '/images/cat-facial.jpg',
  },
  // Skin rejuvenation
  {
    name: 'Collagen Lift Treatment', category: 'skin', featured: true,
    description: 'Targeted lifting massage and collagen-boosting serums to restore firmness.',
    benefits: ['Smooths fine lines', 'Improves firmness and elasticity', 'Relaxes facial tension'],
    duration: 90, price: 32800, image: '/images/t-collagen-lift.jpg',
  },
  {
    name: 'Brightening Enzyme Peel', category: 'skin', featured: false,
    description: 'A gentle fruit-enzyme peel that lifts dullness and evens out skin tone.',
    benefits: ['Fades the look of dark spots', 'Smoother texture', 'No downtime'],
    duration: 45, price: 16800, image: '/images/t-brightening-peel.jpg',
  },
  {
    name: 'Microdermabrasion', category: 'skin', featured: false,
    description: 'Precise exfoliation that resurfaces the skin and helps serums absorb better.',
    benefits: ['Refines rough texture', 'Softens acne marks over time', 'Fresh, even complexion'],
    duration: 60, price: 19800, image: '/images/cat-skin.jpg',
  },
  // Body
  {
    name: 'Aromatherapy Massage', category: 'body', featured: false,
    description: 'A full-body massage with warm essential oils to release tension and restore calm.',
    benefits: ['Eases muscle tension', 'Promotes deep relaxation', 'Improves sleep quality'],
    duration: 60, price: 16800, image: '/images/cat-body.jpg',
  },
  {
    name: 'Hot Stone Therapy', category: 'body', featured: true,
    description: 'Smooth heated stones melt away deep muscle tension for complete stillness.',
    benefits: ['Relieves deep muscle knots', 'Improves circulation', 'Profoundly relaxing'],
    duration: 90, price: 23800, image: '/images/t-hot-stone.jpg',
  },
  {
    name: 'Body Polish & Wrap', category: 'body', featured: false,
    description: 'Exfoliating salt polish followed by a nourishing wrap for silky-smooth skin.',
    benefits: ['Removes dry, dull skin', 'Deeply moisturises', 'Leaves skin silky soft'],
    duration: 75, price: 19800, image: '/images/t-body-polish.jpg',
  },
  // Eyes & brows
  {
    name: 'Eye Revival Treatment', category: 'eye-brow', featured: false,
    description: 'A cooling eye treatment to refresh puffy, tired eyes.',
    benefits: ['Reduces puffiness', 'Softens the look of dark circles', 'Hydrates delicate skin'],
    duration: 30, price: 8800, image: '/images/cat-eye-brow.jpg',
  },
  {
    name: 'Lash Lift & Tint', category: 'eye-brow', featured: false,
    description: 'Natural lashes lifted and darkened for an open, wide-eyed look.',
    benefits: ['Lasts 6 to 8 weeks', 'No extensions needed', 'Low-maintenance mornings'],
    duration: 60, price: 13800, image: '/images/t-lash-lift.jpg',
  },
  {
    name: 'Brow Shaping & Tint', category: 'eye-brow', featured: false,
    description: 'Precise shaping and a soft tint to frame your face.',
    benefits: ['Tailored to your face shape', 'Fuller-looking brows', 'Polished, natural finish'],
    duration: 30, price: 6800, image: '/images/t-brow-shaping.jpg',
  },
  // Hands & feet
  {
    name: 'Signature Manicure', category: 'hand-foot', featured: false,
    description: 'Nail shaping, cuticle care, hand massage and a classic polish.',
    benefits: ['Neat, healthy nails', 'Softer hands', 'Long-lasting shine'],
    duration: 45, price: 6800, image: '/images/cat-hand-foot.jpg',
  },
  {
    name: 'Gel Manicure', category: 'hand-foot', featured: false,
    description: 'Chip-resistant gel colour with careful cuticle and nail care.',
    benefits: ['Lasts up to 3 weeks', 'High-gloss finish', 'Wide choice of colours'],
    duration: 60, price: 9800, image: '/images/t-gel-manicure.jpg',
  },
  {
    name: 'Spa Pedicure', category: 'hand-foot', featured: false,
    description: 'Warm foot soak, exfoliation, massage and polish for soft, refreshed feet.',
    benefits: ['Smooths rough heels', 'Relieves tired feet', 'Neat, polished toes'],
    duration: 60, price: 9800, image: '/images/t-spa-pedicure.jpg',
  },
];

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    name: 'Gentle Cream Cleanser', category: 'cleanse', featured: true, available: true,
    description: 'A soft, low-foam cleanser that removes impurities without stripping the skin.',
    benefits: ['Keeps skin comfortable', 'Removes light makeup', 'Fragrance free'],
    size: '150 ml', price: 8900, image: '/images/p-cream-cleanser.jpg',
  },
  {
    name: 'Hydra Essence Serum', category: 'treat', featured: true, available: true,
    description: 'A lightweight serum with hyaluronic acid for plump, hydrated skin.',
    benefits: ['Deep hydration', 'Plumps fine lines', 'Layers under any cream'],
    size: '30 ml', price: 14900, image: '/images/p-hydra-essence.jpg',
  },
  {
    name: 'Vitamin C Brightening Serum', category: 'treat', featured: true, available: true,
    description: 'A stable vitamin C serum that brightens dull skin and evens tone.',
    benefits: ['Visibly brighter skin', 'Fades dark spots', 'Antioxidant protection'],
    size: '30 ml', price: 16900, image: '/images/p-vitamin-c-serum.jpg',
  },
  {
    name: 'Botanical Facial Oil', category: 'treat', featured: false, available: true,
    description: 'A blend of plant oils that nourishes and restores a healthy glow.',
    benefits: ['Nourishes dry skin', 'Supports the skin barrier', 'Soft, radiant finish'],
    size: '30 ml', price: 13900, image: '/images/p-facial-oil.jpg',
  },
  {
    name: 'Ceramide Repair Cream', category: 'moisturise', featured: false, available: true,
    description: 'A rich yet breathable cream that repairs and protects sensitive skin.',
    benefits: ['Strengthens the skin barrier', 'Soothes redness', 'All-day comfort'],
    size: '50 ml', price: 12900, image: '/images/p-repair-cream.jpg',
  },
  {
    name: 'Overnight Recovery Mask', category: 'moisturise', featured: false, available: false,
    description: 'A cooling gel mask that works overnight to restore tired skin.',
    benefits: ['Wake up to softer skin', 'Intense overnight hydration', 'Calms after treatments'],
    size: '75 ml', price: 11900, image: '/images/p-overnight-mask.jpg',
  },
  {
    name: 'Rose Quartz Facial Roller', category: 'body-tools', featured: false, available: true,
    description: 'A cool rose quartz roller to depuff and help serums absorb.',
    benefits: ['Reduces morning puffiness', 'Relaxing facial massage', 'Pairs with any serum'],
    size: '1 piece', price: 7900, image: '/images/p-quartz-roller.jpg',
  },
  {
    name: 'Nourishing Body Oil', category: 'body-tools', featured: false, available: true,
    description: 'A silky dry oil that leaves skin soft, scented and glowing.',
    benefits: ['Absorbs quickly', 'Softens dry skin', 'Light floral scent'],
    size: '100 ml', price: 9900, image: '/images/p-body-oil.jpg',
  },
];

const day = (open: string, close: string) => ({ closed: false, open, close });

// Placeholder business details: edit them in Admin › Settings.
export const DEFAULT_SETTINGS: Settings = {
  hours: [
    day('10:00', '18:00'), // Sunday
    { closed: true, open: '10:00', close: '20:00' }, // Monday
    day('10:00', '20:00'),
    day('10:00', '20:00'),
    day('10:00', '20:00'),
    day('10:00', '20:00'),
    day('10:00', '20:00'), // Saturday
  ],
  slotInterval: 30,
  unavailableDates: [],
  bookingWindowDays: 60,
  minNoticeMinutes: 120,
  heroImage: '/images/hero-model.jpg',
  business: {
    name: 'Jasmine Beauty Center',
    address: 'Lot 12, Jalan Bunga Melur, 47301 Petaling Jaya, Selangor',
    phone: '012-345 6789',
    whatsapp: '60123456789',
    email: 'hello@jasminebeauty.my',
    instagram: 'https://instagram.com/',
    facebook: 'https://facebook.com/',
    mapsQuery: 'Petaling Jaya, Selangor',
  },
};

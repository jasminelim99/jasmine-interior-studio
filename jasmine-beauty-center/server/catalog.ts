// TREATMENT CATALOGUE, transcribed from the Jasmine Beauty Center catalogues
// (Facial, Acne Treatment, Skin Rejuvenation, Hair Removal, Lash).
// Seeded into an empty database on first start (or with `npm run seed`). After that,
// treatments are managed from the admin dashboard.
//
// Where a catalogue gives no duration, `duration` is only an internal estimate used to plan
// appointment slots and `showDuration` is false, so it is not shown to customers.
// Please confirm these in Admin › Treatments.
import type { Product, Settings, Treatment } from '../shared/types.js';

type SeedTreatment = Omit<Treatment, 'id' | 'slug' | 'active'>;
type SeedProduct = Omit<Product, 'id' | 'slug' | 'active'>;

const t = (x: Partial<SeedTreatment> & Pick<SeedTreatment, 'name' | 'category' | 'price' | 'duration' | 'image'>): SeedTreatment => ({
  description: '', suitableFor: '', benefits: [], showDuration: true, priceType: 'fixed', featured: false, ...x,
});

const HAIR_REMOVAL = {
  description: 'Smooth, confident, hair-free skin.',
  benefits: ['Gentle and safe', 'Long-lasting smoothness', 'Suitable for all skin types'],
};

export const SEED_TREATMENTS: SeedTreatment[] = [
  // ---- Facial ----
  t({
    name: 'Basic Facial', category: 'facial', duration: 60, price: 12800, image: '/images/t-basic-facial.jpg',
    description: 'A refreshing and balancing treatment designed to support a clean, healthy-looking complexion.',
    suitableFor: 'A good option for customers looking for regular facial care and a refreshed, balanced feel.',
    benefits: ['Deep cleanses pores', 'Removes impurities and excess oil', 'Refreshes and smooths skin'],
  }),
  t({
    name: 'Hydration Facial', category: 'facial', duration: 75, price: 16800, image: '/images/t-hydration-facial.jpg', featured: true,
    description: 'An intensive moisture-focused facial that helps replenish hydration and restore a plump, radiant-looking glow.',
    suitableFor: 'Ideal for customers whose skin feels dry or dehydrated, or who want a softer, more hydrated-looking complexion.',
    benefits: ['Deeply hydrates and locks in moisture', 'Improves skin elasticity and softness', 'Restores a healthy, glowing complexion'],
  }),
  t({
    name: 'Acne Facial', category: 'facial', duration: 75, price: 18800, image: '/images/t-acne-facial.jpg',
    description: 'A targeted facial treatment created to calm, purify and support the care of acne-prone skin.',
    suitableFor: 'Customers with acne-prone skin who are looking for a focused skincare treatment.',
    benefits: ['Helps reduce acne and inflammation', 'Balances oil production', 'Soothes and supports clearer skin'],
  }),

  // ---- Acne Treatment ----
  t({
    name: 'Deep Cleansing Acne Facial', category: 'acne', duration: 75, price: 16800, image: '/images/t-deep-cleansing-acne.jpg',
    description: 'A deep-cleansing facial to remove excess oil, impurities and build-up, helping to keep pores clean and the skin refreshed.',
    suitableFor: 'Ideal for oily, acne-prone or congested skin that needs a thorough cleanse and pore care.',
    benefits: ['Unclogs and cleanses pores', 'Removes excess oil and impurities', 'Helps prevent breakouts', 'Leaves the skin clean, fresh and balanced'],
  }),
  t({
    // Catalogue: approx. 60–75 minutes. Booked as 75 so the longer session always fits.
    name: 'Acne Extraction Treatment', category: 'acne', duration: 75, price: 18800, image: '/images/t-acne-extraction.jpg',
    description: 'A focused extraction treatment performed by a trained therapist to safely remove blackheads, whiteheads and congested pores.',
    suitableFor: 'Ideal for skin with blackheads, whiteheads, clogged pores and recurrent breakouts.',
    benefits: ['Removes pore congestion and buildup', 'Helps prevent future breakouts', 'Improves skin clarity and smoothness', 'Leaves the skin cleaner, fresher and healthier'],
  }),
  t({
    name: 'Blue LED Acne Care', category: 'acne', duration: 60, price: 19800, image: '/images/t-blue-led.jpg', featured: true,
    description: 'A light-based skincare treatment using Blue LED technology to support acne care, help reduce acne-causing bacteria and promote clearer skin.',
    suitableFor: 'Ideal for acne-prone, oily or sensitive skin that needs gentle and effective acne care.',
    benefits: ['Helps reduce acne-causing bacteria', 'Calms visible redness and inflammation', 'Supports clearer and healthier-looking skin', 'Gentle, non-invasive and comfortable'],
  }),
  t({
    name: 'Calming & Soothing Facial', category: 'acne', duration: 75, price: 16800, image: '/images/t-calming-soothing.jpg',
    description: 'A gentle facial to calm, soothe and replenish moisture, helping to reduce visible redness and discomfort while supporting a healthier skin barrier.',
    suitableFor: 'Ideal for sensitive, irritated or acne-prone skin, especially after extraction or during breakout periods.',
    benefits: ['Soothes and calms irritated skin', 'Helps reduce visible redness and inflammation', 'Replenishes moisture and restores skin comfort', 'Supports a stronger and healthier skin barrier'],
  }),
  t({
    name: 'Post-Acne Marks Treatment', category: 'acne', duration: 75, price: 19800, image: '/images/t-post-acne-marks.jpg',
    description: 'A targeted treatment to improve the appearance of post-acne marks (such as dark spots and uneven skin tone), helping to brighten and smooth the skin for a clearer, more even complexion.',
    suitableFor: 'Ideal for skin with post-acne marks, dark spots, acne redness or uneven skin tone.',
    benefits: ['Helps fade post-acne marks and dark spots', 'Evens out skin tone and improves skin clarity', 'Supports a brighter, more radiant complexion', 'Helps refine skin texture for smoother-looking skin'],
  }),
  t({
    name: 'Back Acne Treatment', category: 'acne', duration: 75, price: 20800, image: '/images/t-back-acne.jpg',
    description: 'A targeted back care treatment to deep-cleanse, exfoliate and purify congested pores, helping to reduce back acne, control excess oil and improve overall skin texture.',
    suitableFor: 'Ideal for back acne (bacne), clogged pores, excess oil, rough or uneven skin on the back, shoulders and upper body.',
    benefits: ['Deep-cleanses pores and removes impurities', 'Helps reduce and prevent back acne', 'Controls excess oil and reduces inflammation', 'Smooths skin texture for a clearer, healthier back'],
  }),

  // ---- Skin Rejuvenation (catalogue gives no durations) ----
  t({ name: 'Skin Booster', category: 'skin', duration: 60, showDuration: false, price: 39900, image: '/images/t-skin-booster.jpg',
    description: 'Deep hydration for plump, dewy and healthy skin.' }),
  t({ name: 'Collagen Rejuvenation', category: 'skin', duration: 60, showDuration: false, price: 49900, image: '/images/t-collagen.jpg',
    description: 'Boosts skin elasticity and firmness.' }),
  t({ name: 'Brightening & Glow', category: 'skin', duration: 60, showDuration: false, price: 39900, image: '/images/t-brightening.jpg',
    description: 'Improves dullness and evens skin tone.' }),
  t({ name: 'Pore & Texture Refining', category: 'skin', duration: 60, showDuration: false, price: 39900, image: '/images/t-pore-texture.jpg',
    description: 'Smoother, more refined skin texture.' }),

  // ---- Hair Removal (catalogue gives no durations) ----
  t({ name: 'Underarm Hair Removal', category: 'hair-removal', duration: 30, showDuration: false, price: 6800, image: '/images/t-underarm.jpg', ...HAIR_REMOVAL }),
  t({ name: 'Arms Hair Removal', category: 'hair-removal', duration: 45, showDuration: false, price: 6800, image: '/images/t-arms.jpg', ...HAIR_REMOVAL }),
  t({ name: 'Legs Hair Removal', category: 'hair-removal', duration: 60, showDuration: false, price: 6800, image: '/images/t-legs.jpg', ...HAIR_REMOVAL }),
  t({ name: 'Bikini Hair Removal', category: 'hair-removal', duration: 45, showDuration: false, price: 9800, priceType: 'from', image: '/images/t-bikini.jpg', ...HAIR_REMOVAL }),

  // ---- Lash (catalogue gives no prices or durations for lash styles) ----
  t({
    name: 'YY Mermaid Lash', category: 'lash', duration: 120, showDuration: false, price: 0, priceType: 'enquire', image: '/images/t-yy-mermaid.jpg', featured: true,
    description: 'Light and lively with clearly defined lashes, for bright, dewy-looking eyes.',
    benefits: ['Light and natural', 'Makes the eyes look bigger', 'Fresh and lively'],
  }),
  t({
    name: 'Fairy Lash', category: 'lash', duration: 120, showDuration: false, price: 0, priceType: 'enquire', image: '/images/t-fairy.jpg',
    description: 'Light and dreamy with soft, defined layers, for a gentle, ethereal eye look.',
    benefits: ['Dreamy and lively', 'Soft, defined layers', 'Gentle and natural'],
  }),
  t({
    name: 'Shan Ye Cao Lash', category: 'lash', duration: 120, showDuration: false, price: 0, priceType: 'enquire', image: '/images/t-shan-ye-cao.jpg',
    description: 'Naturally fluffy and softly eye-enlarging, for a fresh, natural look.',
    benefits: ['Naturally fluffy', 'Softly enlarges the eyes', 'Fresh and natural'],
  }),
  t({
    name: 'Light Thai Lash', category: 'lash', duration: 120, showDuration: false, price: 0, priceType: 'enquire', image: '/images/t-light-thai.jpg',
    description: 'Naturally striking with a refined eyeliner effect, for deep, expressive eyes.',
    benefits: ['Refined eyeliner effect', 'Deep, expressive eyes', 'Naturally elegant'],
  }),
  t({ name: 'Lash Tint (Only)', category: 'lash', duration: 30, showDuration: false, price: 5800, image: '/images/cat-lash.jpg',
    description: 'Enhances your natural lash colour.' }),
  t({ name: 'Lash Remover', category: 'lash', duration: 30, showDuration: false, price: 3000, image: '/images/cat-lash.jpg',
    description: 'Safe and gentle removal of lash extensions.' }),
  t({ name: 'Lash Refill', category: 'lash', duration: 60, showDuration: false, price: 3000, image: '/images/cat-lash.jpg',
    description: 'Maintains a fuller, longer-lasting look.', suitableFor: 'Within 2–3 weeks of your lash appointment.' }),
];

// DEMO PRODUCTS: replace with the Jasmine Beauty Center product catalogue.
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

// Location and phone are from the catalogues. Opening hours are placeholders:
// edit them, and add social links, in Admin › Settings.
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
    address: 'Miri, Sarawak',
    phone: '012-345 6789',
    whatsapp: '60123456789',
    email: '',
    instagram: '',
    facebook: '',
    mapsQuery: 'Miri, Sarawak',
  },
};

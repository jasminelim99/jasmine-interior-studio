// Seed catalogue for MELLE PÂTISSERIE.
// Prices are in sen (RM 18.90 = 1890). Edit this file and run `npm run seed`
// to reset the menu, or manage products live from the Admin Dashboard.
import type { CategorySlug, OptionGroup } from '../shared/types.js';

export interface SeedProduct {
  slug: string;
  name: string;
  category: CategorySlug;
  description: string;
  price: number;
  image: string;
  available?: boolean;
  featured?: boolean;
  options?: OptionGroup[];
}

const cakeSizes: OptionGroup = {
  name: 'Size',
  choices: [
    { label: 'Slice', priceDelta: 0 },
    { label: '6" Whole cake', priceDelta: 10000 },
    { label: '8" Whole cake', priceDelta: 15000 },
  ],
};

const cheesecakeSizes: OptionGroup = {
  name: 'Size',
  choices: [
    { label: 'Slice', priceDelta: 0 },
    { label: '6" Whole cake', priceDelta: 8800 },
  ],
};

const tiramisuSizes: OptionGroup = {
  name: 'Size',
  choices: [
    { label: 'Individual', priceDelta: 0 },
    { label: 'Sharing tray (serves 4)', priceDelta: 3800 },
  ],
};

const gelatoOptions: OptionGroup[] = [
  { name: 'Scoops', choices: [{ label: 'Single', priceDelta: 0 }, { label: 'Double', priceDelta: 600 }] },
  { name: 'Serve in', choices: [{ label: 'Cup', priceDelta: 0 }, { label: 'Waffle cone', priceDelta: 150 }] },
];

const milk: OptionGroup = {
  name: 'Milk',
  choices: [{ label: 'Fresh milk', priceDelta: 0 }, { label: 'Oat milk', priceDelta: 250 }],
};
const temperature: OptionGroup = {
  name: 'Temperature',
  choices: [{ label: 'Hot', priceDelta: 0 }, { label: 'Iced', priceDelta: 100 }],
};

export const SEED_PRODUCTS: SeedProduct[] = [
  // Signature Cakes
  {
    slug: 'strawberry-fraisier', name: 'Strawberry Fraisier', category: 'signature-cakes', featured: true,
    description: 'Vanilla sponge, fresh strawberries and cream.',
    price: 1890, image: '/images/strawberry-fraisier.jpg', options: [cakeSizes],
  },
  {
    slug: 'berry-chantilly-cake', name: 'Berry Chantilly Cake', category: 'signature-cakes',
    description: 'Chiffon sponge with Chantilly cream and berries.',
    price: 1790, image: '/images/berry-chantilly-cake.jpg', options: [cakeSizes],
  },
  {
    slug: 'raspberry-pistachio-cake', name: 'Raspberry Pistachio Cake', category: 'signature-cakes',
    description: 'Pistachio sponge with raspberries and mascarpone.',
    price: 1990, image: '/images/raspberry-pistachio-cake.jpg', options: [cakeSizes],
  },
  {
    slug: 'chocolate-ganache-gateau', name: 'Chocolate Ganache Gâteau', category: 'signature-cakes',
    description: 'Dark chocolate cake with silky ganache.',
    price: 1690, image: '/images/chocolate-ganache-gateau.jpg', options: [cakeSizes],
  },
  {
    slug: 'blackberry-lavender-cake', name: 'Blackberry Lavender Cake', category: 'signature-cakes',
    description: 'Earl Grey sponge, lavender cream and blackberries.',
    price: 1850, image: '/images/blackberry-lavender-cake.jpg', options: [cakeSizes],
  },
  {
    slug: 'hazelnut-praline-cake', name: 'Hazelnut Praline Mousse Cake', category: 'signature-cakes', available: false,
    description: 'Milk chocolate and hazelnut praline mousse.',
    price: 1890, image: '/images/hazelnut-praline-cake.jpg', options: [cakeSizes],
  },

  // Tiramisu
  {
    slug: 'classic-tiramisu', name: 'Classic Tiramisu', category: 'tiramisu', featured: true,
    description: 'Mascarpone layered with coffee-soaked sponge.',
    price: 1690, image: '/images/classic-tiramisu.jpg', options: [tiramisuSizes],
  },
  {
    slug: 'speculoos-tiramisu', name: 'Speculoos Tiramisu Verrine', category: 'tiramisu',
    description: 'Mascarpone cream with spiced speculoos crumble.',
    price: 1490, image: '/images/speculoos-tiramisu.jpg',
  },
  {
    slug: 'strawberry-tiramisu', name: 'Strawberry Tiramisu Pot', category: 'tiramisu',
    description: 'Vanilla mascarpone with fresh strawberries.',
    price: 1550, image: '/images/strawberry-tiramisu.jpg',
  },

  // Cheesecake
  {
    slug: 'basque-cheesecake', name: 'Burnt Basque Cheesecake', category: 'cheesecake', featured: true,
    description: 'Caramelised outside, creamy inside.',
    price: 1790, image: '/images/basque-cheesecake.jpg', options: [cheesecakeSizes],
  },
  {
    slug: 'blueberry-cheesecake', name: 'Blueberry Cheesecake', category: 'cheesecake',
    description: 'Baked vanilla cheesecake with blueberry glaze.',
    price: 1650, image: '/images/blueberry-cheesecake.jpg', options: [cheesecakeSizes],
  },
  {
    slug: 'new-york-cheesecake', name: 'New York Cheesecake', category: 'cheesecake',
    description: 'Rich, smooth and classic.',
    price: 1590, image: '/images/new-york-cheesecake.jpg', options: [cheesecakeSizes],
  },
  {
    slug: 'raspberry-velvet-cheesecake', name: 'Raspberry Velvet Cheesecake', category: 'cheesecake',
    description: 'Raspberry jelly over creamy cheesecake.',
    price: 1750, image: '/images/raspberry-cheesecake.jpg',
  },

  // Pastries
  {
    slug: 'butter-croissant', name: 'Butter Croissant', category: 'pastries',
    description: 'Flaky, buttery and baked every morning.',
    price: 850, image: '/images/butter-croissant.jpg',
  },
  {
    slug: 'almond-croissant', name: 'Almond Croissant', category: 'pastries',
    description: 'Filled with almond cream and toasted almonds.',
    price: 1090, image: '/images/almond-croissant.jpg',
  },
  {
    slug: 'parisian-macarons', name: 'Parisian Macarons', category: 'pastries', featured: true,
    description: 'Six classic flavours in one box.',
    price: 2600, image: '/images/macaron-box.jpg',
    options: [{ name: 'Box', choices: [{ label: '6 pieces', priceDelta: 0 }, { label: '12 pieces', priceDelta: 2200 }] }],
  },
  {
    slug: 'vanilla-bean-macarons', name: 'Vanilla Bean Macaron Trio', category: 'pastries',
    description: 'Three macarons with vanilla bean ganache.',
    price: 1350, image: '/images/vanilla-macarons.jpg',
  },
  {
    slug: 'lemon-meringue-tart', name: 'Lemon Meringue Tart', category: 'pastries',
    description: 'Bright lemon curd with torched meringue.',
    price: 1490, image: '/images/lemon-meringue-tart.jpg',
  },

  // Waffles
  {
    slug: 'belgian-waffle', name: 'Classic Belgian Waffle', category: 'waffles',
    description: 'Crisp outside, fluffy inside.',
    price: 1590, image: '/images/belgian-waffle.jpg',
    options: [{
      name: 'Topping',
      choices: [
        { label: 'Maple & butter', priceDelta: 0 },
        { label: 'Salted caramel', priceDelta: 200 },
        { label: 'Hazelnut chocolate', priceDelta: 300 },
      ],
    }],
  },
  {
    slug: 'raspberry-cream-waffle', name: 'Raspberry Cream Waffle', category: 'waffles', featured: true,
    description: 'Fresh raspberries and vanilla cream.',
    price: 1890, image: '/images/raspberry-waffle.jpg',
  },
  {
    slug: 'waffle-brunch-platter', name: 'Waffle Brunch Platter', category: 'waffles',
    description: 'Two waffles, berries and juice. Serves two.',
    price: 4200, image: '/images/waffle-brunch.jpg',
  },

  // Ice Cream
  {
    slug: 'salted-caramel-gelato', name: 'Salted Caramel Gelato', category: 'ice-cream',
    description: 'Caramel with a pinch of sea salt.',
    price: 1290, image: '/images/salted-caramel-gelato.jpg', options: gelatoOptions,
  },
  {
    slug: 'dark-chocolate-gelato', name: 'Dark Chocolate Gelato', category: 'ice-cream',
    description: 'Intense single-origin cocoa.',
    price: 1290, image: '/images/chocolate-gelato-cone.jpg', options: gelatoOptions,
  },
  {
    slug: 'vanilla-bean-sundae', name: 'Vanilla Bean Sundae', category: 'ice-cream',
    description: 'Vanilla gelato, chocolate sauce and strawberries.',
    price: 1690, image: '/images/vanilla-sundae.jpg',
  },
  {
    slug: 'blackcurrant-sorbet-bar', name: 'Blackcurrant Sorbet Bar', category: 'ice-cream',
    description: 'Refreshing and dairy-free.',
    price: 990, image: '/images/blackcurrant-sorbet.jpg',
  },

  // Beverages
  {
    slug: 'cafe-latte', name: 'Café Latte', category: 'beverages',
    description: 'Espresso with silky steamed milk.',
    price: 1200, image: '/images/cafe-latte.jpg', options: [temperature, milk],
  },
  {
    slug: 'iced-caramel-latte', name: 'Iced Caramel Latte', category: 'beverages',
    description: 'Espresso, milk and house caramel over ice.',
    price: 1450, image: '/images/iced-latte.jpg', options: [milk],
  },
  {
    slug: 'uji-matcha-latte', name: 'Uji Matcha Latte', category: 'beverages', featured: true,
    description: 'Ceremonial-grade matcha, whisked to order.',
    price: 1500, image: '/images/matcha-latte.jpg', options: [temperature, milk],
  },
  {
    slug: 'belgian-hot-chocolate', name: 'Belgian Hot Chocolate', category: 'beverages',
    description: 'Rich Belgian chocolate and steamed milk.',
    price: 1400, image: '/images/hot-chocolate.jpg', options: [milk],
  },
  {
    slug: 'earl-grey-tea', name: 'Earl Grey Tea', category: 'beverages',
    description: 'Bergamot-scented black tea.',
    price: 1000, image: '/images/earl-grey-tea.jpg', options: [temperature],
  },
  {
    slug: 'iced-lemon-tea', name: 'Iced Lemon Tea', category: 'beverages',
    description: 'Black tea with fresh lemon.',
    price: 900, image: '/images/iced-lemon-tea.jpg',
  },
];

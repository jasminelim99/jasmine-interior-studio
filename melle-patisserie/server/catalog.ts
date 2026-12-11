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
    description: 'Our strawberry shortcake, the French way: vanilla génoise, crème mousseline and a crown of fresh strawberries.',
    price: 1890, image: '/images/strawberry-fraisier.jpg', options: [cakeSizes],
  },
  {
    slug: 'berry-chantilly-cake', name: 'Berry Chantilly Cake', category: 'signature-cakes',
    description: 'Light chiffon sponge layered with vanilla Chantilly cream, strawberries and blueberries.',
    price: 1790, image: '/images/berry-chantilly-cake.jpg', options: [cakeSizes],
  },
  {
    slug: 'raspberry-pistachio-cake', name: 'Raspberry Pistachio Cake', category: 'signature-cakes',
    description: 'Pistachio sponge, raspberry compote and mascarpone cream, finished with fresh raspberries.',
    price: 1990, image: '/images/raspberry-pistachio-cake.jpg', options: [cakeSizes],
  },
  {
    slug: 'chocolate-ganache-gateau', name: 'Chocolate Ganache Gâteau', category: 'signature-cakes',
    description: 'Rich dark chocolate cake with 64% ganache and silky chocolate buttercream rosettes.',
    price: 1690, image: '/images/chocolate-ganache-gateau.jpg', options: [cakeSizes],
  },
  {
    slug: 'blackberry-lavender-cake', name: 'Blackberry Lavender Cake', category: 'signature-cakes',
    description: 'Earl Grey sponge with lavender honey cream, topped with blackberries and edible flowers.',
    price: 1850, image: '/images/blackberry-lavender-cake.jpg', options: [cakeSizes],
  },
  {
    slug: 'hazelnut-praline-cake', name: 'Hazelnut Praline Mousse Cake', category: 'signature-cakes', available: false,
    description: 'Milk chocolate and hazelnut praliné mousse over a crisp feuilletine base.',
    price: 1890, image: '/images/hazelnut-praline-cake.jpg', options: [cakeSizes],
  },

  // Tiramisu
  {
    slug: 'classic-tiramisu', name: 'Classic Tiramisu', category: 'tiramisu', featured: true,
    description: 'Espresso-soaked savoiardi, mascarpone cream and a generous dusting of cocoa.',
    price: 1690, image: '/images/classic-tiramisu.jpg', options: [tiramisuSizes],
  },
  {
    slug: 'speculoos-tiramisu', name: 'Speculoos Tiramisu Verrine', category: 'tiramisu',
    description: 'Layers of mascarpone cream and spiced speculoos crumble, served in a glass.',
    price: 1490, image: '/images/speculoos-tiramisu.jpg',
  },
  {
    slug: 'strawberry-tiramisu', name: 'Strawberry Tiramisu Pot', category: 'tiramisu',
    description: 'A summery twist with strawberry-soaked ladyfingers and vanilla mascarpone.',
    price: 1550, image: '/images/strawberry-tiramisu.jpg',
  },

  // Cheesecake
  {
    slug: 'basque-cheesecake', name: 'Burnt Basque Cheesecake', category: 'cheesecake', featured: true,
    description: 'Caramelised outside, creamy centre — served with a blueberry compote.',
    price: 1790, image: '/images/basque-cheesecake.jpg', options: [cheesecakeSizes],
  },
  {
    slug: 'blueberry-cheesecake', name: 'Blueberry Cheesecake', category: 'cheesecake',
    description: 'Baked vanilla cheesecake on a buttery biscuit base, topped with blueberry glaze.',
    price: 1650, image: '/images/blueberry-cheesecake.jpg', options: [cheesecakeSizes],
  },
  {
    slug: 'new-york-cheesecake', name: 'New York Cheesecake', category: 'cheesecake',
    description: 'Dense, tangy and smooth, with a single fresh berry to finish.',
    price: 1590, image: '/images/new-york-cheesecake.jpg', options: [cheesecakeSizes],
  },
  {
    slug: 'raspberry-velvet-cheesecake', name: 'Raspberry Velvet Cheesecake', category: 'cheesecake',
    description: 'Raspberry jelly and no-bake cheesecake over a cocoa sponge base.',
    price: 1750, image: '/images/raspberry-cheesecake.jpg',
  },

  // Pastries
  {
    slug: 'butter-croissant', name: 'Butter Croissant', category: 'pastries',
    description: 'Laminated with French AOP butter for a crisp shell and honeycomb crumb. Baked every morning.',
    price: 850, image: '/images/butter-croissant.jpg',
  },
  {
    slug: 'almond-croissant', name: 'Almond Croissant', category: 'pastries',
    description: 'Twice-baked with frangipane and toasted almonds, dusted with icing sugar.',
    price: 1090, image: '/images/almond-croissant.jpg',
  },
  {
    slug: 'parisian-macarons', name: 'Parisian Macarons', category: 'pastries', featured: true,
    description: 'An assortment of our macarons: vanilla, salted caramel, raspberry, pistachio, lavender and chocolate.',
    price: 2600, image: '/images/macaron-box.jpg',
    options: [{ name: 'Box', choices: [{ label: '6 pieces', priceDelta: 0 }, { label: '12 pieces', priceDelta: 2200 }] }],
  },
  {
    slug: 'vanilla-bean-macarons', name: 'Vanilla Bean Macaron Trio', category: 'pastries',
    description: 'Three delicate macarons filled with Madagascan vanilla bean ganache.',
    price: 1350, image: '/images/vanilla-macarons.jpg',
  },
  {
    slug: 'lemon-meringue-tart', name: 'Lemon Meringue Tart', category: 'pastries',
    description: 'Sweet pastry, bright lemon curd and torched Italian meringue.',
    price: 1490, image: '/images/lemon-meringue-tart.jpg',
  },

  // Waffles
  {
    slug: 'belgian-waffle', name: 'Classic Belgian Waffle', category: 'waffles',
    description: 'Crisp outside, fluffy within. Choose your topping.',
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
    description: 'Belgian waffle with fresh raspberries, vanilla cream and a snow of icing sugar.',
    price: 1890, image: '/images/raspberry-waffle.jpg',
  },
  {
    slug: 'waffle-brunch-platter', name: 'Waffle Brunch Platter', category: 'waffles',
    description: 'Two waffles with seasonal berries, cream, maple syrup and two fresh juices. Serves two.',
    price: 4200, image: '/images/waffle-brunch.jpg',
  },

  // Ice Cream
  {
    slug: 'salted-caramel-gelato', name: 'Salted Caramel Gelato', category: 'ice-cream',
    description: 'Slow-cooked caramel with a pinch of fleur de sel.',
    price: 1290, image: '/images/salted-caramel-gelato.jpg', options: gelatoOptions,
  },
  {
    slug: 'dark-chocolate-gelato', name: 'Dark Chocolate Gelato', category: 'ice-cream',
    description: 'Intense, smooth gelato made with single-origin cocoa.',
    price: 1290, image: '/images/chocolate-gelato-cone.jpg', options: gelatoOptions,
  },
  {
    slug: 'vanilla-bean-sundae', name: 'Vanilla Bean Sundae', category: 'ice-cream',
    description: 'Vanilla gelato, warm chocolate sauce and fresh strawberries.',
    price: 1690, image: '/images/vanilla-sundae.jpg',
  },
  {
    slug: 'blackcurrant-sorbet-bar', name: 'Blackcurrant Sorbet Bar', category: 'ice-cream',
    description: 'A refreshing dairy-free sorbet bar with real blackcurrant.',
    price: 990, image: '/images/blackcurrant-sorbet.jpg',
  },

  // Beverages
  {
    slug: 'cafe-latte', name: 'Café Latte', category: 'beverages',
    description: 'Double espresso with silky steamed milk.',
    price: 1200, image: '/images/cafe-latte.jpg', options: [temperature, milk],
  },
  {
    slug: 'iced-caramel-latte', name: 'Iced Caramel Latte', category: 'beverages',
    description: 'Espresso over ice with milk and house-made caramel.',
    price: 1450, image: '/images/iced-latte.jpg', options: [milk],
  },
  {
    slug: 'uji-matcha-latte', name: 'Uji Matcha Latte', category: 'beverages', featured: true,
    description: 'Ceremonial-grade matcha from Uji, whisked to order.',
    price: 1500, image: '/images/matcha-latte.jpg', options: [temperature, milk],
  },
  {
    slug: 'belgian-hot-chocolate', name: 'Belgian Hot Chocolate', category: 'beverages',
    description: 'Melted Belgian chocolate and steamed milk, gently sweetened.',
    price: 1400, image: '/images/hot-chocolate.jpg', options: [milk],
  },
  {
    slug: 'earl-grey-tea', name: 'Earl Grey Tea', category: 'beverages',
    description: 'Bergamot-scented black tea. Served with milk on the side.',
    price: 1000, image: '/images/earl-grey-tea.jpg', options: [temperature],
  },
  {
    slug: 'iced-lemon-tea', name: 'Iced Lemon Tea', category: 'beverages',
    description: 'Freshly brewed black tea with lemon and lime.',
    price: 900, image: '/images/iced-lemon-tea.jpg',
  },
];

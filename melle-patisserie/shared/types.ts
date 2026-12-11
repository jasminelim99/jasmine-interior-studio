// Types and constants shared by the API server and the React client.

export type CategorySlug =
  | 'signature-cakes'
  | 'tiramisu'
  | 'cheesecake'
  | 'pastries'
  | 'waffles'
  | 'ice-cream'
  | 'beverages';

export interface Category {
  slug: CategorySlug;
  name: string;
  blurb: string;
}

export const CATEGORIES: Category[] = [
  { slug: 'signature-cakes', name: 'Signature Cakes', blurb: 'Layered gâteaux, by the slice or whole.' },
  { slug: 'tiramisu', name: 'Tiramisu', blurb: 'Mascarpone, espresso and cocoa, built by hand.' },
  { slug: 'cheesecake', name: 'Cheesecake', blurb: 'From burnt Basque to silky New York.' },
  { slug: 'pastries', name: 'Pastries', blurb: 'Croissants, macarons and French tarts.' },
  { slug: 'waffles', name: 'Waffles', blurb: 'Crisp Belgian waffles, made to order.' },
  { slug: 'ice-cream', name: 'Ice Cream', blurb: 'Small-batch gelato and sorbet.' },
  { slug: 'beverages', name: 'Beverages', blurb: 'Coffee, matcha, chocolate and tea.' },
];

export interface OptionChoice {
  label: string;
  /** Price added to the base price, in sen (1/100 RM). */
  priceDelta: number;
}

export interface OptionGroup {
  name: string;
  choices: OptionChoice[];
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  category: CategorySlug;
  description: string;
  /** Base price in sen (1/100 RM). */
  price: number;
  image: string;
  available: boolean;
  featured: boolean;
  options: OptionGroup[];
  sortOrder: number;
}

/** Selected choice label for each option group name. */
export type SelectedOptions = Record<string, string>;

export const ORDER_STATUSES = ['pending', 'preparing', 'ready', 'completed'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type OrderType = 'pickup' | 'delivery';

export interface OrderItem {
  productId: number;
  name: string;
  options: SelectedOptions;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerName: string;
  phone: string;
  orderType: OrderType;
  address: string | null;
  instructions: string | null;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OrderRequest {
  customerName: string;
  phone: string;
  orderType: OrderType;
  address?: string;
  instructions?: string;
  items: { productId: number; quantity: number; options: SelectedOptions }[];
}

/** Flat delivery fee in sen. */
export const DELIVERY_FEE = 800;
export const MAX_QTY_PER_LINE = 20;

/** Unit price for a product with the given option selection (unknown choices are ignored). */
export function unitPriceFor(product: Pick<Product, 'price' | 'options'>, selected: SelectedOptions): number {
  let price = product.price;
  for (const group of product.options) {
    const choice = group.choices.find((c) => c.label === selected[group.name]);
    if (choice) price += choice.priceDelta;
  }
  return price;
}

export function defaultOptions(product: Pick<Product, 'options'>): SelectedOptions {
  const out: SelectedOptions = {};
  for (const g of product.options) if (g.choices[0]) out[g.name] = g.choices[0].label;
  return out;
}

export function formatRM(sen: number): string {
  return `RM ${(sen / 100).toFixed(2)}`;
}

/** Shared validation for phone numbers (Malaysian or international). */
export function isValidPhone(phone: string): boolean {
  if (!/^\+?[0-9\s-]+$/.test(phone.trim())) return false;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 9 && digits.length <= 15;
}

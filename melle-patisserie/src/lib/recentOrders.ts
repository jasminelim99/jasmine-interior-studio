// Order numbers placed on this device, so customers can find them again on /track.
const KEY = 'melle.orders.v1';

export function getRecentOrders(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function rememberOrder(orderNumber: string) {
  const next = [orderNumber, ...getRecentOrders().filter((n) => n !== orderNumber)].slice(0, 5);
  localStorage.setItem(KEY, JSON.stringify(next));
}

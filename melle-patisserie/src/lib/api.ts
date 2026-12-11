import type { Category, Order, OrderRequest, OrderStatus, Product } from '../../shared/types';

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

const TOKEN_KEY = 'melle.admin.token';
export const adminToken = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (t: string) => sessionStorage.setItem(TOKEN_KEY, t),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};

async function request<T>(url: string, init: RequestInit & { admin?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init.body) headers['Content-Type'] = 'application/json';
  if (init.admin) {
    const t = adminToken.get();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { ...headers, ...(init.headers as Record<string, string>) } });
  } catch {
    throw new ApiError(0, 'We could not reach the server. Please check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && init.admin) adminToken.clear();
    throw new ApiError(res.status, data.error ?? 'Something went wrong. Please try again.', data.fields);
  }
  return data as T;
}

const json = (b: unknown) => JSON.stringify(b);

export const api = {
  categories: () => request<Category[]>('/api/categories'),
  products: (category?: string) =>
    request<Product[]>(`/api/products${category ? `?category=${encodeURIComponent(category)}` : ''}`),
  product: (slug: string) => request<Product>(`/api/products/${encodeURIComponent(slug)}`),
  placeOrder: (o: OrderRequest) => request<Order>('/api/orders', { method: 'POST', body: json(o) }),
  order: (n: string) => request<Order>(`/api/orders/${encodeURIComponent(n)}`),

  admin: {
    login: (password: string) => request<{ token: string }>('/api/admin/login', { method: 'POST', body: json({ password }) }),
    logout: () => request('/api/admin/logout', { method: 'POST', admin: true }),
    session: () => request('/api/admin/session', { admin: true }),
    orders: (status?: OrderStatus) =>
      request<Order[]>(`/api/admin/orders${status ? `?status=${status}` : ''}`, { admin: true }),
    setStatus: (id: number, status: OrderStatus) =>
      request<Order>(`/api/admin/orders/${id}`, { method: 'PATCH', body: json({ status }), admin: true }),
    products: () => request<Product[]>('/api/admin/products', { admin: true }),
    createProduct: (p: Partial<Product>) =>
      request<Product>('/api/admin/products', { method: 'POST', body: json(p), admin: true }),
    updateProduct: (id: number, p: Partial<Product>) =>
      request<Product>(`/api/admin/products/${id}`, { method: 'PUT', body: json(p), admin: true }),
    upload: (dataUrl: string) =>
      request<{ url: string }>('/api/admin/uploads', { method: 'POST', body: json({ dataUrl }), admin: true }),
  },
};

import type {
  AdminStats,
  Bank,
  LowStockVariant,
  Order,
  Product,
  StorageItem,
  StorageListResponse,
} from './types';

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE = rawApiUrl
  ? rawApiUrl.startsWith('http://') || rawApiUrl.startsWith('https://')
    ? rawApiUrl
    : `https://${rawApiUrl}`
  : '';
const TOKEN_KEY = 'mrseed_admin_token';

export function getToken(): string {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token: string) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'X-Admin-Token': token } : {}),
        ...(init?.headers || {}),
      },
    });
  } catch {
    throw new Error(
      `No se pudo conectar con la API (${API_BASE || 'mismo dominio'}). Verificá VITE_API_URL y que mrseed-api esté activo.`
    );
  }
  if (res.status === 401) {
    setToken('');
    throw new Error('Sesión expirada. Iniciá sesión nuevamente.');
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const adminApi = {
  login: async (email: string, password: string) => {
    const data = await req<{ token: string; email: string; name: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    return data;
  },
  getStats: () => req<AdminStats>('/api/admin/stats'),
  listBanks: () => req<Bank[]>('/api/admin/banks'),
  createBank: (b: Omit<Bank, 'id' | 'product_count'>) =>
    req<Bank>('/api/admin/banks', { method: 'POST', body: JSON.stringify(b) }),
  updateBank: (id: number, b: Omit<Bank, 'id' | 'product_count'>) =>
    req<Bank>(`/api/admin/banks/${id}`, { method: 'PUT', body: JSON.stringify(b) }),
  deleteBank: (id: number) =>
    req<{ status: string }>(`/api/admin/banks/${id}`, { method: 'DELETE' }),

  listProducts: (params?: { category?: string; q?: string }) => {
    const clean: Record<string, string> = {};
    if (params?.category) clean.category = params.category;
    if (params?.q) clean.q = params.q;
    const qs = Object.keys(clean).length ? '?' + new URLSearchParams(clean).toString() : '';
    return req<Product[]>(`/api/admin/products${qs}`);
  },
  createProduct: (p: Omit<Product, 'id'>) =>
    req<Product>('/api/admin/products', { method: 'POST', body: JSON.stringify(p) }),
  updateProduct: (id: number, p: Omit<Product, 'id'>) =>
    req<Product>(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(p) }),
  deleteProduct: (id: number) =>
    req<{ status: string }>(`/api/admin/products/${id}`, { method: 'DELETE' }),

  listVariants: () => req<LowStockVariant[]>('/api/admin/variants'),
  updateVariant: (id: number, body: { price_list: number; price_cash: number; stock: number }) =>
    req<{ status: string }>(`/api/admin/variants/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  listOrders: () => req<Order[]>('/api/admin/orders'),
  updateOrderStatus: (id: number, status: Order['status']) =>
    req<{ status: string }>(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  seedCatalog: () =>
    req<{ status: string; added: { banks: number; products: number; variants: number } }>(
      '/api/admin/seed',
      { method: 'POST' }
    ),

  listStorage: (folder = 'all') =>
    req<StorageListResponse>(`/api/admin/storage?folder=${encodeURIComponent(folder)}`),

  uploadStorage: async (file: File, folder: 'products' | 'banks' = 'products'): Promise<StorageItem> => {
    const token = getToken();
    const form = new FormData();
    form.append('file', file);
    form.append('folder', folder);

    let res: Response;
    try {
      res = await fetch(`${API_BASE}/api/admin/storage/upload`, {
        method: 'POST',
        headers: token ? { 'X-Admin-Token': token } : {},
        body: form,
      });
    } catch {
      throw new Error(`No se pudo conectar con la API (${API_BASE || 'mismo dominio'}).`);
    }
    if (res.status === 401) {
      setToken('');
      throw new Error('Sesión expirada. Iniciá sesión nuevamente.');
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || `Error ${res.status}`);
    }
    return res.json() as Promise<StorageItem>;
  },

  deleteStorage: (path: string) =>
    req<{ status: string }>('/api/admin/storage', {
      method: 'DELETE',
      body: JSON.stringify({ path }),
    }),
};

export function formatARS(amount: number): string {
  return '$' + Math.round(amount).toLocaleString('es-AR');
}

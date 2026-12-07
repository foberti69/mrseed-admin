import type { Bank, BankDetailResponse, CreatedOrder, Product, ProductDetailResponse } from './types';

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE = rawApiUrl
  ? rawApiUrl.startsWith('http://') || rawApiUrl.startsWith('https://')
    ? rawApiUrl
    : `https://${rawApiUrl}`
  : '';

async function fetchJSON<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(errBody.error || `Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getBanks: (originType?: string) => {
    const qs = originType ? `?origin_type=${encodeURIComponent(originType)}` : '';
    return fetchJSON<Bank[]>(`/api/banks${qs}`);
  },
  getBankDetail: (slug: string, params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetchJSON<BankDetailResponse>(`/api/banks/${encodeURIComponent(slug)}${qs}`);
  },
  getProducts: (params?: Record<string, string>) => {
    const clean: Record<string, string> = {};
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v) clean[k] = v;
      }
    }
    const qs = Object.keys(clean).length ? '?' + new URLSearchParams(clean).toString() : '';
    return fetchJSON<Product[]>(`/api/products${qs}`);
  },
  getProductDetail: (slug: string) =>
    fetchJSON<ProductDetailResponse>(`/api/products/${encodeURIComponent(slug)}`),
  createOrder: (payload: {
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    shipping_address: string;
    city: string;
    province: string;
    payment_method: 'transferencia' | 'tarjeta';
    notes: string;
    items: { variant_id: number; quantity: number }[];
  }) =>
    fetchJSON<CreatedOrder>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export function formatARS(amount: number): string {
  return '$' + Math.round(amount).toLocaleString('es-AR');
}

export function seedTypeLabel(type?: string): string {
  switch (type) {
    case 'fotoperiodica':
      return 'Fotoperiódica Feminizada';
    case 'autofloreciente':
      return 'Autofloreciente';
    case 'fast':
      return 'Fast Version';
    case 'regular':
      return 'Regular';
    case 'cbd':
      return 'CBD Terapéutica';
    default:
      return type || 'Feminizada';
  }
}

export function seedTypeShort(type?: string): string {
  switch (type) {
    case 'fotoperiodica':
      return 'Feminizada';
    case 'autofloreciente':
      return 'Autofloreciente';
    case 'fast':
      return 'Fast Version';
    case 'cbd':
      return 'CBD';
    default:
      return 'Fem';
  }
}

export const FALLBACK_IMG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#EEF2EE"/><circle cx="300" cy="270" r="72" fill="#DCE5DE"/><path d="M300 215c26 24 38 56 30 92-36-4-62-26-72-60 16-6 30-16 42-32z" fill="#184D38"/><text x="300" y="395" text-anchor="middle" font-family="Inter,sans-serif" font-size="22" font-weight="600" fill="#184D38">MrSeed</text></svg>`
  );

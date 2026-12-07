export interface Bank {
  id: number;
  name: string;
  slug: string;
  origin_type: 'nacional' | 'importado';
  country: string;
  inase_registered: boolean;
  logo_url: string;
  description: string;
  tagline: string;
  is_active: boolean;
  product_count?: number;
}

export interface ProductVariant {
  id?: number;
  product_id?: number;
  sku: string;
  presentation: string;
  price_list: number;
  price_cash: number;
  stock: number;
}

export interface SeedTechSheet {
  inase_code: string;
  lineage: string;
  seed_type: 'fotoperiodica' | 'autofloreciente' | 'fast' | 'regular' | 'cbd';
  sativa_pct: number;
  indica_pct: number;
  thc_min: number;
  thc_max: number;
  cbd_pct: number;
  flowering_weeks: string;
  harvest_outdoor_sh: string;
  yield_indoor: string;
  yield_outdoor: string;
  height_indoor: string;
  height_outdoor: string;
  terpenes: string[];
  flavors: string[];
  effects: Record<string, number>;
  grow_difficulty: 'facil' | 'media' | 'avanzada';
  recommended_pot_l: number;
  cross_sell_tags: string[];
}

export interface SupplyTechSheet {
  stage: 'enraizamiento' | 'vegetativo' | 'floracion' | 'todo_ciclo';
  composition: string;
  is_organic: boolean;
  specs_json: Record<string, string>;
}

export interface Product {
  id: number;
  category: 'semillas' | 'sustratos' | 'fertilizantes' | 'accesorios';
  subcategory: string;
  bank_id?: number | null;
  bank_name?: string;
  bank_slug?: string;
  brand: string;
  name: string;
  slug: string;
  main_image_url: string;
  gallery_urls: string[];
  short_description: string;
  is_featured: boolean;
  variants: ProductVariant[];
  tech_sheet?: SeedTechSheet | null;
  supply_sheet?: SupplyTechSheet | null;
}

export interface AdminStats {
  total_banks: number;
  active_banks: number;
  total_products: number;
  total_seeds: number;
  total_supplies: number;
  low_stock_count: number;
  total_orders: number;
  pending_orders: number;
  total_revenue_ars: number;
}

export interface LowStockVariant {
  variant_id: number;
  product_id: number;
  product_name: string;
  category: string;
  sku: string;
  presentation: string;
  price_list: number;
  price_cash: number;
  stock: number;
}

export interface OrderItem {
  id: number;
  product_name: string;
  presentation: string;
  sku: string;
  quantity: number;
  unit_price: number;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  city: string;
  province: string;
  payment_method: 'transferencia' | 'tarjeta';
  status: 'pendiente' | 'confirmado' | 'enviado' | 'entregado' | 'cancelado';
  subtotal_list: number;
  total_paid: number;
  discount_amount: number;
  notes: string;
  created_at: string;
  items: OrderItem[];
}

export interface StorageItem {
  name: string;
  path: string;
  url: string;
  size: number;
  mime_type: string;
  updated_at: string;
}

export interface StorageListResponse {
  configured: boolean;
  bucket: string;
  items: StorageItem[];
}

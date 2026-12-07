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
  id: number;
  product_id: number;
  sku: string;
  presentation: string;
  price_list: number;
  price_cash: number;
  stock: number;
}

export interface SeedTechSheet {
  product_id?: number;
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
  product_id?: number;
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

export interface ProductDetailResponse {
  bank?: Bank | null;
  product: Product;
  cross_sell: Product[];
}

export interface BankDetailResponse {
  bank: Bank;
  products: Product[];
}

export interface CartItem {
  variantId: number;
  productId: number;
  productSlug: string;
  productName: string;
  brand: string;
  imageUrl: string;
  presentation: string;
  sku: string;
  priceList: number;
  priceCash: number;
  stock: number;
  quantity: number;
}

export interface CreatedOrder {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  payment_method: 'transferencia' | 'tarjeta';
  status: string;
  subtotal_list: number;
  total_paid: number;
  discount_amount: number;
}

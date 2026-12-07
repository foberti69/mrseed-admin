PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS banks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    origin_type TEXT NOT NULL CHECK (origin_type IN ('nacional', 'importado')),
    country TEXT NOT NULL,
    inase_registered INTEGER NOT NULL DEFAULT 0,
    logo_url TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    tagline TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL CHECK (category IN ('semillas', 'sustratos', 'fertilizantes', 'accesorios')),
    subcategory TEXT NOT NULL DEFAULT '',
    bank_id INTEGER REFERENCES banks(id) ON DELETE SET NULL,
    brand TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    main_image_url TEXT NOT NULL DEFAULT '',
    gallery_urls TEXT NOT NULL DEFAULT '[]',
    short_description TEXT NOT NULL DEFAULT '',
    is_featured INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_variants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku TEXT NOT NULL UNIQUE,
    presentation TEXT NOT NULL,
    price_list REAL NOT NULL,
    price_cash REAL NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS seeds_tech_sheets (
    product_id INTEGER PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    inase_code TEXT NOT NULL DEFAULT '',
    lineage TEXT NOT NULL DEFAULT '',
    seed_type TEXT NOT NULL CHECK (seed_type IN ('fotoperiodica', 'autofloreciente', 'fast', 'regular', 'cbd')),
    sativa_pct INTEGER NOT NULL DEFAULT 50,
    indica_pct INTEGER NOT NULL DEFAULT 50,
    thc_min REAL NOT NULL DEFAULT 0,
    thc_max REAL NOT NULL DEFAULT 0,
    cbd_pct REAL NOT NULL DEFAULT 0.1,
    flowering_weeks TEXT NOT NULL DEFAULT '',
    harvest_outdoor_sh TEXT NOT NULL DEFAULT '',
    yield_indoor TEXT NOT NULL DEFAULT '',
    yield_outdoor TEXT NOT NULL DEFAULT '',
    height_indoor TEXT NOT NULL DEFAULT '',
    height_outdoor TEXT NOT NULL DEFAULT '',
    terpenes TEXT NOT NULL DEFAULT '[]',
    flavors TEXT NOT NULL DEFAULT '[]',
    effects TEXT NOT NULL DEFAULT '{}',
    grow_difficulty TEXT NOT NULL DEFAULT 'media' CHECK (grow_difficulty IN ('facil', 'media', 'avanzada')),
    recommended_pot_l INTEGER NOT NULL DEFAULT 15,
    cross_sell_tags TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS supplies_tech_sheets (
    product_id INTEGER PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    stage TEXT NOT NULL DEFAULT 'todo_ciclo' CHECK (stage IN ('enraizamiento', 'vegetativo', 'floracion', 'todo_ciclo')),
    composition TEXT NOT NULL DEFAULT '',
    is_organic INTEGER NOT NULL DEFAULT 0,
    specs_json TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL DEFAULT '',
    shipping_address TEXT NOT NULL,
    city TEXT NOT NULL,
    province TEXT NOT NULL,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('transferencia', 'tarjeta')),
    status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'confirmado', 'enviado', 'entregado', 'cancelado')),
    subtotal_list REAL NOT NULL,
    total_paid REAL NOT NULL,
    discount_amount REAL NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL,
    variant_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    presentation TEXT NOT NULL,
    sku TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_bank_id ON products(bank_id);
CREATE INDEX IF NOT EXISTS idx_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

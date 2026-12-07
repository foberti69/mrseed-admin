-- MrSeed PostgreSQL / Supabase Schema
-- Compatible with Supabase PostgreSQL 15+ (Direct & Transaction Pooler)

CREATE TABLE IF NOT EXISTS banks (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    origin_type VARCHAR(20) NOT NULL CHECK (origin_type IN ('nacional', 'importado')),
    country VARCHAR(80) NOT NULL,
    inase_registered BOOLEAN NOT NULL DEFAULT FALSE,
    logo_url TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    tagline TEXT NOT NULL DEFAULT '',
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS products (
    id BIGSERIAL PRIMARY KEY,
    category VARCHAR(30) NOT NULL CHECK (category IN ('semillas', 'sustratos', 'fertilizantes', 'accesorios')),
    subcategory VARCHAR(80) NOT NULL DEFAULT '',
    bank_id BIGINT REFERENCES banks(id) ON DELETE SET NULL,
    brand VARCHAR(100) NOT NULL DEFAULT '',
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(150) NOT NULL UNIQUE,
    main_image_url TEXT NOT NULL DEFAULT '',
    gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    short_description TEXT NOT NULL DEFAULT '',
    is_featured BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS product_variants (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku VARCHAR(60) NOT NULL UNIQUE,
    presentation VARCHAR(60) NOT NULL,
    price_list DOUBLE PRECISION NOT NULL,
    price_cash DOUBLE PRECISION NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS seeds_tech_sheets (
    product_id BIGINT PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    inase_code VARCHAR(60) NOT NULL DEFAULT '',
    lineage VARCHAR(250) NOT NULL DEFAULT '',
    seed_type VARCHAR(30) NOT NULL CHECK (seed_type IN ('fotoperiodica', 'autofloreciente', 'fast', 'regular', 'cbd')),
    sativa_pct INTEGER NOT NULL DEFAULT 50,
    indica_pct INTEGER NOT NULL DEFAULT 50,
    thc_min DOUBLE PRECISION NOT NULL DEFAULT 0,
    thc_max DOUBLE PRECISION NOT NULL DEFAULT 0,
    cbd_pct DOUBLE PRECISION NOT NULL DEFAULT 0.1,
    flowering_weeks VARCHAR(50) NOT NULL DEFAULT '',
    harvest_outdoor_sh VARCHAR(60) NOT NULL DEFAULT '',
    yield_indoor VARCHAR(60) NOT NULL DEFAULT '',
    yield_outdoor VARCHAR(60) NOT NULL DEFAULT '',
    height_indoor VARCHAR(40) NOT NULL DEFAULT '',
    height_outdoor VARCHAR(40) NOT NULL DEFAULT '',
    terpenes JSONB NOT NULL DEFAULT '[]'::jsonb,
    flavors JSONB NOT NULL DEFAULT '[]'::jsonb,
    effects JSONB NOT NULL DEFAULT '{}'::jsonb,
    grow_difficulty VARCHAR(20) NOT NULL DEFAULT 'media' CHECK (grow_difficulty IN ('facil', 'media', 'avanzada')),
    recommended_pot_l INTEGER NOT NULL DEFAULT 15,
    cross_sell_tags JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS supplies_tech_sheets (
    product_id BIGINT PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    stage VARCHAR(30) NOT NULL DEFAULT 'todo_ciclo' CHECK (stage IN ('enraizamiento', 'vegetativo', 'floracion', 'todo_ciclo')),
    composition TEXT NOT NULL DEFAULT '',
    is_organic BOOLEAN NOT NULL DEFAULT FALSE,
    specs_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS orders (
    id BIGSERIAL PRIMARY KEY,
    order_number VARCHAR(40) NOT NULL UNIQUE,
    customer_name VARCHAR(150) NOT NULL,
    customer_email VARCHAR(150) NOT NULL,
    customer_phone VARCHAR(50) NOT NULL DEFAULT '',
    shipping_address TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    province VARCHAR(100) NOT NULL,
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('transferencia', 'tarjeta')),
    status VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'confirmado', 'enviado', 'entregado', 'cancelado')),
    subtotal_list DOUBLE PRECISION NOT NULL,
    total_paid DOUBLE PRECISION NOT NULL,
    discount_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL,
    variant_id BIGINT NOT NULL,
    product_name VARCHAR(150) NOT NULL,
    presentation VARCHAR(60) NOT NULL,
    sku VARCHAR(60) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DOUBLE PRECISION NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_bank_id ON products(bank_id);
CREATE INDEX IF NOT EXISTS idx_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

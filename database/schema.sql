-- PostgreSQL Schema for coffee_shop_db
-- Khop 100% voi EF Core + EFCore.NamingConventions (snake_case)
-- Cach dung:
--   1. Tao database: CREATE DATABASE coffee_shop_db;
--   2. Ket noi vao coffee_shop_db va chay file nay (hoac de API tu EnsureCreated khi chay Development).

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(200) NOT NULL UNIQUE,
    phone_number VARCHAR(20) NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    role INTEGER NOT NULL DEFAULT 0, -- 0: Customer, 1: Staff, 2: Admin
    loyalty_points INTEGER NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    refresh_token TEXT NULL,
    refresh_token_expiry_time TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    description TEXT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    name VARCHAR(200) NOT NULL,
    description TEXT NULL,
    image_url TEXT NULL,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS ix_products_category_id ON products(category_id);

CREATE TABLE IF NOT EXISTS product_variants (
    id UUID PRIMARY KEY,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    size_name VARCHAR(30) NOT NULL,
    price NUMERIC(18,2) NOT NULL CHECK (price >= 0),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS ix_product_variants_product_id ON product_variants(product_id);

CREATE TABLE IF NOT EXISTS toppings (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    price NUMERIC(18,2) NOT NULL CHECK (price >= 0),
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS cafe_tables (
    id UUID PRIMARY KEY,
    table_code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(80) NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 4 CHECK (capacity > 0),
    status INTEGER NOT NULL DEFAULT 0, -- 0: Available, 1: Occupied, 2: Reserved
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS vouchers (
    id UUID PRIMARY KEY,
    code VARCHAR(40) NOT NULL UNIQUE,
    discount_percent INTEGER NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 100),
    max_discount_amount NUMERIC(18,2) NOT NULL CHECK (max_discount_amount >= 0),
    min_order_amount NUMERIC(18,2) NOT NULL CHECK (min_order_amount >= 0),
    remaining_quantity INTEGER NOT NULL CHECK (remaining_quantity >= 0),
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY,
    order_code VARCHAR(40) NOT NULL UNIQUE,
    user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    table_id UUID NULL REFERENCES cafe_tables(id) ON DELETE SET NULL,
    voucher_id UUID NULL REFERENCES vouchers(id) ON DELETE SET NULL,
    order_type INTEGER NOT NULL, -- 0: DineIn, 1: TakeAway, 2: Delivery
    status INTEGER NOT NULL DEFAULT 0, -- 0: Pending, 1: Confirmed, 2: Brewing, 3: Ready, 4: Completed, 5: Cancelled
    sub_total NUMERIC(18,2) NOT NULL CHECK (sub_total >= 0),
    discount_amount NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    total_amount NUMERIC(18,2) NOT NULL CHECK (total_amount >= 0),
    note TEXT NULL,
    delivery_address TEXT NULL,
    customer_name TEXT NULL,
    customer_phone TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS ix_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS ix_orders_table_id ON orders(table_id);
CREATE INDEX IF NOT EXISTS ix_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS ix_orders_created_at ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_variant_id UUID NOT NULL,
    product_name VARCHAR(200) NOT NULL,
    size_name VARCHAR(30) NOT NULL,
    unit_price NUMERIC(18,2) NOT NULL CHECK (unit_price >= 0),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    ice_level INTEGER NOT NULL DEFAULT 100 CHECK (ice_level >= 0 AND ice_level <= 100),
    sugar_level INTEGER NOT NULL DEFAULT 100 CHECK (sugar_level >= 0 AND sugar_level <= 100),
    note TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS ix_order_items_order_id ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_item_toppings (
    id UUID PRIMARY KEY,
    order_item_id UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
    topping_id UUID NOT NULL,
    topping_name VARCHAR(120) NOT NULL,
    topping_price NUMERIC(18,2) NOT NULL CHECK (topping_price >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS ix_order_item_toppings_order_item_id ON order_item_toppings(order_item_id);

CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
    method INTEGER NOT NULL DEFAULT 0, -- 0: Cash, 1: VietQR, 2: VNPay, 3: MoMo
    status INTEGER NOT NULL DEFAULT 0, -- 0: Unpaid, 1: Paid, 2: Refunded
    amount NUMERIC(18,2) NOT NULL CHECK (amount >= 0),
    transaction_ref TEXT NULL,
    paid_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL
);

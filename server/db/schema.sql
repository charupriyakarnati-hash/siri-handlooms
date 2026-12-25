-- =====================================================================
-- Siri Handlooms — PostgreSQL Relational Schema
-- Supports both PostgreSQL 14+ (Docker / Supabase / Neon / RDS)
-- and embedded PGlite PostgreSQL 16 for zero-setup local dev.
-- =====================================================================

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id              BIGSERIAL PRIMARY KEY,
  name            TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  phone           TEXT,
  password_hash   TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Addresses
CREATE TABLE IF NOT EXISTS addresses (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name       TEXT NOT NULL,
  phone           TEXT NOT NULL,
  address_line    TEXT NOT NULL,
  city            TEXT NOT NULL,
  state           TEXT NOT NULL,
  pincode         TEXT NOT NULL,
  is_default      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_addresses_user_id ON addresses(user_id);

-- 3. Products
CREATE TABLE IF NOT EXISTS products (
  id                BIGSERIAL PRIMARY KEY,
  slug              TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  category          TEXT NOT NULL,
  category_label    TEXT NOT NULL,
  description       TEXT NOT NULL,
  highlights        JSONB NOT NULL DEFAULT '[]'::jsonb,
  images            JSONB NOT NULL DEFAULT '[]'::jsonb,
  color             TEXT NOT NULL,
  color_hex         TEXT NOT NULL DEFAULT '#7A1C1C',
  origin            TEXT NOT NULL DEFAULT 'Telangana, India',
  care_instructions TEXT NOT NULL DEFAULT 'Dry Clean Only',
  badge             TEXT,
  is_best_seller    BOOLEAN NOT NULL DEFAULT FALSE,
  is_new            BOOLEAN NOT NULL DEFAULT FALSE,
  rating            NUMERIC(2,1) NOT NULL DEFAULT 4.8,
  review_count      INTEGER NOT NULL DEFAULT 0,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);

-- 4. Product Variants (SKU, fabric, length, stock_qty, price_inr)
CREATE TABLE IF NOT EXISTS product_variants (
  id                  BIGSERIAL PRIMARY KEY,
  product_id          BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku                 TEXT NOT NULL UNIQUE,
  fabric              TEXT NOT NULL,
  length              TEXT NOT NULL,
  weight              TEXT,
  price_inr           INTEGER NOT NULL CHECK (price_inr >= 0),
  original_price_inr  INTEGER NOT NULL CHECK (original_price_inr >= 0),
  -- Hard DB constraint prevents negative stock / overselling even under concurrency
  stock_qty           INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  is_default          BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_variants_sku ON product_variants(sku);

-- 5. Cart Items (supports both authenticated users & guest session_id)
CREATE TABLE IF NOT EXISTS cart_items (
  id          BIGSERIAL PRIMARY KEY,
  user_id     BIGINT REFERENCES users(id) ON DELETE CASCADE,
  session_id  TEXT,
  product_id  BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id  BIGINT NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (user_id IS NOT NULL OR session_id IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_user_variant
  ON cart_items(user_id, variant_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_session_variant
  ON cart_items(session_id, variant_id) WHERE user_id IS NULL AND session_id IS NOT NULL;

-- 6. Wishlist Items
CREATE TABLE IF NOT EXISTS wishlist_items (
  id          BIGSERIAL PRIMARY KEY,
  user_id     BIGINT REFERENCES users(id) ON DELETE CASCADE,
  session_id  TEXT,
  product_id  BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (user_id IS NOT NULL OR session_id IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_wishlist_user_product
  ON wishlist_items(user_id, product_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_wishlist_session_product
  ON wishlist_items(session_id, product_id) WHERE user_id IS NULL AND session_id IS NOT NULL;

-- 7. Coupons
CREATE TABLE IF NOT EXISTS coupons (
  id                BIGSERIAL PRIMARY KEY,
  code              TEXT NOT NULL UNIQUE,
  description       TEXT NOT NULL,
  discount_type     TEXT NOT NULL DEFAULT 'percent' CHECK (discount_type IN ('percent', 'flat')),
  discount_value    INTEGER NOT NULL CHECK (discount_value > 0),
  min_subtotal_inr  INTEGER NOT NULL DEFAULT 0 CHECK (min_subtotal_inr >= 0),
  max_discount_inr  INTEGER,
  usage_limit       INTEGER,
  used_count        INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Orders
CREATE TABLE IF NOT EXISTS orders (
  id                    BIGSERIAL PRIMARY KEY,
  order_number          TEXT NOT NULL UNIQUE,
  user_id               BIGINT REFERENCES users(id) ON DELETE SET NULL,
  customer_name         TEXT NOT NULL,
  customer_email        TEXT NOT NULL,
  customer_phone        TEXT NOT NULL,
  shipping_address_json JSONB NOT NULL,
  payment_method        TEXT NOT NULL CHECK (payment_method IN ('razorpay', 'cod')),
  payment_status        TEXT NOT NULL DEFAULT 'pending'
                        CHECK (payment_status IN ('pending', 'paid', 'failed', 'cod_pending', 'refunded')),
  fulfillment_status    TEXT NOT NULL DEFAULT 'placed'
                        CHECK (fulfillment_status IN ('placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
  razorpay_order_id     TEXT UNIQUE,
  razorpay_payment_id   TEXT,
  razorpay_signature    TEXT,
  subtotal_inr          INTEGER NOT NULL CHECK (subtotal_inr >= 0),
  discount_inr          INTEGER NOT NULL DEFAULT 0 CHECK (discount_inr >= 0),
  coupon_code           TEXT,
  shipping_inr          INTEGER NOT NULL DEFAULT 0 CHECK (shipping_inr >= 0),
  grand_total_inr       INTEGER NOT NULL CHECK (grand_total_inr >= 0),
  inventory_deducted    BOOLEAN NOT NULL DEFAULT FALSE,
  notes                 TEXT,
  estimated_delivery    TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(payment_status, fulfillment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

-- 9. Order Items (immutable snapshot at purchase time)
CREATE TABLE IF NOT EXISTS order_items (
  id              BIGSERIAL PRIMARY KEY,
  order_id        BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id      BIGINT REFERENCES products(id) ON DELETE SET NULL,
  variant_id      BIGINT REFERENCES product_variants(id) ON DELETE SET NULL,
  sku             TEXT NOT NULL,
  product_name    TEXT NOT NULL,
  fabric          TEXT NOT NULL,
  length          TEXT NOT NULL,
  image_url       TEXT,
  unit_price_inr  INTEGER NOT NULL CHECK (unit_price_inr >= 0),
  quantity        INTEGER NOT NULL CHECK (quantity > 0),
  line_total_inr  INTEGER NOT NULL CHECK (line_total_inr >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- 10. Webhook Events (idempotency log for Razorpay webhooks)
CREATE TABLE IF NOT EXISTS webhook_events (
  id           BIGSERIAL PRIMARY KEY,
  provider     TEXT NOT NULL DEFAULT 'razorpay',
  event_id     TEXT NOT NULL UNIQUE,
  event_type   TEXT NOT NULL,
  payload_json JSONB NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Email Notifications Outbox (audit log + SMTP fallback preview)
CREATE TABLE IF NOT EXISTS email_notifications (
  id           BIGSERIAL PRIMARY KEY,
  order_id     BIGINT REFERENCES orders(id) ON DELETE SET NULL,
  recipient    TEXT NOT NULL,
  subject      TEXT NOT NULL,
  body_text    TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'logged' CHECK (status IN ('sent', 'logged', 'failed')),
  provider_msg TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

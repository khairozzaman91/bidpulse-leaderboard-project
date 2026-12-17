CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users table (for Auth & Privacy)
CREATE TABLE IF NOT EXISTS users (
    id            BIGSERIAL    PRIMARY KEY,
    email         TEXT         NOT NULL UNIQUE,
    password_hash TEXT         NOT NULL,
    role          TEXT         NOT NULL DEFAULT 'user',
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. Listings table (linked to users)
CREATE TABLE IF NOT EXISTS listings (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    title             VARCHAR(80)  NOT NULL,
    tagline           VARCHAR(100) NOT NULL,
    url               TEXT         NOT NULL UNIQUE,
    preview_image_url TEXT,
    favicon_url       TEXT,
    category          VARCHAR(32)  NOT NULL,
    promo_code        VARCHAR(30),
    promo_discount    VARCHAR(40),
    founder_x_handle  VARCHAR(50),
    founder_email     VARCHAR(120) NOT NULL,
    all_time_spent    INTEGER      NOT NULL DEFAULT 0 CHECK (all_time_spent >= 0),
    weekly_spent      INTEGER      NOT NULL DEFAULT 0 CHECK (weekly_spent >= 0),
    daily_spent       INTEGER      NOT NULL DEFAULT 0 CHECK (daily_spent >= 0),
    boost_count       INTEGER      NOT NULL DEFAULT 0 CHECK (boost_count >= 0),
    clicks_count      INTEGER      NOT NULL DEFAULT 0 CHECK (clicks_count >= 0),
    last_bid_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

ALTER TABLE listings
    ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE SET NULL;

-- 3. Bid Transactions table (linked to users & listings)
CREATE TABLE IF NOT EXISTS bid_transactions (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    listing_id       UUID         NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    amount_usd       INTEGER      NOT NULL CHECK (amount_usd > 0),
    gateway_order_id VARCHAR(120) NOT NULL UNIQUE,
    status           VARCHAR(20)  NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

ALTER TABLE bid_transactions
    ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE SET NULL;

-- 4. Listing Boosts table
CREATE TABLE IF NOT EXISTS listing_boosts (
    id            BIGSERIAL    PRIMARY KEY,
    listing_id    UUID         NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    voter_ip_hash VARCHAR(128) NOT NULL,
    boosted_date  DATE         NOT NULL DEFAULT CURRENT_DATE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (listing_id, voter_ip_hash, boosted_date)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_users_email
    ON users (email);

CREATE INDEX IF NOT EXISTS idx_listings_user_id
    ON listings (user_id);

CREATE INDEX IF NOT EXISTS idx_listings_daily_rank
    ON listings (daily_spent DESC, last_bid_at ASC)
    WHERE is_active = TRUE AND all_time_spent > 0;

CREATE INDEX IF NOT EXISTS idx_listings_weekly_rank
    ON listings (weekly_spent DESC, last_bid_at ASC)
    WHERE is_active = TRUE AND all_time_spent > 0;

CREATE INDEX IF NOT EXISTS idx_listings_all_time_rank
    ON listings (all_time_spent DESC, last_bid_at ASC)
    WHERE is_active = TRUE AND all_time_spent > 0;

CREATE INDEX IF NOT EXISTS idx_listings_category
    ON listings (category)
    WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_bid_transactions_listing_id
    ON bid_transactions (listing_id);

CREATE INDEX IF NOT EXISTS idx_bid_transactions_user_id
    ON bid_transactions (user_id);
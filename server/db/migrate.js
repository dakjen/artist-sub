const { sql } = require("./client");

async function migrate() {
  console.log("Running migrations...");

  // ── Users ──────────────────────────────────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email                 TEXT UNIQUE NOT NULL,
      password              TEXT NOT NULL,
      role                  TEXT NOT NULL CHECK (role IN ('artist', 'subscriber')),
      name                  TEXT NOT NULL,
      handle                TEXT UNIQUE,
      bio                   TEXT,
      avatar_url            TEXT,
      -- Shipping / contact (subscribers)
      phone                 TEXT,
      shipping_name         TEXT,
      shipping_line1        TEXT,
      shipping_line2        TEXT,
      shipping_city         TEXT,
      shipping_state        TEXT,
      shipping_postal_code  TEXT,
      shipping_country      TEXT DEFAULT 'US',
      -- Stripe
      stripe_customer_id    TEXT,
      stripe_account_id     TEXT,
      created_at            TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  // ── Plans ──────────────────────────────────────────────────────────────
  // tier: 'regular' | 'charity' | 'free'
  // charity tier: subscriber pays charity_price, sponsors one free slot
  // free tier: waitlisted — activated when matched to a charity subscriber
  await sql`
    CREATE TABLE IF NOT EXISTS plans (
      id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      artist_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      tier              TEXT NOT NULL DEFAULT 'regular'
                          CHECK (tier IN ('regular', 'charity', 'free')),
      price             INTEGER NOT NULL DEFAULT 0, -- in cents (0 for free tier)
      description       TEXT,
      stripe_price_id   TEXT,
      active            BOOLEAN DEFAULT true,
      created_at        TIMESTAMPTZ DEFAULT NOW(),
      -- Each artist can only have one plan per tier
      UNIQUE(artist_id, tier)
    )
  `;

  // ── Artworks / drop items ──────────────────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS artworks (
      id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      artist_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title         TEXT NOT NULL,
      medium        TEXT,
      description   TEXT,
      price         INTEGER NOT NULL DEFAULT 0, -- in cents (0 = subscription-only)
      edition_size  INTEGER,
      edition_sold  INTEGER DEFAULT 0,
      image_url     TEXT,
      status        TEXT NOT NULL DEFAULT 'available'
                      CHECK (status IN ('available', 'sold', 'draft')),
      is_drop       BOOLEAN DEFAULT false, -- true = this month's drop piece
      drop_date     TIMESTAMPTZ,
      created_at    TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  // ── Subscriptions ──────────────────────────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      subscriber_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      artist_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_id                 UUID NOT NULL REFERENCES plans(id),
      stripe_subscription_id  TEXT,
      status                  TEXT NOT NULL DEFAULT 'active'
                                CHECK (status IN ('active', 'cancelled', 'past_due', 'waitlisted')),
      current_period_end      TIMESTAMPTZ,
      created_at              TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(subscriber_id, artist_id)
    )
  `;

  // ── Charity matches ────────────────────────────────────────────────────
  // Links a charity subscriber to the free subscriber they're sponsoring
  await sql`
    CREATE TABLE IF NOT EXISTS charity_matches (
      id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      charity_subscription_id UUID NOT NULL REFERENCES subscriptions(id),
      free_subscription_id    UUID NOT NULL REFERENCES subscriptions(id),
      artist_id               UUID NOT NULL REFERENCES users(id),
      matched_at              TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(charity_subscription_id),
      UNIQUE(free_subscription_id)
    )
  `;

  // ── Orders ─────────────────────────────────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      subscriber_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      artist_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      artwork_id                UUID REFERENCES artworks(id),
      subscription_id           UUID REFERENCES subscriptions(id),
      amount                    INTEGER NOT NULL DEFAULT 0, -- in cents
      stripe_payment_intent_id  TEXT,
      status                    TEXT NOT NULL DEFAULT 'processing'
                                  CHECK (status IN ('processing', 'shipped', 'delivered', 'cancelled')),
      tracking_number           TEXT,
      tracking_url              TEXT,
      -- Snapshot of shipping address at time of order
      shipping_snapshot         JSONB,
      notes                     TEXT,
      created_at                TIMESTAMPTZ DEFAULT NOW(),
      updated_at                TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  // ── Order events (tracking timeline) ──────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS order_events (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      status      TEXT NOT NULL,
      note        TEXT,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  // ── Notifications ──────────────────────────────────────────────────────
  await sql`
    CREATE TABLE IF NOT EXISTS notifications (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title       TEXT NOT NULL,
      body        TEXT NOT NULL,
      type        TEXT NOT NULL,
      read        BOOLEAN DEFAULT false,
      data        JSONB,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  console.log("✅ Migrations complete");
  process.exit(0);
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});

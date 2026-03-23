const express = require("express");
const { sql } = require("../db/client");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

// GET /subscriptions — list current user's subscriptions
router.get("/", requireAuth, async (req, res) => {
  try {
    const subscriptions = await sql`
      SELECT s.*,
        u.name AS artist_name, u.handle AS artist_handle, u.bio AS artist_bio, u.avatar_url AS artist_avatar,
        p.tier AS plan_tier, p.price AS plan_price,
        cm.id AS charity_match_id
      FROM subscriptions s
      JOIN users u ON s.artist_id = u.id
      JOIN plans p ON s.plan_id = p.id
      LEFT JOIN charity_matches cm ON cm.charity_subscription_id = s.id
      WHERE s.subscriber_id = ${req.user.id}
      ORDER BY s.created_at DESC
    `;
    res.json({ subscriptions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// POST /subscriptions — subscribe to an artist's plan
router.post("/", requireAuth, async (req, res) => {
  const { plan_id } = req.body;
  if (!plan_id) return res.status(400).json({ error: "plan_id required" });

  try {
    const [plan] = await sql`SELECT * FROM plans WHERE id = ${plan_id} AND active = true`;
    if (!plan) return res.status(404).json({ error: "Plan not found or inactive" });

    const isFree = plan.tier === "free";
    const status = isFree ? "waitlisted" : "active";

    const [sub] = await sql`
      INSERT INTO subscriptions (subscriber_id, artist_id, plan_id, status)
      VALUES (${req.user.id}, ${plan.artist_id}, ${plan_id}, ${status})
      RETURNING *
    `;

    // If charity tier, try to match with a waitlisted free subscriber
    if (plan.tier === "charity") {
      const [waitlisted] = await sql`
        SELECT s.* FROM subscriptions s
        JOIN plans p ON s.plan_id = p.id
        WHERE s.artist_id = ${plan.artist_id}
          AND p.tier = 'free'
          AND s.status = 'waitlisted'
          AND s.id NOT IN (SELECT free_subscription_id FROM charity_matches)
        ORDER BY s.created_at ASC
        LIMIT 1
      `;

      if (waitlisted) {
        await sql`
          INSERT INTO charity_matches (charity_subscription_id, free_subscription_id, artist_id)
          VALUES (${sub.id}, ${waitlisted.id}, ${plan.artist_id})
        `;
        await sql`UPDATE subscriptions SET status = 'active' WHERE id = ${waitlisted.id}`;

        // Notify the free subscriber
        await sql`
          INSERT INTO notifications (user_id, title, body, type)
          VALUES (
            ${waitlisted.subscriber_id},
            'You''ve been activated!',
            'A charity subscriber is now sponsoring your subscription. Welcome aboard!',
            'charity_match'
          )
        `;
      }
    }

    res.status(201).json({ subscription: sub });
  } catch (err) {
    if (err.message?.includes("unique")) {
      return res.status(409).json({ error: "Already subscribed to this artist" });
    }
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// DELETE /subscriptions/:id — cancel subscription
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const [sub] = await sql`
      SELECT s.*, p.tier AS plan_tier
      FROM subscriptions s
      JOIN plans p ON s.plan_id = p.id
      WHERE s.id = ${req.params.id} AND s.subscriber_id = ${req.user.id}
    `;
    if (!sub) return res.status(404).json({ error: "Not found" });

    await sql`UPDATE subscriptions SET status = 'cancelled' WHERE id = ${req.params.id}`;

    // If charity tier, deactivate matched free subscriber
    if (sub.plan_tier === "charity") {
      const [match] = await sql`
        SELECT * FROM charity_matches WHERE charity_subscription_id = ${sub.id}
      `;
      if (match) {
        await sql`UPDATE subscriptions SET status = 'waitlisted' WHERE id = ${match.free_subscription_id}`;
        await sql`DELETE FROM charity_matches WHERE id = ${match.id}`;

        const [freeSub] = await sql`SELECT * FROM subscriptions WHERE id = ${match.free_subscription_id}`;
        if (freeSub) {
          await sql`
            INSERT INTO notifications (user_id, title, body, type)
            VALUES (
              ${freeSub.subscriber_id},
              'Subscription paused',
              'Your sponsor cancelled — you''re back on the waitlist. We''ll match you again soon.',
              'charity_cancelled'
            )
          `;
        }
      }
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /subscriptions/plans/:artistId — get artist's plans
router.get("/plans/:artistId", async (req, res) => {
  try {
    const plans = await sql`
      SELECT * FROM plans
      WHERE artist_id = ${req.params.artistId}
      ORDER BY
        CASE tier WHEN 'regular' THEN 1 WHEN 'charity' THEN 2 WHEN 'free' THEN 3 END
    `;
    res.json({ plans });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// POST /subscriptions/plans — upsert a plan (artist)
router.post("/plans", requireAuth, requireRole("artist"), async (req, res) => {
  const { tier, price, description } = req.body;
  if (!tier) return res.status(400).json({ error: "tier required" });

  try {
    const [plan] = await sql`
      INSERT INTO plans (artist_id, tier, price, description)
      VALUES (${req.user.id}, ${tier}, ${price || 0}, ${description || null})
      ON CONFLICT (artist_id, tier)
      DO UPDATE SET price = ${price || 0}, description = ${description || null}, active = true
      RETURNING *
    `;
    res.json({ plan });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// PATCH /subscriptions/plans/:tier — update plan (toggle active, etc.)
router.patch("/plans/:tier", requireAuth, requireRole("artist"), async (req, res) => {
  const { active, price, description } = req.body;
  try {
    const [plan] = await sql`
      UPDATE plans SET
        active      = COALESCE(${active ?? null}, active),
        price       = COALESCE(${price ?? null}, price),
        description = COALESCE(${description ?? null}, description)
      WHERE artist_id = ${req.user.id} AND tier = ${req.params.tier}
      RETURNING *
    `;
    if (!plan) return res.status(404).json({ error: "Plan not found" });
    res.json({ plan });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /subscriptions/waitlist — artist's free waitlist
router.get("/waitlist", requireAuth, requireRole("artist"), async (req, res) => {
  try {
    const waitlist = await sql`
      SELECT s.id, s.created_at, u.name, u.email
      FROM subscriptions s
      JOIN plans p ON s.plan_id = p.id
      JOIN users u ON s.subscriber_id = u.id
      WHERE s.artist_id = ${req.user.id}
        AND p.tier = 'free'
        AND s.status = 'waitlisted'
      ORDER BY s.created_at ASC
    `;
    res.json({ waitlist });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// POST /subscriptions/drop — trigger monthly drop (artist)
router.post("/drop", requireAuth, requireRole("artist"), async (req, res) => {
  const { artwork_id } = req.body;
  if (!artwork_id) return res.status(400).json({ error: "artwork_id required" });

  try {
    // Mark artwork as the drop
    await sql`UPDATE artworks SET is_drop = false WHERE artist_id = ${req.user.id}`;
    await sql`UPDATE artworks SET is_drop = true, drop_date = NOW() WHERE id = ${artwork_id} AND artist_id = ${req.user.id}`;

    const [artwork] = await sql`SELECT * FROM artworks WHERE id = ${artwork_id}`;

    // Get all active subscribers
    const subscribers = await sql`
      SELECT s.*, u.shipping_name, u.shipping_line1, u.shipping_line2,
        u.shipping_city, u.shipping_state, u.shipping_postal_code, u.shipping_country
      FROM subscriptions s
      JOIN users u ON s.subscriber_id = u.id
      WHERE s.artist_id = ${req.user.id} AND s.status = 'active'
    `;

    let created = 0;
    for (const sub of subscribers) {
      // Check if order already exists for this subscriber + artwork
      const [existing] = await sql`
        SELECT id FROM orders
        WHERE subscriber_id = ${sub.subscriber_id} AND artwork_id = ${artwork_id}
      `;
      if (existing) continue;

      const [order] = await sql`
        INSERT INTO orders (subscriber_id, artist_id, artwork_id, subscription_id, amount, shipping_snapshot)
        VALUES (
          ${sub.subscriber_id}, ${req.user.id}, ${artwork_id}, ${sub.id}, ${artwork.price},
          ${JSON.stringify({
            name: sub.shipping_name,
            line1: sub.shipping_line1,
            line2: sub.shipping_line2,
            city: sub.shipping_city,
            state: sub.shipping_state,
            postal_code: sub.shipping_postal_code,
            country: sub.shipping_country,
          })}
        )
        RETURNING *
      `;

      await sql`
        INSERT INTO order_events (order_id, status, note)
        VALUES (${order.id}, 'processing', 'Monthly drop')
      `;

      // Notify subscriber
      await sql`
        INSERT INTO notifications (user_id, title, body, type, data)
        VALUES (
          ${sub.subscriber_id},
          'New drop!',
          ${`"${artwork.title}" is on its way to you.`},
          'drop_created',
          ${JSON.stringify({ order_id: order.id, artwork_id })}
        )
      `;

      created++;
    }

    res.json({ created, total_subscribers: subscribers.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;

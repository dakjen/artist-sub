const express = require("express");
const { sql } = require("../db/client");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

// GET /artworks?artist_id=... — browse artworks
router.get("/", async (req, res) => {
  const { artist_id, status = "available" } = req.query;
  try {
    const artworks = await sql`
      SELECT a.*, u.name AS artist_name, u.handle AS artist_handle, u.avatar_url AS artist_avatar
      FROM artworks a
      JOIN users u ON a.artist_id = u.id
      WHERE (${artist_id ? sql`a.artist_id = ${artist_id}` : sql`true`})
        AND (${status === "all" ? sql`true` : sql`a.status = ${status}`})
      ORDER BY a.created_at DESC
    `;
    res.json({ artworks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /artworks/stats — artist dashboard stats (must be before /:id)
router.get("/stats", requireAuth, requireRole("artist"), async (req, res) => {
  try {
    const [revenue] = await sql`
      SELECT
        COALESCE(SUM(CASE WHEN DATE_TRUNC('month', created_at) = DATE_TRUNC('month', NOW()) THEN amount ELSE 0 END), 0) AS this_month,
        COALESCE(SUM(CASE WHEN DATE_TRUNC('month', created_at) = DATE_TRUNC('month', NOW() - INTERVAL '1 month') THEN amount ELSE 0 END), 0) AS last_month,
        COALESCE(SUM(amount), 0) AS total
      FROM orders
      WHERE artist_id = ${req.user.id} AND status != 'cancelled'
    `;

    const [counts] = await sql`
      SELECT
        COUNT(*) FILTER (WHERE status = 'processing') AS pending,
        COUNT(*) FILTER (WHERE status = 'shipped') AS shipped,
        COUNT(*) FILTER (WHERE status = 'delivered') AS delivered
      FROM orders WHERE artist_id = ${req.user.id}
    `;

    const [subscribers] = await sql`
      SELECT COUNT(*) AS total
      FROM subscriptions
      WHERE artist_id = ${req.user.id} AND status = 'active'
    `;

    res.json({
      revenue: {
        thisMonth: Number(revenue.this_month),
        lastMonth: Number(revenue.last_month),
        total: Number(revenue.total),
      },
      orders: {
        pending: Number(counts.pending),
        shipped: Number(counts.shipped),
        delivered: Number(counts.delivered),
      },
      subscribers: Number(subscribers.total),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /artworks/:id
router.get("/:id", async (req, res) => {
  try {
    const [artwork] = await sql`
      SELECT a.*, u.name AS artist_name, u.handle AS artist_handle, u.bio AS artist_bio, u.avatar_url AS artist_avatar
      FROM artworks a
      JOIN users u ON a.artist_id = u.id
      WHERE a.id = ${req.params.id}
    `;
    if (!artwork) return res.status(404).json({ error: "Not found" });
    res.json({ artwork });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// POST /artworks — artist creates a new artwork
router.post("/", requireAuth, requireRole("artist"), async (req, res) => {
  const { title, medium, description, price, edition_size, image_url, drop_date } = req.body;
  if (!title || !price) return res.status(400).json({ error: "title and price required" });

  try {
    const [artwork] = await sql`
      INSERT INTO artworks (artist_id, title, medium, description, price, edition_size, image_url, drop_date)
      VALUES (
        ${req.user.id}, ${title}, ${medium || null}, ${description || null},
        ${price}, ${edition_size || null}, ${image_url || null}, ${drop_date || null}
      )
      RETURNING *
    `;
    res.status(201).json({ artwork });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// PATCH /artworks/:id
router.patch("/:id", requireAuth, requireRole("artist"), async (req, res) => {
  const { title, medium, description, price, edition_size, image_url, status, drop_date } = req.body;
  try {
    const [artwork] = await sql`
      UPDATE artworks SET
        title        = COALESCE(${title || null}, title),
        medium       = COALESCE(${medium || null}, medium),
        description  = COALESCE(${description || null}, description),
        price        = COALESCE(${price || null}, price),
        edition_size = COALESCE(${edition_size || null}, edition_size),
        image_url    = COALESCE(${image_url || null}, image_url),
        status       = COALESCE(${status || null}, status),
        drop_date    = COALESCE(${drop_date || null}, drop_date)
      WHERE id = ${req.params.id} AND artist_id = ${req.user.id}
      RETURNING *
    `;
    if (!artwork) return res.status(404).json({ error: "Not found" });
    res.json({ artwork });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// DELETE /artworks/:id
router.delete("/:id", requireAuth, requireRole("artist"), async (req, res) => {
  try {
    await sql`
      DELETE FROM artworks WHERE id = ${req.params.id} AND artist_id = ${req.user.id}
    `;
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;

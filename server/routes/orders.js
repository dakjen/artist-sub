const express = require("express");
const { sql } = require("../db/client");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// GET /orders — list orders for the current user (artist sees their orders, subscriber sees theirs)
router.get("/", requireAuth, async (req, res) => {
  try {
    const isArtist = req.user.role === "artist";
    const orders = await sql`
      SELECT o.*,
        u_sub.name AS subscriber_name,
        u_art.name AS artist_name,
        a.title AS artwork_title
      FROM orders o
      JOIN users u_sub ON o.subscriber_id = u_sub.id
      JOIN users u_art ON o.artist_id = u_art.id
      LEFT JOIN artworks a ON o.artwork_id = a.id
      WHERE ${isArtist ? sql`o.artist_id = ${req.user.id}` : sql`o.subscriber_id = ${req.user.id}`}
      ORDER BY o.created_at DESC
    `;
    res.json({ orders });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /orders/:id — get order with events
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const [order] = await sql`
      SELECT o.*,
        u_sub.name AS subscriber_name,
        u_art.name AS artist_name,
        a.title AS artwork_title
      FROM orders o
      JOIN users u_sub ON o.subscriber_id = u_sub.id
      JOIN users u_art ON o.artist_id = u_art.id
      LEFT JOIN artworks a ON o.artwork_id = a.id
      WHERE o.id = ${req.params.id}
        AND (o.subscriber_id = ${req.user.id} OR o.artist_id = ${req.user.id})
    `;
    if (!order) return res.status(404).json({ error: "Not found" });

    const events = await sql`
      SELECT * FROM order_events
      WHERE order_id = ${order.id}
      ORDER BY created_at DESC
    `;

    res.json({ ...order, events });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// POST /orders — create an order (subscriber buying an artwork)
router.post("/", requireAuth, async (req, res) => {
  const { artwork_id } = req.body;
  if (!artwork_id) return res.status(400).json({ error: "artwork_id required" });

  try {
    const [artwork] = await sql`SELECT * FROM artworks WHERE id = ${artwork_id} AND status = 'available'`;
    if (!artwork) return res.status(404).json({ error: "Artwork not available" });

    const [subscriber] = await sql`SELECT * FROM users WHERE id = ${req.user.id}`;

    const [order] = await sql`
      INSERT INTO orders (subscriber_id, artist_id, artwork_id, amount, shipping_snapshot)
      VALUES (
        ${req.user.id}, ${artwork.artist_id}, ${artwork_id}, ${artwork.price},
        ${JSON.stringify({
          name: subscriber.shipping_name,
          line1: subscriber.shipping_line1,
          line2: subscriber.shipping_line2,
          city: subscriber.shipping_city,
          state: subscriber.shipping_state,
          postal_code: subscriber.shipping_postal_code,
          country: subscriber.shipping_country,
        })}
      )
      RETURNING *
    `;

    // Create initial order event
    await sql`
      INSERT INTO order_events (order_id, status, note)
      VALUES (${order.id}, 'processing', 'Order placed')
    `;

    // Update edition sold count
    await sql`
      UPDATE artworks SET edition_sold = edition_sold + 1 WHERE id = ${artwork_id}
    `;

    res.status(201).json({ order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// PATCH /orders/:id/status — artist updates order status
router.patch("/:id/status", requireAuth, async (req, res) => {
  const { status, note, tracking_number } = req.body;
  if (!status) return res.status(400).json({ error: "status required" });

  try {
    const [order] = await sql`
      UPDATE orders SET
        status          = ${status},
        tracking_number = COALESCE(${tracking_number || null}, tracking_number),
        updated_at      = NOW()
      WHERE id = ${req.params.id} AND artist_id = ${req.user.id}
      RETURNING *
    `;
    if (!order) return res.status(404).json({ error: "Not found" });

    // Create order event
    await sql`
      INSERT INTO order_events (order_id, status, note)
      VALUES (${order.id}, ${status}, ${note || null})
    `;

    // Notify subscriber
    await sql`
      INSERT INTO notifications (user_id, title, body, type, data)
      VALUES (
        ${order.subscriber_id},
        ${status === "shipped" ? "Your order is on its way!" : status === "delivered" ? "Your order has been delivered!" : "Order update"},
        ${note || `Order ${order.id.slice(0, 8)} status changed to ${status}`},
        'order_status',
        ${JSON.stringify({ order_id: order.id, status })}
      )
    `;

    res.json({ order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;

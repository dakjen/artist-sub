const express = require("express");
const { sql } = require("../db/client");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// GET /notifications
router.get("/", requireAuth, async (req, res) => {
  try {
    const notifications = await sql`
      SELECT * FROM notifications
      WHERE user_id = ${req.user.id}
      ORDER BY created_at DESC
      LIMIT 50
    `;
    const [{ count }] = await sql`
      SELECT COUNT(*) FROM notifications
      WHERE user_id = ${req.user.id} AND read = false
    `;
    res.json({ notifications, unread: Number(count) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// PATCH /notifications/:id/read
router.patch("/:id/read", requireAuth, async (req, res) => {
  try {
    await sql`
      UPDATE notifications SET read = true
      WHERE id = ${req.params.id} AND user_id = ${req.user.id}
    `;
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// PATCH /notifications/read-all
router.patch("/read-all", requireAuth, async (req, res) => {
  try {
    await sql`
      UPDATE notifications SET read = true WHERE user_id = ${req.user.id}
    `;
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;

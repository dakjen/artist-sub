const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { sql } = require("../db/client");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// POST /auth/register
router.post("/register", async (req, res) => {
  const { email, password, name, role, handle } = req.body;
  if (!email || !password || !name || !role) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  if (!["artist", "subscriber"].includes(role)) {
    return res.status(400).json({ error: "Invalid role" });
  }
  try {
    const hashed = await bcrypt.hash(password, 12);
    const [user] = await sql`
      INSERT INTO users (email, password, name, role, handle)
      VALUES (${email}, ${hashed}, ${name}, ${role}, ${handle || null})
      RETURNING id, email, name, role, handle, bio, avatar_url,
        phone, shipping_name, shipping_line1, shipping_line2,
        shipping_city, shipping_state, shipping_postal_code, shipping_country, created_at
    `;
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "30d" }
    );
    res.status(201).json({ user, token });
  } catch (err) {
    if (err.message?.includes("unique")) {
      return res.status(409).json({ error: "Email already in use" });
    }
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// POST /auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Missing email or password" });
  }
  try {
    const [user] = await sql`SELECT * FROM users WHERE email = ${email}`;
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: "Invalid credentials" });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "30d" }
    );
    const { password: _, ...safeUser } = user;
    res.json({ user: safeUser, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// PATCH /auth/profile
router.patch("/profile", requireAuth, async (req, res) => {
  const {
    name, handle, bio, avatar_url, phone,
    shipping_name, shipping_line1, shipping_line2,
    shipping_city, shipping_state, shipping_postal_code, shipping_country,
  } = req.body;
  try {
    const [user] = await sql`
      UPDATE users SET
        name                 = COALESCE(${name ?? null}, name),
        handle               = COALESCE(${handle ?? null}, handle),
        bio                  = COALESCE(${bio ?? null}, bio),
        avatar_url           = COALESCE(${avatar_url ?? null}, avatar_url),
        phone                = COALESCE(${phone ?? null}, phone),
        shipping_name        = COALESCE(${shipping_name ?? null}, shipping_name),
        shipping_line1       = COALESCE(${shipping_line1 ?? null}, shipping_line1),
        shipping_line2       = COALESCE(${shipping_line2 ?? null}, shipping_line2),
        shipping_city        = COALESCE(${shipping_city ?? null}, shipping_city),
        shipping_state       = COALESCE(${shipping_state ?? null}, shipping_state),
        shipping_postal_code = COALESCE(${shipping_postal_code ?? null}, shipping_postal_code),
        shipping_country     = COALESCE(${shipping_country ?? null}, shipping_country)
      WHERE id = ${req.user.id}
      RETURNING id, email, name, role, handle, bio, avatar_url, phone,
        shipping_name, shipping_line1, shipping_line2, shipping_city,
        shipping_state, shipping_postal_code, shipping_country, created_at
    `;
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /auth/me
router.get("/me", requireAuth, async (req, res) => {
  try {
    const [user] = await sql`
      SELECT id, email, name, role, handle, bio, avatar_url, phone,
        shipping_name, shipping_line1, shipping_line2, shipping_city,
        shipping_state, shipping_postal_code, shipping_country, created_at
      FROM users WHERE id = ${req.user.id}
    `;
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;

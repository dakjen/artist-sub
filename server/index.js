require("dotenv").config();
const express = require("express");
const cors = require("cors");

const authRoutes         = require("./routes/auth");
const orderRoutes        = require("./routes/orders");
const artworkRoutes      = require("./routes/artworks");
const subscriptionRoutes = require("./routes/subscriptions");
const notificationRoutes = require("./routes/notifications");

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use("/auth",          authRoutes);
app.use("/orders",        orderRoutes);
app.use("/artworks",      artworkRoutes);
app.use("/subscriptions", subscriptionRoutes);
app.use("/notifications", notificationRoutes);

// Health check
app.get("/health", (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Drop API running on :${PORT}`));

# Drop — Art Subscription App

A full-stack mobile app for artists to run monthly art subscription drops, and for subscribers to track and shop.

---

## Stack

- **Mobile**: React Native + Expo
- **Backend**: Node.js + Express
- **Database**: Neon (serverless Postgres)
- **Payments**: Stripe (Phase 3)

---

## Project Structure

```
drop/
├── backend/          ← Express API
│   └── src/
│       ├── db/
│       │   ├── client.js      ← Neon connection
│       │   └── migrate.js     ← Run once to create tables
│       ├── middleware/
│       │   └── auth.js        ← JWT middleware
│       ├── routes/
│       │   ├── auth.js        ← Register / login / profile
│       │   ├── orders.js      ← Orders + live status updates
│       │   ├── artworks.js    ← Shop listings + artist stats
│       │   ├── subscriptions.js
│       │   └── notifications.js
│       └── index.js
│
└── app/              ← React Native (Expo)
    └── src/
        ├── api/client.js      ← All API calls in one place
        ├── store/authStore.js ← Zustand auth state
        ├── theme.js           ← Design tokens
        ├── components/ui.js   ← Shared components
        ├── screens/
        │   ├── AuthScreen.js
        │   ├── artist/
        │   │   ├── Overview.js
        │   │   ├── Orders.js
        │   │   └── Shop.js
        │   └── subscriber/
        │       ├── Orders.js
        │       └── Shop.js
        └── App.js
```

---

## Setup

### 1. Neon Database

1. Go to [neon.tech](https://neon.tech) and create a free project called `drop`
2. Copy your connection string from the dashboard

### 2. Backend

```bash
cd backend
cp .env.example .env
# Paste your Neon DATABASE_URL into .env
# Set a strong JWT_SECRET

npm install
npm run migrate    # Creates all tables
npm run dev        # Starts on :3000
```

### 3. Mobile App

```bash
cd app
npm install
```

Create a `.env` file:
```
EXPO_PUBLIC_API_URL=http://YOUR_LOCAL_IP:3000
```
> Use your machine's local IP (e.g. `192.168.1.5`), not `localhost`, so the phone can reach the API.

```bash
npx expo start
# Scan the QR code with Expo Go on your phone
```

---

## API Reference

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | /auth/register | Create account (artist or subscriber) |
| POST | /auth/login | Sign in |
| GET  | /auth/me | Get current user |
| PATCH | /auth/profile | Update profile |

### Orders
| Method | Path | Description |
|--------|------|-------------|
| GET  | /orders | List my orders |
| GET  | /orders/:id | Single order + event timeline |
| POST | /orders | Place a new order |
| PATCH | /orders/:id/status | Update status (artist only) |

### Artworks
| Method | Path | Description |
|--------|------|-------------|
| GET  | /artworks | Browse available works |
| GET  | /artworks/artist/stats | Dashboard stats (artist only) |
| POST | /artworks | Create a listing |
| PATCH | /artworks/:id | Edit a listing |
| DELETE | /artworks/:id | Remove a listing |

### Subscriptions
| Method | Path | Description |
|--------|------|-------------|
| GET  | /subscriptions | My subscriptions |
| POST | /subscriptions | Subscribe to an artist |
| DELETE | /subscriptions/:id | Cancel |
| GET  | /subscriptions/plans/:artist_id | Artist's plans |
| POST | /subscriptions/plans | Create a plan (artist only) |

---

## What's Next

- [ ] **Stripe** — subscription billing + one-off purchases
- [ ] **Artist onboarding** — profile setup, payout details (Stripe Connect)
- [ ] **Photo uploads** — artwork images via Cloudflare R2 or S3
- [ ] **Push notifications** — drop day alerts via Expo Notifications
- [ ] **Search / discover** — find artists to follow

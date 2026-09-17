# CinePlus — Full Stack Setup

The frontend and backend are now fully connected: browse movies → pick a showtime →
select seats → pay → get a confirmed booking.

## 1. Prerequisites

- [Bun](https://bun.sh) (backend runtime)
- Node 18+ (frontend)
- MongoDB running **as a replica set** (required by Prisma for writes)
- Redis (optional — the backend degrades gracefully without it)

### Start MongoDB as a replica set (Windows)

```powershell
cd backend/scripts
./setup-mongodb-replica.ps1
```

See `backend/scripts/README.md` for details.

## 2. Backend setup

```bash
cd backend
bun install

# Configure env (JWT_SECRET is required; DATABASE_URL points at the replica set)
cp .env.example .env   # then edit values

# Push schema + seed demo data (5 movies, 2 theaters, 16 showtimes, promo codes)
bun run db:push
bun run db:seed

# Start the API on http://localhost:3000
bun run dev
```

Swagger docs: http://localhost:3000/swagger

## 3. Frontend setup

```bash
cd frontend
npm install
echo "VITE_API_URL=http://localhost:3000" > .env
npm run dev
```

App runs at http://localhost:5173. If the backend is offline the site still
browses using bundled static JSON (a fallback banner may appear); booking and
payment require the backend.

## 4. Test the full booking flow

1. Sign up or log in (seeded customer: `john.doe@example.com` / `Password123!`)
2. Open any movie → pick a date and showtime
3. Select seats (grey seats are taken, prices vary by seat type)
4. **Proceed to Pay** → booking is created with a 10-minute payment window
5. Pay with any card number (e.g. `4242 4242 4242 4242`) — cards ending `0002`
   simulate a decline. UPI shows a QR.
6. Confirmation shows the booking reference; it also appears under
   **My Bookings** where you can cancel (≥2h before showtime).

## What was built

### Backend (Elysia + Bun + Prisma/MongoDB)

| Module | Endpoints |
|---|---|
| `movies` | `GET /api/v1/movies`, `/now-showing`, `/upcoming`, `/trending`, `/top-rated`, `/genres`, `/languages`, `/:id`, `/:id/showtimes?date=` |
| `bookings` | `GET /showtimes/:id/seats`, `POST /`, `GET /`, `GET /:id`, `GET /reference/:ref`, `POST /:id/cancel` |
| `payments` | `POST /intent/:bookingId`, `POST /confirm/:bookingId` |
| `auth` | existing register/login/refresh/logout/me |

- Seat availability is computed from active bookings (PENDING + CONFIRMED, unexpired)
- Pricing is computed server-side: seat-type multiplier (Standard ×1, Premium ×1.5, VIP ×2) + 10% tax
- Payment confirm marks the booking CONFIRMED, awards loyalty points (10/$), creates a notification
- CORS already allows `http://localhost:5173`

### Frontend (React + Vite + Tailwind v4)

- `lib/api.js` — typed API client with token refresh for movies/bookings/payments
- `lib/format.js` — poster URLs (backend `posterImages` or TMDB `poster_path`), currency/date helpers
- `context/AppProvider.jsx` — catalog from the API, static-JSON fallback
- `pages/MovieDetails.jsx` (+ `MovieCard`) — real showtimes grouped by theatre, date picker
- `pages/TheaterSeatBooking.jsx` — live seat map from the API, per-seat pricing, booking creation
- `pages/Checkout.jsx` — payment intent, countdown, card/UPI form, confirmation with reference
- `pages/MyBookings.jsx` — booking history with cancel
- UI pass: Outfit/Inter fonts, aurora gradient hero, glass surfaces, visible focus
  rings, `aria` labels/live regions, reduced-motion support

# 🎟️ TicketStub: Event Ticket Booking System

A full-stack event ticket booking app for India, built test-first for the Incubyte TDD kata.
Users browse and search upcoming concerts, conferences, cricket and football, theatre and stand-up
across Indian cities, book tickets and manage their bookings. Admins manage the event catalogue and capacity.

**🔗 Live demo: https://ticketstub.onrender.com** (free plan: the first load after it has been idle can take 30–60 seconds; demo logins are listed below.)

| Layer    | Stack |
|----------|-------|
| Backend  | Node.js 22+ (tested on 26) · TypeScript · Express 5 · SQLite (built-in `node:sqlite`, file-backed) · JWT · bcrypt · Zod |
| Frontend | React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router |
| Testing  | Vitest · Supertest (API) · Testing Library + jsdom (UI) |

![Events dashboard](docs/screenshots/03-events.png)

---

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [API reference](#api-reference)
- [Business rules and how they're enforced](#business-rules-and-how-theyre-enforced)
- [Deployment](#deployment)
- [Testing and test report](#testing-and-test-report)
- [Screenshots](#screenshots)
- [Development process (TDD)](#development-process-tdd)
- [My AI Usage](#my-ai-usage)

---

## Features

**Everyone (after registering or logging in)**
- Register and log in with JWT-based sessions. Sessions are restored on reload and dropped automatically when a token expires.
- Upcoming events dashboard laid out as ticket stubs, colour-coded by category.
- Search and filter by free text (name, venue or code), category, date range and price range. Input is debounced.
- A **Book** button with a quantity picker and live total. It's disabled and relabelled *Sold out* or *Started* when booking isn't possible.
- **My bookings**, with Upcoming, Past and Cancelled tabs, spending stats, and a **Cancel** button only on bookings that can still be cancelled.

**Admins**
- Admin console with catalogue stats.
- Create, edit and delete events. API validation errors appear inline.
- Add seats to an event, which re-opens sold-out events.

**Quality details**
- Localised for India: prices in rupees with Indian digit grouping (₹1,50,000), `en-IN` dates and times, and Indian sample events and venues.
- Responsive from 360px phones up to desktop. Accessible dialogs built on native `<dialog>`, labelled form fields and focus rings.
- Consistent error envelope `{ error: { code, message, details? } }` with stable machine-readable codes.

## Architecture

```
.
├── backend/
│   ├── src/
│   │   ├── domain/          # Pure domain: types, rules (hasStarted, isCancellable), errors, Clock
│   │   ├── db/              # SQLite connection, schema, transaction + query helpers
│   │   ├── repositories/    # SQL lives only here (User, Event, Booking repositories)
│   │   ├── services/        # Business rules: AuthService, EventService, BookingService
│   │   ├── http/            # Express: app composition root, routes, middleware, Zod schemas
│   │   ├── scripts/seed.ts  # Idempotent demo data
│   │   ├── config.ts
│   │   └── server.ts
│   └── tests/               # API + unit specs (Supertest against an isolated DB per test)
├── frontend/
│   └── src/
│       ├── api/             # fetch client (ApiError, token store) + typed endpoints
│       ├── auth/            # AuthProvider, RequireAuth route guard
│       ├── components/      # EventCard, BookingDialog, BookingCard, EventForm, Modal, …
│       ├── pages/           # Events, MyBookings, Admin, Login, Register
│       └── lib/             # Booking rules mirrored client-side, formatting, hooks
└── docs/                    # screenshots + test reports
```

Key design decisions:

- **Layered and dependency-injected.** `createApp({ db, clock, auth })` is the single composition root. Services depend on repositories and a `Clock` interface, never on Express or `Date.now()`. Tests pass in a `FixedClock` and an isolated database, so rules like "can't book a started event" are tested deterministically.
- **Money is stored in integer cents.** It converts to decimals only at the API edge, which avoids float rounding in totals.
- **Concurrency-safe seats.** Reserving seats is a single guarded `UPDATE … SET seats = seats - ? WHERE seats >= ?` inside a transaction alongside the booking insert. Cancellation is guarded on `status = 'confirmed'`, so a booking can't be cancelled (or refunded seats) twice, even when requests race.
- **SQLite via `node:sqlite`.** It's a real file-backed database with no native build step. Tests use a fresh `:memory:` instance per test for isolation and speed; the app itself always uses a file.

## Getting started

### Prerequisites
- **Node.js 22.13+** (needs the built-in `node:sqlite`; developed on Node 26) and npm.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # optional; sensible dev defaults are built in
npm run seed                # creates the DB, an admin, a demo user and sample events
npm run dev                 # http://localhost:4000 (auto-reload)
```

The seed creates these accounts:

| Role  | Email                | Password      |
|-------|----------------------|---------------|
| Admin | `admin@ticketstub.in` | `Admin@12345` |
| User (Aarav Mehta) | `demo@ticketstub.in` | `Demo@12345` |

Admins can't self-register; this is by design. Override the seeded admin with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Environment variables (`backend/.env`):

| Variable         | Default                   | Notes |
|------------------|---------------------------|-------|
| `PORT`           | `4000`                    | |
| `DATABASE_FILE`  | `./data/events.db`        | SQLite file, created automatically |
| `JWT_SECRET`     | dev-only value            | **Required** when `NODE_ENV=production` |
| `JWT_EXPIRES_IN` | `12h`                     | |
| `CORS_ORIGIN`    | `http://localhost:5173`   | |

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:4000`. For a separately hosted API, set `VITE_API_URL` (e.g. `https://api.example.com/api`) at build time. `npm run build` outputs a static bundle to `frontend/dist`.

### 3. Run the tests

```bash
cd backend  && npm test            # or: npm run test:coverage
cd frontend && npm test
```

## API reference

All endpoints except register and login require `Authorization: Bearer <token>`.

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| POST | `/api/auth/register` | Public | `{ name, email, password }` → `201 { token, user }` |
| POST | `/api/auth/login` | Public | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | User | Current user |
| GET | `/api/events` | User | Upcoming events, soonest first |
| GET | `/api/events/search` | User | Query: `q`, `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| GET | `/api/events/:id` | User | Single event |
| POST | `/api/events` | Admin | Create event |
| PUT | `/api/events/:id` | Admin | Partial update (seats excluded; use add-seats) |
| DELETE | `/api/events/:id` | Admin | Delete event (its bookings are removed too) → `204` |
| POST | `/api/events/:id/book` | User | `{ "tickets": 2 }` → `201 { booking }` |
| POST | `/api/events/:id/add-seats` | Admin | `{ "seats": 50 }` → `{ event }` |
| GET | `/api/bookings/me` | User | Caller's bookings, newest first |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel a booking → `{ booking }` |

Event shape:

```json
{ "id": 1, "code": "SUFI-NIGHTS", "name": "Sufi Nights: Qawwali Under the Stars",
  "venue": "Purana Qila, New Delhi", "category": "concert",
  "startsAt": "2030-02-01T13:30:00.000Z", "price": 1499, "seatsAvailable": 400, "description": "…" }
```

Prices are in Indian rupees (INR). Categories: `concert`, `conference`, `sports`, `theatre`, `comedy`, `festival`, `other`.

Booking shape:

```json
{ "id": 7, "eventId": 1, "event": { "id": 1, "code": "…", "name": "…", "venue": "…", "category": "concert", "startsAt": "…" },
  "tickets": 2, "unitPrice": 1499, "totalPrice": 2998, "status": "confirmed",
  "bookedAt": "…", "cancelledAt": null, "canCancel": true }
```

Error codes: `VALIDATION_ERROR` (400, with per-field `details`), `INVALID_JSON` (400), `UNAUTHENTICATED` / `INVALID_CREDENTIALS` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `EMAIL_TAKEN`, `DUPLICATE_EVENT_CODE`, `INSUFFICIENT_SEATS`, `EVENT_ALREADY_STARTED`, `BOOKING_ALREADY_CANCELLED` (409).

## Business rules and how they're enforced

| Rule | Enforcement | Spec |
|------|-------------|------|
| Unique event code (create and update) | Service check, plus a `UNIQUE COLLATE NOCASE` column. Codes are normalised to upper case. | `events.test.ts` |
| Tickets: whole number ≥ 1 and ≤ seats available; seats unchanged on rejection | Zod (`int().min(1)`, no string coercion) plus a guarded `UPDATE` in a transaction | `bookings.test.ts` |
| No booking of past or started events (including the exact start time) | `BookingService` with the injected `Clock` | `bookings.test.ts` |
| Booking record stores user, event, tickets, total (price at booking × tickets), booked-at time and status | `bookings` table stores `unit_price_cents` and `total_price_cents` | "locks in the ticket price…" |
| Cancel: owner only (not even admins), before start, once; tickets returned | `BookingService.cancel` plus a status-guarded update | `bookings.test.ts` |
| Admin-only catalogue management | `requireAdmin` middleware | `events.test.ts`, `bookings.test.ts` |

Interpretations I made where the brief left room:
- Events can't be created, or rescheduled, into the past.
- `PUT /api/events/:id` is a partial update and doesn't touch seats; capacity only changes through `add-seats`, bookings and cancellations.
- Search defaults to upcoming events. Passing an earlier `from` lets admins see past events.
- Deleting an event deletes its bookings (cascade).

## Deployment

In production the app runs as a single service: Express serves the API under `/api` and the built React app for every other path. Setting `STATIC_DIR` turns this on, and it is covered by `backend/tests/staticSite.test.ts`.

The live demo runs at **https://ticketstub.onrender.com**. [`render.yaml`](render.yaml) is a [Render](https://render.com) Blueprint for the free plan:

1. On Render, choose **New → Blueprint** and connect this GitHub repo.
2. Render reads `render.yaml`. It builds the frontend, installs the backend, generates a random `JWT_SECRET` and sets `TZ=Asia/Kolkata`.
3. On every start the service seeds the demo accounts and events, then starts the server.

Limitations of the free plan:
- **There's no persistent disk.** The SQLite file is reset whenever the service restarts or redeploys, and the seed then restores the demo data.
- **The service sleeps after about 15 minutes without traffic.** The first request after that takes around 30–60 seconds while it wakes.

For lasting data, attach a Render disk (paid) and point `DATABASE_FILE` at it.

## Testing and test report

**149 tests, all passing.** Full output is in [`docs/test-report/`](docs/test-report).

| Suite | Files | Tests | Coverage (statements / branches / functions / lines) |
|-------|-------|-------|------|
| Backend | 7 | 103 | **98.08% / 93.33% / 99.16% / 98.77%** |
| Frontend | 10 | 46 | (component and unit specs) |

- [`docs/test-report/backend.txt`](docs/test-report/backend.txt): verbose run plus coverage table
- [`docs/test-report/frontend.txt`](docs/test-report/frontend.txt): verbose run

**Exploratory end-to-end testing.** Beyond the automated suites, the running app was exercised in a real (headless) browser and directly through the API: 44 API edge cases and 34 UI scenarios. These include 10 simultaneous bookings for 4 seats (exactly 4 succeed), racing double-cancels, a double-clicked Confirm button, stale pages after someone else books, tampered tokens, HTML/SQL-like input, inverted filter ranges, clamping of the ticket picker and mobile layout. Four bugs were found this way and fixed test-first (see the `test:` → `fix:` commits): login return-to, stale "Book" after a failed booking, unclear filter errors, and whitespace-only passwords.

Backend specs drive the real Express app through Supertest against a fresh SQLite database per test. Frontend specs cover the API client, the client-side booking rules, and the interactive components (Book button states, quantity limits, cancel visibility, route guards, login, admin form).

## Screenshots

| | |
|---|---|
| **Login**<br>![Login](docs/screenshots/01-login.png) | **Register: field validation from the API**<br>![Register](docs/screenshots/02-register-validation.png) |
| **Search and filters**<br>![Filters](docs/screenshots/04-search-filters.png) | **Booking dialog**<br>![Booking](docs/screenshots/05-booking-dialog.png) |
| **Booking confirmed toast**<br>![Toast](docs/screenshots/06-booking-toast.png) | **Cancel confirmation**<br>![Cancel](docs/screenshots/07-cancel-confirm.png) |
| **My bookings**<br>![My bookings](docs/screenshots/08-my-bookings.png) | **Cancelled bookings**<br>![Cancelled](docs/screenshots/09-cancelled-tab.png) |
| **Admin console**<br>![Admin](docs/screenshots/10-admin-console.png) | **Duplicate event code rejected**<br>![Duplicate](docs/screenshots/11-admin-duplicate-code.png) |
| **Add seats**<br>![Add seats](docs/screenshots/12-admin-add-seats.png) | **Mobile**<br>![Mobile](docs/screenshots/13-mobile-events.png) |

## Development process (TDD)

Run `git log --oneline` to follow the journey. Each feature was built in a **Red → Green → Refactor** cycle:

1. `test:` commits add failing specs that describe the behaviour (RED).
2. `feat:` commits add the minimum implementation to make them pass (GREEN).
3. `refactor:` commits improve structure with the suite still green (e.g. extracting typed query helpers, reordering cancellation rule checks).

Cycles, in order: auth → event CRUD and upcoming list → search → booking, add-seats, my-bookings and cancel → config and robustness → frontend API client and booking UI → route guards, login and admin form → Indian localisation (INR, en-IN, Indian data).

## My AI Usage

**Tools used**
- **Claude Code** (Anthropic's agentic coding CLI), running **Claude Opus 5.5**.

**How I used it**
- **Planning.** I gave it the kata PDF and had it propose the stack (Express + TypeScript + SQLite via `node:sqlite`, React + Vite + Tailwind) and a layered architecture (domain → repositories → services → HTTP) with an injectable clock for time-based rules.
- **Writing tests first.** For each feature it drafted the failing specs from the business rules (e.g. "seats must not change when a booking is rejected", "admins can't cancel other users' bookings"). These were committed as RED before any implementation.
- **Implementation and refactoring.** It generated the implementation to turn each suite green, then did refactor passes (typed query helpers, clearer cancel-flow ordering).
- **Localisation.** I asked for the whole app to be Indian; it updated the specs first (₹ with lakh grouping), then the formatting, copy and seed data.
- **Debugging.** It diagnosed a Tailwind v4 build error (`@apply` of custom classes needs `@utility`) and a seed timezone issue spotted while reviewing screenshots.
- **Verification and docs.** It ran an end-to-end smoke test, drove the UI with a headless browser to capture the screenshots, generated the test reports and drafted this README.

Every commit where AI was involved carries a `Co-authored-by` trailer crediting Claude. The full, unedited chat history is in [`prompts/`](prompts/).

**Reflection**

AI sped up the TDD loop more than any other part of the work. Writing every edge-case spec by hand (ticket counts of 0 or 1.5, booking an event that has already started, two people grabbing the last seat, cancelling the same booking twice) would have taken me most of the time I had. With the specs drafted for me, I could spend that time checking each one against the brief and asking whether the rule was actually right.

It wasn't hands-off. I still had to make calls the brief didn't make for me: storing money as integer paise so totals never drift, putting the clock behind an interface so time-based rules could be tested, and localising the whole app for India. When I tested the running app myself, I found four bugs that every green test had missed:
- After logging in, you were sent to the home page instead of back to where you started.
- A stale *Book* button stayed active after a booking failed.
- Inverted price or date filters only showed a vague error.
- A password made only of spaces was accepted.

Each of those went back through red → green with a new test.

My takeaway is that the generated code and tests were only as good as my review of them. A passing suite showed that the code matched the specs. It didn't show that the specs, or the product, were right, so I had to check those myself.

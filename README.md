# 🎟 Ticketeer — Event Ticket Booking System

A full-stack event ticket booking app built test-first for the Incubyte TDD kata.
Users sign up, browse and search upcoming events, book tickets and manage their bookings.
Admins create, edit and delete events and add seats.

| Layer    | Stack |
|----------|-------|
| Backend  | Node.js 22, TypeScript, Express 5, SQLite (`better-sqlite3`), JWT (`jsonwebtoken`), `bcryptjs` |
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS 4, React Router 7 |
| Testing  | Vitest + Supertest (API), Vitest + Testing Library + jsdom (UI) |

![Dashboard](docs/screenshots/events-laptop.png)

---

## Contents
- [Features](#features)
- [Architecture](#architecture)
- [API reference](#api-reference)
- [Business rules](#business-rules)
- [Run it locally](#run-it-locally)
- [Testing & test report](#testing--test-report)
- [Screenshots](#screenshots)
- [TDD workflow & commit history](#tdd-workflow--commit-history)
- [My AI Usage](#my-ai-usage)

## Features

**Users**
- Register and log in (JWT, 12-hour expiry, bcrypt-hashed passwords)
- Dashboard of upcoming events, soonest first
- Search by name and filter by venue, category, date range and price range
- **Book** button on every event with a ticket-count picker; disabled when the event is **sold out** or **has already started**
- **My Bookings** page with status badges and a **Cancel** button on bookings that can still be cancelled

**Admins**
- Create, edit and delete events
- Add seats to an event
- Admin-only controls are hidden from regular users and also enforced by the API (`403`)

**UX: responsive on every screen**
- **Phones (≥ 320 px):** bottom tab bar within thumb reach, dialogs open as bottom sheets with pinned action bars, category chips scroll sideways, 44 px touch targets, and 16 px inputs so iOS doesn't zoom in
- **Tablets:** two-column event grid and a compact top navigation
- **Laptops and wide monitors:** three, four or five columns (up to a 1536 px canvas), with a pill-style top navigation and the user's name and role shown
- Live stats in the hero, sorting (date, price, seats), an active-filter badge, and summary tiles plus status tabs on My Bookings
- Styled confirmation dialogs (no browser `confirm()`), toasts, loading skeletons and empty states
- Accessibility: inline SVG icons with labels, `aria` roles for tabs, dialogs and search, focus rings, Escape closes dialogs, and animations respect `prefers-reduced-motion`
- Verified with no horizontal scrolling at 375, 768, 1366 and 1920 px widths

## Architecture

```
.
├── backend/
│   ├── src/
│   │   ├── app.ts              # Composition root: builds the Express app from injected deps
│   │   ├── server.ts           # HTTP entrypoint (creates DB file, ensures admin, listens)
│   │   ├── seed.ts             # `npm run seed`: admin account + sample events
│   │   ├── config.ts           # Env-driven configuration
│   │   ├── db.ts               # SQLite schema (users, events, bookings)
│   │   ├── errors.ts           # AppError + 400/401/403/404/409 factories
│   │   ├── validation.ts       # Small validators that throw clear 400 errors
│   │   ├── middleware/         # authenticate, requireAdmin, error handler
│   │   ├── services/           # AuthService, EventService, BookingService (business rules)
│   │   └── routes/             # Thin HTTP adapters over the services
│   └── tests/                  # Supertest specs (auth, events, bookings) + helpers
├── frontend/
│   └── src/
│       ├── api/client.ts       # Typed fetch wrapper with JWT handling
│       ├── context/            # AuthContext, ToastContext
│       ├── components/         # EventCard, BookingModal, EventFormModal, SearchFilters…
│       ├── pages/              # AuthPage, EventsPage, MyBookingsPage
│       └── lib/                # UI-side rules (canCancel, bookingBlockReason) + formatting
├── docs/                       # Screenshots and test reports
└── prompts/                    # AI chat history (raw exports)
```

**Design decisions**
- **Layering (SRP / DIP):** routes only parse HTTP and call services. Services hold the business rules and get the database and a **clock** passed in, which keeps time-based rules (no past bookings, cancel only before start) deterministic in tests.
- **No global state:** `createApp({ db, jwtSecret, clock })` builds an isolated app, so each test gets a fresh in-memory SQLite database. The running app uses a SQLite **file** (`backend/data/events.db`).
- **Consistency:** booking and cancellation each run inside one SQLite transaction, so seats available can never drift from the bookings.
- **Price snapshot:** `total_price` is stored at booking time, so a later price change doesn't rewrite past bookings.
- **Consistent errors:** every failure returns `{ "error": "<clear message>" }` with a meaningful status code.

## API reference

All endpoints except auth need `Authorization: Bearer <token>`.

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | `{ name, email, password }` → `201 { token, user }` |
| POST | `/api/auth/login` | Public | `{ email, password }` → `{ token, user }` |
| POST | `/api/events` | Admin | Create event → `201` |
| GET | `/api/events` | User | List upcoming events (soonest first) |
| GET | `/api/events/search` | User | Query: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| GET | `/api/events/:id` | User | Single event |
| PUT | `/api/events/:id` | Admin | Partial update |
| DELETE | `/api/events/:id` | Admin | Delete → `204` |
| POST | `/api/events/:id/book` | User | `{ "tickets": 2 }` → `201` booking |
| POST | `/api/events/:id/add-seats` | Admin | `{ "seats": 50 }` |
| GET | `/api/bookings/me` | User | The logged-in user's bookings (newest first, with event) |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel a booking |

**Event fields:** `id`, `code` (unique, stored upper-case), `name`, `venue`, `category` (`concert`, `conference`, `sports`, `theatre`, `comedy`, `festival`, `other`), `description`, `dateTime` (ISO 8601), `price`, `seatsAvailable`.

**Booking fields:** `id`, `userId`, `eventId`, `tickets`, `totalPrice`, `status` (`confirmed` \| `cancelled`), `bookedAt`, `cancelledAt`.

## Business rules

| Rule | Behaviour | Status |
|---|---|---|
| Unique event code | Duplicate code on create/update (case-insensitive) → `Event code "X" already exists` | 409 |
| Ticket count | Must be a whole number ≥ 1; otherwise `Tickets must be a whole number of at least 1`, seats unchanged | 400 |
| Not more than available | `Only N seats available for this event`, seats unchanged | 409 |
| No past events | Booking an event that has started → `This event has already started and cannot be booked` | 400 |
| Booking record | Stores user, event, tickets, total price (price at booking × tickets), booked-at, status | — |
| Cancellation | Owner only (403), before the event starts (400), not twice (409); returns tickets to the event | — |
| Admin only | Create, update, delete, add seats → `403` for regular users | 403 |
| Event dates | New events (and changed dates) must be in the future | 400 |

## Run it locally

**Prerequisites:** Node.js 20+ (built and tested on Node 22) and npm.

### 1. Backend (port 4000)
```bash
cd backend
npm install
npm run seed      # optional: creates the admin account + 6 sample events
npm run dev       # http://localhost:4000/api
```
On first start the server creates `backend/data/events.db` and an admin account:

| Email | Password |
|---|---|
| `admin@events.local` | `admin123` |

Override settings with environment variables: `PORT`, `DATABASE_FILE`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. **Set `JWT_SECRET` in any real deployment.**

Production build: `npm run build && npm start`.

### 2. Frontend (port 5173)
```bash
cd frontend
npm install
npm run dev       # http://localhost:5173
```
The Vite dev server proxies `/api` to `http://localhost:4000`. To use a different API host, set `VITE_API_URL` (for example `https://api.example.com/api`) before `npm run build`.

Register a new account to book as a regular user, or log in as the admin to manage events.

## Testing & test report

```bash
cd backend  && npm test               # 72 API tests
cd backend  && npm run test:coverage  # with coverage
cd frontend && npm test               # 15 UI/unit tests
```

**Results (latest run)**

| Suite | Files | Tests | Result |
|---|---|---|---|
| Backend: auth | `tests/auth.test.ts` | 14 | ✅ pass |
| Backend: events | `tests/events.test.ts` | 39 | ✅ pass |
| Backend: bookings | `tests/bookings.test.ts` | 19 | ✅ pass |
| Frontend | `rules.test.ts`, `EventCard.test.tsx` | 15 | ✅ pass |

**Backend coverage:** 95.9% statements · 96.7% lines · 95.9% functions · 82.3% branches. The services layer, which holds the business rules, has 100% line coverage.

Full verbose output: [docs/backend-test-report.txt](docs/backend-test-report.txt) and [docs/frontend-test-report.txt](docs/frontend-test-report.txt).

## Screenshots

**Desktop**

| | |
|---|---|
| **Login** ![](docs/screenshots/01-login-desktop.png) | **Dashboard (laptop, admin)** ![](docs/screenshots/events-laptop.png) |
| **Wide monitor: 5 columns** ![](docs/screenshots/events-wide.png) | **My Bookings** ![](docs/screenshots/bookings-laptop.png) |

**Tablet**

<img src="docs/screenshots/events-tablet.png" width="420" alt="Events on tablet" />

**Phone**

| Login | Dashboard | Event cards | Booking sheet | My Bookings | Admin form |
|---|---|---|---|---|---|
| ![](docs/screenshots/09-login-mobile.png) | ![](docs/screenshots/events-mobile.png) | ![](docs/screenshots/events-mobile-cards.png) | ![](docs/screenshots/booking-mobile.png) | ![](docs/screenshots/bookings-mobile.png) | ![](docs/screenshots/admin-form-mobile.png) |

## TDD workflow & commit history

The backend was built in **Red → Green → Refactor** cycles, and the commit history shows it:

1. `test(auth)` failing specs → `feat(auth)` implementation
2. `test(events)` failing specs → `feat(events)` implementation
3. `test(bookings)` failing specs → `feat(bookings)` implementation
4. `refactor(bookings)` extracted the ticket-count validator and a shared "not started" guard, with tests still green

Run `git log --oneline` to see the sequence.

## My AI Usage

### Tools used
- **Claude Code** (Anthropic, Claude Opus model), running as the VS Code extension. Every commit it helped with carries a `Co-authored-by:` trailer.

### How I used it
- **Planning:** I gave Claude the assessment PDF and asked it to plan the stack and project structure. I chose Express + TypeScript + SQLite to keep setup to a single `npm install`, with no database server to run.
- **Writing tests first:** Claude drafted the Supertest specs for each feature from the business rules in the brief (unique codes, ticket validation, past events, cancellation rules). I committed them failing (red) before any implementation.
- **Implementation:** Claude generated the services, routes and middleware to make the tests pass, then a refactor pass to remove duplicated validation.
- **Frontend:** Claude scaffolded the React/Tailwind SPA (components, pages, API client) and its Vitest/Testing Library tests.
- **Debugging:** examples include Tailwind v4 requiring `@utility` instead of `@layer components` for `@apply`-composed classes, a dependency install that failed silently, and a TypeScript `erasableSyntaxOnly` build error.
- **Verification:** Claude drove the running app in a Playwright browser to check the register → book → my-bookings and admin flows, and captured the screenshots in this README.
- **Docs:** drafting this README and the test report.

### Reflection
AI made a large difference to speed. The full stack, with about 87 tests, came together in roughly an hour, which would not have been realistic by hand. The biggest gain came from writing tests first: the specs encoded the business rules exactly as written in the brief, so the generated implementation had a precise target and I could trust the green bar rather than eyeballing the code. AI was weakest on environment-specific details (tooling versions, a silently failed install), and those were caught by actually running the build, the tests and the app rather than assuming they worked. My role shifted from typing code to specifying behaviour, reviewing design decisions (transactions for seat consistency, an injectable clock, snapshotting the price at booking time) and verifying results.

The complete, unedited chat history is in [`prompts/`](prompts/).

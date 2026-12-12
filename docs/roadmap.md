# Roadmap

Each milestone is a **vertical slice** that ends with a green build, a small
commit series, and something we can demo. We do not start the next milestone
until the current one meets the Definition of Done in `requirements.md`.

## M0 — Foundations ✅

- [x] Product vision, scope, domain rules, user stories.
- [x] Architecture decision record.
- [x] Repository scaffold, tooling, formatting, linting.
- [x] Local PostgreSQL via Docker Compose.
- [x] CI workflow.
- [x] README quickstart.

**Exit:** a fresh clone can install, start the database, and run `npm run verify`.

## M1 — Walking skeleton ✅

- [x] Fail a repository test for "active products, newest first, paginated".
- [x] Products table + migration + seed.
- [x] `GET /api/products` use case, adapter, route, error envelope.
- [x] React catalog page consuming the real API.
- [x] Component test with MSW; API integration test with real PostgreSQL.

**Exit:** browser shows seeded products fetched from PostgreSQL through the API.

**Evidence:** 8 API tests (5 fast, 3 real-PostgreSQL), 7 web tests, typecheck,
lint, and production builds green. Integration tests were observed red before
the migration was applied, then green after it. CI runs the same gates.

## M2 — Catalog ✅

- [x] Product detail by slug.
- [x] Search (`q`), brand filter, price range, sorting.
- [x] Pagination UI and empty states.
- [x] Performance index migration; explain plan check.
- [x] API contract tests for invalid queries.

**Exit:** catalog can be explored entirely by mouse and keyboard.

**Evidence:** 30 API tests (unit + integration against real PostgreSQL), 19 web
tests, React Router 7 routes, index migration `0001`, and EXPLAIN evidence in
`docs/catalog-performance.md`.

## M3 — Accounts ✅

- [x] `users` table, scrypt password hasher, JWT session.
- [x] Register/login/logout/me endpoints with cookie + origin checks.
- [x] Route guards, auth context, login/register pages.
- [x] Rate limiting on auth endpoints.
- [x] Tests: hashing, timing-safe login, 401/403, validation.

**Exit:** customer can stay signed in across refreshes; admin routes reject
customers. The reusable `requireRole('ADMIN')` guard is covered at the
middleware boundary; the first concrete admin routes arrive in M6.

**Evidence:** 80 API tests and 44 web tests, including real-PostgreSQL
registration/login/session suites, timing-comparable unknown-email handling,
`429 RATE_LIMITED`, origin rejection, and cookie/refresh behaviour. The
red → green series and the honest follow-up commits are listed in
[`docs/tdd-workflow.md`](tdd-workflow.md#m3-evidence-honest).

## M4 — Cart ✅

- [x] `carts`, `cart_items` tables with constraints.
- [x] Add/update/remove/list use cases with stock validation.
- [x] Cart page, quantity stepper, optimistic updates with rollback.
- [x] Tests: stock limits, duplicate adds, totals, isolation between users.

**Exit:** two users cannot see each other's carts; totals always match server data.
Cart totals are recomputed from live catalog prices on every read; client totals
are never trusted.

**Evidence:** 93 API tests and 52 web tests, including real-PostgreSQL cart
suites covering duplicate adds, stock and `CART_FULL` limits, live-price
recalculation, and user isolation, plus web optimistic-update rollback. The
red → green series is listed in [`docs/tdd-workflow.md`](tdd-workflow.md#m4-evidence-honest).

## M5 — Checkout & orders

- [ ] `orders`, `order_items` tables; order number generation.
- [ ] Transactional checkout with conditional stock decrement and snapshot.
- [ ] Order state machine with cancellation/restock.
- [ ] Order history and detail pages.
- [ ] Concurrency integration test: two simultaneous checkouts, only one wins.

**Exit:** stock never goes negative under parallel load; history survives catalog edits.

## M6 — Admin

- [ ] Product create/edit/archive + validation.
- [ ] Admin order list, filters, transitions.
- [ ] Dashboard counts.
- [ ] Admin UI with role-guarded routes.

**Exit:** an admin can run the store end-to-end without touching SQL.

## M7 — Hardening & delivery

- [ ] Playwright critical-path E2E + axe accessibility checks.
- [ ] Security headers, request ids, structured logs, graceful shutdown.
- [ ] Dockerfiles + compose production profile.
- [ ] CI: Postgres service, tests, build, artifacts.
- [ ] README architecture diagram, API docs, demo script.
- [ ] Seed script with realistic data; performance check at 10k products.

**Exit:** one command runs the full stack; CI is green; the demo script works twice
in a row from a clean database.

## XP practices we deliberately exercise

| Practice                | How                                                             |
| ----------------------- | --------------------------------------------------------------- |
| Test-Driven Development | Red → green → refactor for every behaviour.                     |
| Pair programming        | Driver/navigator between the apprentice and the AI mentor.      |
| Small releases          | One thin vertical slice per milestone; deployable at all times. |
| Continuous integration  | Every push runs typecheck, lint, tests, build.                  |
| Refactoring             | Boy-scout rule on every change; no "cleanup sprint".            |
| Simple design           | No abstraction until a second use case demands it.              |
| Sustainable pace        | Small increments; no heroic all-nighters.                       |
| Collective ownership    | Code is reviewed against the requirements, not the author.      |

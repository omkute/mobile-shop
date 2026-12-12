# Volt — Smartphone Store

> A small, production-shaped ecommerce application for selling smartphones.
> Built as a craft apprenticeship: test-first, small releases, clean code, and
> extreme ownership of the whole stack.

---

## 1. Vision

Buying a phone online is noisy. Endless SKUs, fake urgency, specs nobody
explains, and checkout flows that hide the final price. **Volt** is a calm,
honest store: a curated catalog, clear specifications, transparent stock, and a
checkout that takes less than a minute.

The project exists to practise the craft Incubyte hires for: TDD, clean code,
Extreme Programming, full-stack ownership, and shipping something real.

## 2. Users

| Persona         | Needs                                                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Shopper**     | Find a phone that fits their budget and needs, know whether it is in stock, buy it without surprises, and track the order. |
| **Store admin** | Keep the catalog accurate, manage stock, and move orders through fulfillment without mistakes.                             |

## 3. Scope — v1

### In scope

- Public catalog: list, search, brand/price filters, sorting, product detail.
- Customer accounts: register, login, logout, persistent session.
- Server-side cart: add, change quantity, remove, stock-aware totals.
- Checkout with a shipping address and a **simulated** payment step (cash on delivery).
- Order placement with atomic stock reservation and an immutable price snapshot.
- Customer order history and cancellation while an order is still `PLACED`.
- Admin: product create/edit/archive, stock management, order list, fulfillment status transitions.
- Responsive, accessible UI.
- Automated tests at every layer, CI pipeline, Docker-based local environment.

### Explicit non-goals (for v1)

- Real payment gateway, refunds, invoices, or tax engine.
- Shipping-carrier integration or tracking numbers.
- Product reviews, ratings, wishlists, coupons, or recommendations.
- Guest carts (browsing is public; cart and checkout require an account).
- Multiple currencies, languages, or warehouses.
- Image uploads (products reference an image URL).
- Email/SMS notifications, password reset, social login, 2FA.
- Microservices, event streaming, or premature caching layers.

Anything in this list is a conscious trade-off, not an oversight. It can become
a later milestone once the core is solid.

## 4. Domain rules

1. **Money is integer minor units** (paise). No floating point. Currency is `INR`.
2. **Stock can never go negative.** Enforced by the database and by an atomic
   conditional decrement during checkout.
3. **Catalog prices can change; order prices cannot.** An order stores a
   snapshot of product name, price, and specs at purchase time.
4. **Cart prices are live.** A cart shows current catalog prices; the total is
   recomputed on every read.
5. **Order state machine:**

   ```text
   PLACED ──> SHIPPED ──> DELIVERED
      │
      └────> CANCELLED   (restocks every item, atomically)
   ```

   - `DELIVERED` and `CANCELLED` are terminal.
   - A `SHIPPED` order cannot be cancelled in v1.
   - Only an admin can mark `SHIPPED`/`DELIVERED`; the customer may cancel while `PLACED`.

6. **Cart limits:** quantity per line is 1–10; a line cannot exceed available
   stock; a cart holds at most 20 distinct products.
7. **Archived products disappear from the catalog** but remain visible in
   historical orders.
8. **Email addresses are unique, case-insensitive**, stored trimmed/lowercased.
9. **One active cart per customer.**
10. **Authorization:** customers can only see/modify their own cart and orders;
    admin routes require the `ADMIN` role.

## 5. User stories & acceptance criteria

Format: story → concrete, testable criteria. These become our test names.

### Epic A — Catalog

**US-1 Browse the catalog**
As a shopper, I want to see available phones so I can choose one.

- Only `ACTIVE` products are returned by the public API.
- Default sort is newest first; default page size is 12; page size max 50.
- Each card shows brand, model, key specs, price (INR), and stock state.
- An out-of-stock product is visible but cannot be added to the cart.

**US-2 Search, filter, and sort**
As a shopper, I want to narrow the catalog so I can compare relevant phones.

- `q` matches brand or model, case-insensitive.
- `brand` matches exactly, case-insensitive.
- `minPrice`/`maxPrice` are inclusive, expressed in rupees.
- `sort` accepts `newest`, `price_asc`, `price_desc`.
- Filters combine with AND; pagination metadata reflects the filtered set.
- Invalid parameters return `400 VALIDATION_ERROR`.

**US-3 View a product**
As a shopper, I want the full specification before buying.

- Lookup is by slug.
- An `ACTIVE` product returns `200`; missing or archived returns `404 NOT_FOUND`.
- The page shows description, full specs, price, stock, and availability.

### Epic B — Accounts

**US-4 Register**
As a new customer, I want an account so my cart and orders follow me.

- Name, email, and password are required.
- Password is 10–128 characters; strength composition is not imposed.
- Email is normalized; duplicates return `409 EMAIL_TAKEN`.
- Success creates a `CUSTOMER`, starts a session, and returns the user without the password hash.
- Passwords are stored as `scrypt` hashes with a per-password salt.

**US-5 Log in**
As a returning customer, I want to sign in securely.

- Correct credentials start a session.
- Wrong email or password returns the same generic `401 INVALID_CREDENTIALS` and takes a similar amount of time.
- The session JWT lives in an `HttpOnly`, `SameSite=Lax` cookie, valid for one hour.

**US-6 Session & authorization**
As a signed-in user, I want my session to persist predictably.

- `GET /api/auth/me` returns the current user or `401`.
- `POST /api/auth/logout` clears the cookie.
- Protected endpoints return `401 UNAUTHENTICATED` without a valid session.
- Admin endpoints return `403 FORBIDDEN` for customers.

### Epic C — Cart

**US-7 Add to cart**
As a signed-in shopper, I want to add a phone to my cart.

- Requires authentication.
- Adding an existing product increases its quantity.
- Quantity must stay within 1–10 and within available stock.
- Insufficient stock returns `409 INSUFFICIENT_STOCK` with available quantity.
- Response contains line items, live unit prices, line totals, and cart total.

**US-8 Change quantity**
As a shopper, I want to adjust quantities before checkout.

- Setting quantity to `0` removes the line (explicit `DELETE` is also supported).
- Every change is revalidated against current stock.
- The cart is always recalculated on the server; client totals are never trusted.

**US-9 Remove an item**
Remove a line cleanly; removing a missing line returns `404 CART_ITEM_NOT_FOUND`.

### Epic D — Checkout & orders

**US-10 Place an order**
As a shopper, I want to convert my cart into an order.

- Requires a non-empty cart and a valid Indian shipping address.
- The server re-reads every product, verifies stock, and decrements stock atomically inside one transaction.
- If any line is short on stock, the whole checkout fails with `409 INSUFFICIENT_STOCK` and no stock changes.
- Order items snapshot product id, name, unit price, and specs.
- The cart is cleared only after a successful commit.
- The response includes an order number, status `PLACED`, items, and total.

**US-11 View my orders**
As a shopper, I want to see what I bought and where it is.

- Orders are returned newest first, scoped to the current user.
- Another customer's order id returns `404` (not `403` — do not leak existence).
- Order detail includes the shipping address and status history timestamps.

**US-12 Cancel while placed**
As a shopper, I want to cancel a mistake before it ships.

- Only `PLACED` orders can be cancelled.
- Cancellation restocks all items atomically.
- Attempting to cancel `SHIPPED`/`DELIVERED`/`CANCELLED` returns `409 INVALID_ORDER_TRANSITION`.

### Epic E — Admin

**US-13 Manage products**
As an admin, I want the catalog to stay accurate.

- Create requires unique slug, non-empty brand/model, price ≥ 0, stock ≥ 0, valid image path, specs.
- Edit supports price, stock, description, image, specs, and status.
- Products are archived (`ARCHIVED`), never hard-deleted, so history remains intact.
- Archived products are hidden from the public catalog.

**US-14 Fulfil orders**
As an admin, I want to move orders through the fulfillment flow.

- Admin can list/search orders and filter by status.
- Allowed transitions: `PLACED → SHIPPED`, `SHIPPED → DELIVERED`, `PLACED → CANCELLED`.
- Invalid transitions return `409 INVALID_ORDER_TRANSITION`.
- Cancelling an order restocks it exactly once.

**US-15 See the store at a glance**
As an admin, I want a simple dashboard.

- Counts: active products, low-stock products (≤ 3), orders placed today, revenue of non-cancelled orders.
- Dashboard requires `ADMIN`.

### Cross-cutting

- **Errors** use one envelope:
  `{ "error": { "code": "STRING_CODE", "message": "human readable", "details": [...] } }`.
- **Validation** is applied at the HTTP edge with Zod schemas shared with the web client.
- **Accessibility:** semantic landmarks, labelled form controls, visible focus, keyboard-operable flows, WCAG 2.2 AA contrast.
- **Responsiveness:** usable at 360 px; product grid adapts 1/2/3/4 columns.
- **Security:** parameterized queries only, `HttpOnly` cookies, origin check on state-changing requests, auth rate limiting, secure headers, no secrets in the repo.
- **Observability:** structured request logs with request id; no passwords or tokens logged.

## 6. Non-functional requirements

| Area                 | Target                                                                    |
| -------------------- | ------------------------------------------------------------------------- |
| Catalog list latency | p95 < 300 ms with 10,000 seeded products locally                          |
| Availability         | API is stateless; restart-safe; graceful shutdown                         |
| Data integrity       | Stock cannot go negative under concurrent checkout                        |
| Test speed           | Unit suite < 5 s; integration suite < 60 s locally                        |
| Coverage intent      | Every business rule has at least one test; domain/use-case coverage ≥ 90% |
| Accessibility        | WCAG 2.2 AA, axe checks in E2E                                            |
| Browser support      | Current Chrome, Firefox, Safari, Edge                                     |
| Deployment           | One command locally (`docker compose up`), CI green on every push         |

## 7. Definition of Done (per increment)

A story is done only when:

1. A failing test was written first and now passes.
2. Unit **and** integration/component tests cover the behaviour and edge cases.
3. `npm run verify` is green (typecheck + lint + tests + build).
4. Public behaviour is documented (API or README) when it changes.
5. Accessibility and error states are handled in the UI.
6. The change is a small, reviewable commit series with Conventional Commit
   messages.
7. The app still starts from a clean checkout with the documented commands.
8. Behaviour changes follow the evidence workflow in `docs/tdd-workflow.md`
   (preserved red/green/refactor commits and PR evidence).

## 8. Demo script (the interview story)

1. Open the catalog, search "pixel", filter by price, open the detail page.
2. Register, add two phones, change quantity, try to exceed stock (blocked).
3. Check out with an address; show stock decremented and cart emptied.
4. Show the order in "My orders"; cancel it; show stock restored.
5. Log in as admin, create a phone, archive another, ship an order.
6. Show the test suite, CI pipeline, and the commit history.

## 9. Glossary

| Term                 | Meaning                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------- |
| **Product**          | A smartphone SKU in the catalog.                                                         |
| **Cart**             | A per-customer, server-side draft of intended purchases.                                 |
| **Order**            | An immutable record of a completed checkout, with a state machine.                       |
| **Snapshot**         | A copy of product data stored on an order so later catalog edits do not rewrite history. |
| **Active**           | Visible and purchasable in the public catalog.                                           |
| **Archived**         | Hidden from the catalog, retained for history.                                           |
| **Walking skeleton** | The thinnest end-to-end slice that proves UI, API, and database are wired together.      |

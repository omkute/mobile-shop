# Volt

A calm, curated smartphone store built as a craft apprenticeship: **TDD, clean
code, Extreme Programming, and full-stack ownership**.

> Status: Milestone 4 — cart. Shoppers can browse, search, filter, sort, and
> paginate active products, view product details by slug, create an account,
> sign in, stay signed in across refreshes, sign out, and manage a server-side
> cart with live pricing. Checkout, orders, and admin follow in `docs/roadmap.md`.

## Stack

- **API:** Node 24, TypeScript, Express 5, Zod 4, Drizzle ORM, PostgreSQL 17
- **Web:** React 19, Vite 7, TanStack Query 5, plain CSS
- **Contracts:** shared Zod schemas in `packages/contracts`
- **Tests:** Vitest, Supertest, React Testing Library, MSW
- **Local infrastructure:** Docker Compose
- **Agent workflow:** architect/builder/scout/reviewer — see below

## Quickstart

Prerequisites: Node 24+, Docker, npm 11+.

```sh
npm install
cp apps/api/.env.example apps/api/.env   # optional; sensible defaults exist
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

- Web: <http://localhost:3002>
- API: <http://localhost:3001/api/health>
- Catalog: <http://localhost:3001/api/products>

The Vite dev server proxies `/api` to port 3001, so cookies and requests stay
same-origin in development.

### Database scripts

```sh
npm run db:up          # start PostgreSQL 17 on localhost:5433
npm run db:down        # stop it (data volume is kept)
npm run db:reset       # delete the volume and start fresh
npm run db:migrate     # apply migrations to the dev database
npm run db:seed        # idempotent product seed
npm run db:migrate:test -w @volt/api   # apply migrations to volt_test
```

Integration tests use `postgresql://volt:volt@localhost:5433/volt_test`, a
separate database created by the Compose init script.

## Public API (catalog)

- `GET /api/products` — list active products. Query params: `q`, `brand`,
  `minPrice`, `maxPrice` (rupees, inclusive), `sort` (`newest`, `price_asc`,
  `price_desc`), `page` (default 1), `pageSize` (default 12, max 50).
- `GET /api/products/:slug` — fetch one active product by slug, including its
  description and full specs. Missing or non-active products return `404`.

## Public API (accounts)

- `POST /api/auth/register` — creates a `CUSTOMER`, sets the session cookie, and
  returns the public user. Duplicate emails return `409 EMAIL_TAKEN`.
- `POST /api/auth/login` — verifies normalized credentials, sets the session
  cookie, and returns the public user. Wrong email or password returns the same
  generic `401 INVALID_CREDENTIALS`.
- `GET /api/auth/me` — returns the current user, or `401 UNAUTHENTICATED`.
- `POST /api/auth/logout` — clears the session cookie and returns `204`.
- Auth endpoints rate-limit repeated attempts with `429 RATE_LIMITED` and
  `Retry-After`; state-changing requests from untrusted `Origin`s return `403`.
- The session is an `HttpOnly`, `SameSite=Lax` cookie valid for one hour. Set
  `WEB_ORIGIN` to the deployed web origin; it defaults to
  `http://localhost:3002`.

## Public API (cart)

- `GET /api/cart` — returns the current user's cart with live prices. Requires
  authentication (`401`).
- `POST /api/cart/items` — adds a product (`productId`, `quantity` 1–10). Adding
  the same product increments its quantity. Returns the updated cart. Quantity
  bounds are validated (`400`), insufficient stock returns `409
INSUFFICIENT_STOCK`, more than 20 distinct products returns `409 CART_FULL`,
  missing/archived products return `404`.
- `PATCH /api/cart/items/:productId` — sets the quantity for a line (0 removes
  it). Revalidated against current stock. Missing lines return `404
CART_ITEM_NOT_FOUND`.
- `DELETE /api/cart/items/:productId` — removes a line. Missing lines return
  `404`.

## Quality gates

```sh
npm run typecheck     # strict TypeScript, all workspaces
npm run lint          # ESLint 9 flat config
npm run test          # API + web tests
npm run build         # API bundle + web production build
npm run verify        # all of the above, in order
```

## TDD and quality evidence

Behaviour changes preserve a real red → green → refactor commit series and PR
evidence (red/green/refactor SHAs, commands, failures, results). See
[`docs/tdd-workflow.md`](docs/tdd-workflow.md). Historical milestones were not
retrofitted; M2 in particular landed as one commit (`8af4d58`).

## Architecture

```text
apps/api
  src/http/           Express routes, presenters, error envelope
  src/application/    use cases + repository ports
  src/domain/         entities and business rules
  src/infrastructure/ Drizzle repositories and adapters
  src/db/             schema, client, migrations, seed
  test/unit           fast, no IO
  test/integration    HTTP + real PostgreSQL

apps/web
  src/features/       catalog, auth, cart, checkout, admin (by milestone)
  src/components/     shared UI
  src/lib/            API client
  src/test/           MSW server + render helpers

packages/contracts    Zod schemas shared by API and web
docs/                 roadmap, ADRs, agent workflow
```

Dependencies point inward: HTTP → application → domain. Repositories implement
application ports; the domain knows nothing about Express, Drizzle, or React.
See `docs/decisions/0001-modular-monolith.md` for the reasoning.

## Agent workflow

This repository ships a cost-tiered OpenCode setup:

- **architect** (Kimi K3.1 Pro) plans, writes specs, delegates, and verifies. It
  cannot edit files or run arbitrary shell.
- **builder** (Beam Contributor) implements test-first.
- **scout** (Beam Contributor) explores read-only.
- **reviewer** (DeepSeek V4 Pro) independently reviews the diff.

Start a new OpenCode session at the repo root; the header should read
`architect · kimi-k3.1-pro`. Full details, costs, model swaps, and guardrails:
[`docs/architect-workflow.md`](docs/architect-workflow.md).

## Roadmap

Milestone plan and Definition of Done: [`docs/roadmap.md`](docs/roadmap.md).
Product scope and acceptance criteria: [`requirements.md`](requirements.md).

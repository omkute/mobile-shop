# ADR 0001 — Modular monolith, TypeScript end to end

- **Status:** Accepted
- **Date:** 2026-12-12
- **Deciders:** Project pair (apprentice + mentor)

## Context

We are building a production-shaped smartphone store as a craft apprenticeship.
The goals are learning and demonstrable quality, not premature scale. The
application needs a catalog, accounts, cart, checkout, and an admin area. One
developer plus an AI pair will maintain it, and we want the whole release cycle
— database, API, UI, tests, CI, deployment — to be owned by that pair.

The job description emphasises Java, REST, React, Ruby on Rails, TDD, clean
code, and full-stack ownership. We choose TypeScript for this project because
the local environment already has Node 24, it lets us practise the same
fundamentals (HTTP, SQL, transactions, auth, testing), and it keeps a single
language across the API, web client, and shared contracts. Java is still on the
learning plan; the architecture and TDD habits transfer directly.

## Decision

### Repository

npm workspaces monorepo:

```text
apps/api       Express + PostgreSQL API
apps/web       React single-page app
packages/contracts   Zod schemas and shared types
docs/          ADRs, roadmap
infra/         local infrastructure (database init)
```

### Backend — layered, dependencies point inward

```text
HTTP (Express routes, validation, presenters, error mapping)
  -> Application (use cases, ports/interfaces)
    -> Domain (entities, value objects, business rules)
Infrastructure (Drizzle repositories, password hashing, JWT) implements ports
```

- **Express 5** for HTTP. Small, explicit, easy to test with Supertest.
- **Zod 4** at the HTTP edge; unknown fields are stripped, types are inferred
  from the same schemas exported by `@volt/contracts`.
- **Drizzle ORM + `pg`** for SQL. Migrations are plain SQL files checked into the
  repository. Repositories return domain objects, never ORM rows.
- **PostgreSQL 17** in Docker. Integration tests run against a real database
  (`volt_test`), not an in-memory imitation, because our risk is in SQL and
  transactions, not in the ORM.
- **Ports and adapters** around repositories and security services so use cases
  can be unit-tested with in-memory fakes, while HTTP/DB behaviour is covered by
  integration tests.
- **Auth:** password hashing with Node's built-in `scrypt` (per-password salt,
  constant-time comparison); stateless JWT in an `HttpOnly`, `SameSite=Lax`
  cookie. Role claim drives `CUSTOMER`/`ADMIN` authorization. No refresh-token
  rotation in v1; a one-hour session with re-login is an accepted trade-off.
- **Money:** integer paise in the database and domain; formatted only at the
  presentation edge.

### Frontend

- **React 19 + Vite 7 + TypeScript strict**, feature-folder structure.
- **React Router 7** for routes; **TanStack Query 5** for server state and cache
  invalidation. No global state library until the cart/auth needs it.
- **Zod contract validation** on API responses: the client fails loudly instead
  of rendering corrupted data.
- **Vitest + React Testing Library + MSW 2** for component tests.
- Plain CSS with design tokens. No component library: we want to practise
  semantic HTML, layout, and accessibility directly.
- **Playwright** for the critical-path E2E suite in M7.

### Testing strategy

| Layer           | Tool                               | Scope                                                |
| --------------- | ---------------------------------- | ---------------------------------------------------- |
| Domain/unit     | Vitest                             | Money, stock, cart totals, order state machine       |
| Use case        | Vitest + fakes                     | Orchestration, authorization, errors                 |
| API integration | Vitest + Supertest + real Postgres | Routing, validation, status codes, SQL, transactions |
| Component       | RTL + MSW                          | Loading, success, empty, error, interaction          |
| E2E             | Playwright                         | Browse → login → cart → checkout → admin ship        |

Tests are named after the behaviour, not the method. We aim for one assertion
concept per test and a failing test before each production change.

### Deliberate simplifications

- Modular monolith, not microservices: one deployable API and one static web app.
- Simulated payment (cash on delivery), no payment provider.
- Single currency (INR), single warehouse, no tax engine.
- No image uploads; products store a path/URL.
- No guest cart; authentication is required to add to cart.
- No event bus; order state changes happen synchronously in a transaction.

## Consequences

**Positive**

- One language and one contract source of truth; fewer integration surprises.
- Use cases stay framework-free and fast to test.
- Real PostgreSQL tests catch constraint and concurrency bugs early.
- The app can be run and demoed from a clean checkout with Docker Compose.
- Clear seams for future extraction (payments, notifications) without a rewrite.

**Negative / risks**

- A monolith can rot without discipline: we enforce layer boundaries by review
  and dependency direction, not by tooling (yet).
- Running a real database in tests is slower than in-memory fakes; we keep the
  integration suite focused.
- Node `scrypt` is acceptable but an Argon2id upgrade is a known future option.
- Single JWT without refresh rotation means sessions expire after an hour.
- TypeScript is not Java; if a future employer requires Java specifically, the
  concepts must be re-expressed in that ecosystem.

## Alternatives considered

| Alternative              | Why not now                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Ruby on Rails monolith   | Excellent fit for CRUD, but Ruby is not installed and the goal includes exercising React + API boundaries explicitly.           |
| Next.js full-stack       | Blurs server/client boundaries; separate API makes HTTP, cookies, and authorization explicit learning targets.                  |
| Microservices            | Operational overhead with no scale requirement; would dilute the craft focus.                                                   |
| Prisma ORM               | Great DX, but we want visible SQL and a light runtime; Drizzle keeps queries close to the metal.                                |
| In-memory/SQLite test DB | Would hide PostgreSQL-specific behaviour (constraints, `FOR UPDATE`, concurrent decrements) that we specifically want to learn. |
| Redux/Zustand            | TanStack Query plus local state is enough; add a store only when a real need appears.                                           |

## Follow-ups

- Add refresh-token rotation if session UX becomes a priority.
- Evaluate Argon2id and a secret manager before any real deployment.
- Revisit caching (HTTP cache headers, CDN) only after measuring the catalog.
- Write ADRs for auth, money handling, and checkout concurrency when those
  milestones land.

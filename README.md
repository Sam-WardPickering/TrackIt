# TrackIt — Issue Tracker

A full-stack issue tracker built as an **application under test** for a QA portfolio. The app is small on purpose; the point is the test suite around it, which covers every layer of the test pyramid and runs in CI on every push.

**What this project shows:**

- 156 automated tests across unit, API, security, E2E and accessibility layers
- A 6-job GitHub Actions pipeline, including a ZAP security scan that fails the build on new findings
- 11 real defects found by testing (auth bugs, accessibility failures, security misconfigurations, a validation bug), each fixed and guarded by a test or scan
- An experiment with Playwright's AI test agents (planner, generator, healer), measured against my own suite with planted bugs: see [`docs/ai-agents.md`](docs/ai-agents.md)
- The reasoning behind the test design (see [Decisions](#decisions)), not just the tools

    ┌──────────────────────────────────┐
    │ ZAP baseline scan                │  ← CI security gate
    ├──────────────────────────────────┤
    │ E2E (18) + accessibility (3)     │  ← Playwright + axe-core, full app in Docker
    ├──────────────────────────────────┤
    │ API (24) + security (15)         │  ← Playwright API testing
    ├──────────────────────────────────┤
    │ Unit (96)                        │  ← Vitest + React Testing Library
    └──────────────────────────────────┘

## Stack

**Backend** (`/server`)
- Node + Express + TypeScript
- SQLite (`better-sqlite3`) with parameterized queries
- JWT auth (`jsonwebtoken`) + bcrypt password hashing
- Zod for request validation

**Frontend** (`/client`)
- React + TypeScript + Vite
- React Router
- `data-test` attributes throughout for stable test selectors

**Testing**
- Vitest + React Testing Library (unit and component)
- Playwright (API, E2E, accessibility) with the Page Object Model
- axe-core (`@axe-core/playwright`) for WCAG 2 A/AA checks
- OWASP ZAP baseline scan in CI

**Infrastructure**
- Docker images for server and client, run together with Docker Compose
- GitHub Actions CI, 6 parallel jobs

## Getting started

### Run with Docker Compose (recommended)

```bash
docker compose up -d --build   # server on :4000, client on :5173
docker compose down            # stop and remove containers
```

The server seeds a fresh database every time it starts.

### Run locally without Docker

```bash
# Backend
cd server
npm install
npm run seed     # creates trackit.db with known users + issues
npm run dev      # http://localhost:4000

# Frontend (separate terminal)
cd client
npm install
npm run dev      # http://localhost:5173 (proxies /api to :4000)
```

### Seeded credentials (dev only)

| Role   | Email                | Password     |
| ------ | -------------------- | ------------ |
| Admin  | admin@trackit.test   | Password123  |
| Member | member@trackit.test  | Password123  |

## Running the tests

From the project root, after `npm install`:

```bash
npm run test:unit   # Vitest — no server needed
npm run test:api    # Playwright API + security — needs the server on :4000
npm run test:e2e    # Playwright E2E + accessibility — needs the full app (docker compose up -d)
```

First E2E run on a new machine: `npx playwright install chromium`.

Playwright is split into two projects: `api` (no browser, `baseURL` :4000) and `e2e` (Chrome, `baseURL` :5173). A failed E2E test keeps a trace and screenshot; open the report with `npx playwright show-report`.

## Test suite breakdown

### Unit tests — 96 tests (Vitest)

| File | Tests | What it covers |
| ---- | ----- | -------------- |
| `statusTransitions.test.ts` | 20 | FSM: valid/invalid transitions, same-status rejection, `getAllowedTransitions` |
| `permissions.test.ts` | 8 | `canEditIssue` / `canDeleteIssue` — admin, reporter, assignee, stranger |
| `prioritySort.test.ts` | 7 | Priority weight ordering, tie-break by `updated_at`, immutability |
| `auth.test.ts` | 8 | bcrypt hash/verify, JWT sign/verify, tampered token rejection |
| `schemas.test.ts` | 45 | Zod validation: register, login, createIssue, updateIssue — boundary values, whitespace-only titles |
| `PriorityBadge.test.tsx` | 4 | Renders correct label per priority level |
| `StatusBadge.test.tsx` | 4 | Renders correct label per status |

### API tests — 24 tests (Playwright)

| File | Tests | What it covers |
| ---- | ----- | -------------- |
| `login.api.spec.ts` | 5 | Valid login, wrong email/password, missing fields, invalid format |
| `register.api.spec.ts` | 5 | Happy path (unique email), duplicate, validation |
| `issues.api.spec.ts` | 12 | CRUD (delete verified with a follow-up GET), reassign, status and priority filters, legal/illegal transitions, no-auth 401, ownership 403 |
| `users.api.spec.ts` | 2 | Admin stats endpoint: admin 200, member 403 (RBAC) |

A shared auth fixture (`tests/fixtures/auth.fixture.ts`) logs in as admin and provides the token.

### Security tests — 15 tests (Playwright)

| File | Tests | What it covers |
| ---- | ----- | -------------- |
| `sql-injection.api.spec.ts` | 12 | Login email (4 payloads), login password (4), issue status filter (4) |
| `jwt-tampering.api.spec.ts` | 3 | Tampered token, empty Bearer, missing Bearer prefix |

All queries use parameterized statements, so injection payloads return auth errors — not data leaks.

### E2E tests — 18 tests (Playwright, Page Object Model)

| Spec | Tests | What it covers |
| ---- | ----- | -------------- |
| `login.e2e.spec.ts` | 4 | Successful login, wrong password, empty form, protected route redirects to `/login` |
| `issues.e2e.spec.ts` | 1 | Filter by status |
| `register.e2e.spec.ts` | 2 | New user registers and lands on the issues list; duplicate email error |
| `session.e2e.spec.ts` | 4 | Logout, refresh keeps the user logged in, logout after refresh, bad saved token |
| `ai-generated/create.spec.ts` | 2 | Create with priority and assignee; whitespace-only title rejected |
| `ai-generated/update.spec.ts` | 3 | Change status (badge, message, options, persists after reload); reassign; error shown when an update fails (blocked API request) |
| `ai-generated/delete.spec.ts` | 1 | Delete shows the exact message and the issue stays gone after reload |
| `ai-generated/listing.spec.ts` | 1 | HTML in a title is rendered as plain text (XSS) |

Page objects live in `tests/e2e/pages/` (`LoginPage`, `RegisterPage`, `IssuesPage`). Helpers generate unique test data (`uniqueTitle()`, `uniqueEmail()`).

The `ai-generated/` specs were written by Playwright's AI generator from a plan I reviewed, then kept on merit after comparing them with my hand-written versions (see [`docs/ai-agents.md`](docs/ai-agents.md)). `tests/e2e/seed.spec.ts` is the setup test the AI agents start from.

### Accessibility tests — 3 tests (axe-core)

| Spec | What it covers |
| ---- | -------------- |
| `pages.a11y.spec.ts` | WCAG 2 A/AA scan of the login, register and issues pages; fails on any critical or serious violation |

The issues page is scanned only after the list has loaded, so badges and buttons are included in the scan.

## Findings

Testing found 11 real defects. Each is fixed, and each is now guarded by a test or the ZAP gate.

| # | Found by | Finding | Fix |
| - | -------- | ------- | --- |
| 1 | Exploratory testing → E2E | **Logout after a page refresh** left the user on `/issues` with a dead session: the token was cleared but the screen never updated | Token kept in React state so logout always re-renders; regression test proven to fail before the fix |
| 2 | Exploratory testing → E2E | **A stale or invalid saved token** let the user onto `/issues`, where every request failed with "Invalid or expired token" | API client logs the user out on a 401 from any request that sent a token; regression test proven to fail before the fix |
| 3 | axe-core | Sign in button text contrast 4.46:1 (needs 4.5:1) | Darker button colour (6.29:1) |
| 4 | axe-core | Register link contrast 3.99:1 on the dark background | Separate, lighter link colour (5.98:1) |
| 5 | axe-core | Links distinguishable by colour only | Links underlined |
| 6 | axe-core | Delete button contrast 3.76:1 | Darker red (4.83:1) |
| 7 | axe-core | High priority and Closed status badges below 4.5:1 | Lighter badge text (5.4:1 and 7.0:1) |
| 8 | ZAP | Missing security headers on the app (CSP, anti-clickjacking, nosniff, Permissions-Policy, cross-origin isolation) | Headers added to the built app; full E2E suite used to prove the CSP didn't break anything |
| 9 | ZAP | API sent `Access-Control-Allow-Origin: *` — any website could call it | CORS removed; the browser only calls the API through the same-origin proxy |
| 10 | ZAP | API advertised `X-Powered-By: Express` | Header disabled |
| 11 | AI planner (Playwright test agent) | **A title of only spaces** created a blank issue: validation counted characters before trimming them | `.trim()` before the length check in the create and update schemas; unit tests written first (failing), then the fix; the E2E test was tracked with `test.fail()` until fixed |

UX notes (not defects): validation errors show a generic "Validation failed" message even though the server returns field-level detail, and there's no client-side validation, so errors only appear after a round trip to the server.

## Decisions

- **Health-check polling instead of `sleep`.** CI waits for `/health` (and Compose's healthcheck) rather than guessing a startup time, which removes a source of flaky runs.
- **Test the built app, not the dev server.** The client container serves the production build with `vite preview` — "test what you ship". E2E tests, accessibility scans and ZAP all run against it.
- **E2E is deliberately small.** Business rules (status workflow, validation, permissions) are covered by fast unit and API tests. E2E covers user journeys and behaviour only the browser can show, so it stays fast and stable.
- **Self-contained test data.** Tests create their own uniquely named issues and users instead of relying on seed data, so they can run in parallel and don't break if the seed changes.
- **YAGNI in the test code.** Page-object locators are added when a test needs them; credentials live in one test-data file, with environment variables deferred until there's a real environment that needs them.
- **Regression tests must fail first.** Both auth bugs were reproduced in a failing test before being fixed, then the test was run again to prove the fix.
- **Security headers on the built app only.** The dev server is excluded because React Fast Refresh injects an inline script the CSP would block. In production these headers would normally be set at the web server or CDN.
- **No CORS.** Every browser request goes through the client's same-origin `/api` proxy, so no other origin needs access. If the client were ever hosted on a separate domain, CORS would allow exactly that one origin.
- **AI-generated tests are reviewed, not trusted.** The planner's plan was reviewed before anything was generated (own data, parallel-safe, one outcome per check, right layer), generated tests were kept only where they beat or added to mine, and the healer has an added rule: never weaken an assertion, and track app bugs with `test.fail()` rather than skipping them.
- **ZAP as a gate, not a report.** Accepted alerts are recorded with reasons in `.zap/rules.tsv`; anything new fails the build. The AJAX spider (`-j`) is used because a single-page app has no plain links for the standard crawler to follow.

## CI

GitHub Actions runs **6 parallel jobs** on every push and pull request:

| Job | What it does |
| --- | ------------ |
| Server | Typecheck + build |
| Client | Typecheck + build |
| Unit tests | Vitest |
| API tests | Builds the server image, waits for `/health`, runs API + security tests |
| E2E tests | Starts the full app with Docker Compose, runs E2E + accessibility tests, uploads the Playwright HTML report |
| ZAP baseline scan | Starts the full app, crawls it with ZAP's AJAX spider, fails on any alert not accepted in `.zap/rules.tsv`, uploads the ZAP report |

## API overview

| Method | Path                      | Auth      | Notes                                  |
| ------ | ------------------------- | --------- | -------------------------------------- |
| POST   | `/api/auth/register`      | –         | Create account, returns JWT            |
| POST   | `/api/auth/login`         | –         | Returns JWT                            |
| GET    | `/api/issues`             | Bearer    | Supports `?status=&priority=&assignee_id=` |
| GET    | `/api/issues/:id`         | Bearer    |                                        |
| POST   | `/api/issues`             | Bearer    | Validated by Zod                       |
| PATCH  | `/api/issues/:id`         | Bearer    | Enforces permissions + status workflow |
| DELETE | `/api/issues/:id`         | Bearer    | Reporter or admin only                 |
| GET    | `/api/users`              | Bearer    | For assignee selection                 |
| GET    | `/api/users/admin/stats`  | Bearer+Admin | RBAC target                         |

## Project structure

    .github/workflows/ci.yml   6-job pipeline
    .zap/rules.tsv             accepted ZAP alerts, with reasons
    client/                    React app (+ Dockerfile, security headers in vite.config.ts)
    server/                    Express API (+ Dockerfile)
    tests/
      unit/                    Vitest unit + component tests
      api/                     Playwright API + security tests
      e2e/
        flows/                 user-journey specs
        ai-generated/          specs written by Playwright's AI generator, reviewed and kept on merit
        accessibility/         axe-core scans
        pages/                 page objects
      fixtures/                Playwright fixtures (auth)
      helpers/                 unique test data, axe helper
      test-data/               seeded users
    .claude/agents/            Playwright AI agent definitions (healer includes my guardrail)
    specs/                     reviewed AI test plan
    docs/                      testing guide, AI agents write-up and lab notebook
    docker-compose.yml         server + client

## Testing guide

See [`docs/TESTING-GUIDE.md`](docs/TESTING-GUIDE.md) for a breakdown of every testing seam in the codebase, organized by test type.

## How I used AI

I used an AI assistant (Claude) as a mentor and code reviewer throughout. I designed and wrote the tests; several app fixes were drafted with AI help. Every change was checked by the test suite — including watching the regression tests fail before each fix.

I also ran a structured experiment with Playwright's AI test agents: planning, generating and healing tests, then planting bugs to compare what their tests and mine actually catch. The results, including where the agents helped and where they needed a tester's review, are in [`docs/ai-agents.md`](docs/ai-agents.md).

## What's next

- k6 performance smoke test against the API
- Cross-browser runs (Firefox, WebKit)

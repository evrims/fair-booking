# Fair Booking

B2B application for booking meeting slots at a fair stand. Staff log in with Microsoft Entra ID; visitors register without login. Portfolio and learning project.

Read before starting any task:

- `docs/domain-model.md`: entities, roles, business rules
- `docs/architecture.md`: modules, layers, flows, milestones
- `docs/adr/`: decisions already made; follow them
- `docs/security.md`: security baseline; every change and every AWS step must follow it

## Stack

- pnpm workspaces monorepo: `apps/api`, `apps/worker`, `apps/web`, `packages/shared`
- API: Node.js LTS, TypeScript (strict), Express, Zod, Prisma ORM, PostgreSQL, `jose`, `pino`
- Worker: Node.js, AWS SDK v3 (SQS, SES)
- Web: React, Vite, MUI, MSAL React, HeyAPI-generated client
- Tests: Vitest, Supertest, Testcontainers
- Local services: Docker Compose (PostgreSQL, LocalStack, Mailpit)

## Architecture rules

- Business logic lives in services and domain code in plain TypeScript. It never imports Express.
- Routes only validate input (Zod), call one service method and map the result.
- Dependencies are passed through constructors and wired in `src/container.ts`.
- A module uses another module only through its service, never its repository or tables.
- Every staff endpoint requires authentication and an explicit role check.
- Writes that change several rows run in one transaction. Business changes that trigger emails write outbox rows in the same transaction.
- Throw domain errors (`NotFoundError`, `ConflictError`, `ForbiddenError`, `ValidationError`); the error middleware maps them to Problem Details responses.
- Updates use optimistic locking with the `version` column and return 409 on conflict.

## Conventions

- Schemas and shared types go in `packages/shared`.
- Database columns in `snake_case`, TypeScript in `camelCase`.
- Timestamps in UTC (`timestamptz`); fair dates are interpreted in the fair's time zone.
- Never log tokens or personal data (names, emails, phone numbers).
- No secrets in code; use environment variables and `.env.example`.
- Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`).

## Frontend scope

The frontend is not a learning focus, except authentication and authorization.

- **Auth and authorization (explain in detail, minimal steps):** MSAL setup, login and logout, silent token renewal, attaching the access token to API calls, handling 401 and 403, route guards, and showing or hiding UI by role.
- **Everything else (screens, forms, tables):** build it with MUI and the generated client, in larger steps, with only a short summary.
- Roles come from the API's `GET /api/v1/me` response, not from reading tokens in the browser. The access token is meant for the API only.

## Workflow

1. For each task, propose a plan first and wait for approval.
2. Keep every step minimal: one concept per step, the smallest change that works, ideally under ~200 changed lines. Split anything larger into several steps.
3. After each step, explain in a few sentences what was added, why, and which files matter, so the developer understands it before moving on. Then stop and wait.
4. Prefer the simplest working solution first; add abstractions only when a later step needs them.
5. Each step builds and passes tests, and ends in one commit.
6. Add or update tests for every business rule and every authorization check, including forbidden cases.
7. Don't change files in `docs/adr/` without asking; propose a new ADR instead.
8. Don't add dependencies without saying why.
9. Never create AWS resources without asking first, and tag every resource `Project=fair-booking`. Never create a NAT gateway without explicit approval.
10. When a session created or started anything in AWS, remind the developer before ending to run `./scripts/session.sh stop` and `./scripts/session.sh status` (see `docs/deployment/README.md`).

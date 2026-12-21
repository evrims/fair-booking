# 0002: Express first, structured for a later NestJS migration

- Status: accepted
- Date: 2026-12-21

## Context

The API will first be built with Express to learn the fundamentals, then migrated to NestJS. The migration should touch as little code as possible.

## Decision

- Business logic lives in plain TypeScript: domain code and application services, with dependencies passed through the constructor.
- Express is a thin HTTP layer: routes, middleware and mapping only. Routes validate input and call one service method.
- A small composition root (`src/container.ts`) creates services and repositories by hand. In NestJS this becomes modules and providers.
- Cross-cutting concerns (authentication, role checks, error handling, request logging) are separate middleware, so they map to NestJS guards, interceptors and exception filters.
- Errors are domain error classes (e.g. `NotFoundError`, `ConflictError`), translated to HTTP responses in one place.

## Consequences

- The NestJS migration replaces the HTTP layer and the composition root; services, domain code and repositories stay unchanged.
- Comparing both versions shows what a framework adds and what good structure already provides.
- Slightly more structure than a typical small Express app.

## Alternatives considered

- **Start with NestJS:** faster to a consistent structure, but hides the fundamentals that Express makes visible.
- **Plain Express without layers:** quicker at first, but a migration would mean a rewrite.

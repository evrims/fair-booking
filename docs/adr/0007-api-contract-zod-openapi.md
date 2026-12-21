# 0007: API contract with Zod and generated OpenAPI

- Status: accepted
- Date: 2026-12-21

## Context

The web app and the API should share one contract, and the frontend client should be generated, not written by hand.

## Decision

- Request and response schemas are written with Zod in `packages/shared`.
- The OpenAPI 3.1 spec is generated from these schemas and served at `/openapi.json`.
- The web app's client is generated from the spec with HeyAPI.
- Errors use Problem Details (RFC 9457) with `type`, `title`, `status`, `detail` and, for validation, a list of field errors.
- Routes are versioned with the prefix `/api/v1`; public visitor routes live under `/api/v1/public`.

## Consequences

- One source of truth for validation, types and documentation.
- Breaking changes show up as type errors in the web app.
- The NestJS version can keep the same Zod schemas.

## Alternatives considered

- **Hand-written OpenAPI file:** drifts from the code.
- **`class-validator` DTOs:** natural in NestJS, but would need changes during the Express phase.

# 0005: PostgreSQL with Prisma ORM

- Status: accepted
- Date: 2026-12-21

## Context

The data is relational (fairs, slots, companies, contacts, registrations). The project should use tools that enterprise customers commonly use, and still build solid database understanding: relations, constraints, transactions, indexes and migrations.

## Decision

- Use PostgreSQL 17, locally in Docker and on AWS as RDS.
- Use Prisma ORM: the data model in `schema.prisma`, the generated type-safe client for data access, and `prisma migrate` for SQL migrations.
- Put integrity in the database: foreign keys, unique constraints, and check constraints (e.g. `ends_at > starts_at`). Constraints Prisma can't express in the schema are added to the migration SQL by hand.
- Complex queries and reports use TypedSQL (`.sql` files with typed results) instead of contorted ORM calls.
- Query logging is on in development, so every ORM call's SQL is visible.
- Store timestamps as `timestamptz` in UTC; each fair stores its IANA time zone for display and date checks.
- Migrations are reviewed before they are applied and run once per deployment as a separate step, never on container start.

## Consequences

- Widely used in Node.js and NestJS projects, so the skills transfer directly to customer work.
- One readable schema file to design and review the data model.
- Prisma hides SQL more than query-builder ORMs; query logging and hand-written SQL for reports compensate.
- Some PostgreSQL features (check and exclusion constraints, partial indexes) need manual migration SQL.

## Alternatives considered

- **Drizzle:** schema and queries closer to SQL, lightweight; less common in customer projects so far.
- **TypeORM:** common in NestJS projects, but less type-safe and with more known pitfalls.

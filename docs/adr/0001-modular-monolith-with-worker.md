# 0001: Modular monolith with a separate notification worker

- Status: accepted
- Date: 2026-12-21

## Context

The application has a small number of users (staff of one company plus visitors at a fair stand) and one team. It still needs clear boundaries so parts can be extracted later, and sending emails must not slow down or break requests.

## Decision

Build one API process split into modules by business capability (`fairs`, `companies`, `registrations`, `opportunities`, `notifications`, `audit`), sharing one PostgreSQL database. Modules talk to each other only through service interfaces. Sending emails runs in a separate worker process that reads from a queue.

User management is not a module: Entra ID owns staff identities. Logging is a cross-cutting concern, not a service.

## Consequences

- One deployable API, one database, simple transactions across modules.
- The worker shows how a separate service works (its own process, scaling and failure handling) without the cost of full microservices.
- Module boundaries must be kept by convention and code review; nothing technically stops a module from reading another module's tables.

## Alternatives considered

- **Microservices per module:** separate deployments and databases add network calls, distributed transactions and operational work that this scale doesn't need.
- **Sending emails inside the request:** simpler, but a slow or failing email provider would slow down or fail registrations.

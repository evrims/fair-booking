# Architecture

Fair Booking is a modular monolith: one API process, one worker process for notifications, one PostgreSQL database and a React single-page app. Staff log in with Microsoft Entra ID; visitors register without login. The target platform is AWS.

## Context

```mermaid
flowchart LR
    staff[Admin / FairManager] -->|browser, Entra login| web[Web app]
    visitor[Visitor] -->|phone via QR code| web
    web -->|HTTPS + JWT| api[Fair Booking API]
    web -->|OIDC login| entra[Microsoft Entra ID]
    api -->|validates tokens with JWKS| entra
    api --> db[(PostgreSQL)]
    api -->|outbox rows| db
    worker[Notification worker] -->|reads queue| queue[[SQS]]
    api -->|dispatches outbox| queue
    worker -->|sends email| ses[Amazon SES]
    ses --> reps[Representatives / Contacts]
```

## Containers

| Container | Technology                                  | Responsibility                                             |
| --------- | ------------------------------------------- | ---------------------------------------------------------- |
| Web app   | React, Vite, MUI, MSAL, HeyAPI client       | Staff UI and public visitor pages                          |
| API       | Node.js, TypeScript, Express (NestJS later) | REST API, business rules, authorization, outbox dispatcher |
| Worker    | Node.js, TypeScript                         | Consumes the queue and sends emails                        |
| Database  | PostgreSQL                                  | All business data, audit log, outbox                       |
| Queue     | Amazon SQS (LocalStack locally)             | Decouples sending emails from requests                     |
| Email     | Amazon SES (Mailpit locally)                | Delivers emails                                            |
| Identity  | Microsoft Entra ID                          | Staff login, app roles `Admin` and `FairManager`           |

## Modules

The API is split by business capability. A module may call another module only through that module's public service interface, never its repository or tables.

| Module          | Owns                                                        |
| --------------- | ----------------------------------------------------------- |
| `fairs`         | Fairs, fair access codes, representatives, slots            |
| `companies`     | Companies, contacts                                         |
| `registrations` | Registrations, public registration flow                     |
| `opportunities` | Opportunities                                               |
| `notifications` | Outbox messages, email templates, dispatcher                |
| `audit`         | Audit events                                                |
| `auth`          | Token validation, current user, role checks (cross-cutting) |

## Layers

```
HTTP layer       routes, middleware, request/response mapping   (Express now, NestJS later)
Application      services: use cases, transactions, authorization rules
Domain           entities, value objects, business rules (plain TypeScript)
Infrastructure   repositories (ORM), SQS client, email client, config
```

- Business logic never imports Express. Services receive their dependencies through the constructor.
- Request and response shapes are Zod schemas in `packages/shared`; they also generate the OpenAPI spec.
- Moving to NestJS replaces only the HTTP layer and the wiring (see [ADR 0002](adr/0002-express-first-nestjs-ready.md)).

## Key flows

### Staff request

1. The web app gets an access token from Entra via MSAL and calls the API.
2. Auth middleware validates the token and builds the current user (object ID, name, roles).
3. The route validates input with Zod and calls a service.
4. The service checks authorization, runs the use case in a transaction, writes audit events and returns the result.

### Visitor registration and email

```mermaid
sequenceDiagram
    participant V as Visitor (phone)
    participant A as API
    participant D as PostgreSQL
    participant Q as SQS
    participant W as Worker
    participant E as SES
    V->>A: POST /public/fairs/{slug}/registrations (access code)
    A->>D: transaction: registrations + outbox messages
    A-->>V: 201 Created
    A->>D: dispatcher reads pending outbox rows
    A->>Q: send messages, mark rows dispatched
    W->>Q: receive message
    W->>E: send email
    W->>Q: delete message (on success)
```

## Local development

`docker compose up` starts PostgreSQL, LocalStack (SQS) and Mailpit (catches emails, web UI on port 8025). API, worker and web app run with `pnpm dev`. Entra login uses a development app registration with `http://localhost` redirect URIs.

## AWS target

| Need                      | AWS service                                                         |
| ------------------------- | ------------------------------------------------------------------- |
| API and worker containers | ECS on Fargate behind an Application Load Balancer                  |
| Database                  | RDS for PostgreSQL (Multi-AZ in production), deletion protection on |
| Queue                     | SQS with a dead-letter queue                                        |
| Email                     | SES with a verified domain                                          |
| Web app                   | S3 + CloudFront                                                     |
| Secrets and config        | Secrets Manager, SSM Parameter Store                                |
| Logs and metrics          | CloudWatch                                                          |
| Infrastructure as code    | Terraform, data layer in its own state                              |

## Repository layout

```
apps/
  api/        Express API (modules under src/modules)
  worker/     notification worker
  web/        React app
packages/
  shared/     Zod schemas, types, OpenAPI generation
docs/
  domain-model.md
  architecture.md
  adr/
docker-compose.yml
CLAUDE.md
```

## Milestones

| #   | Milestone                     | Outcome                                           |
| --- | ----------------------------- | ------------------------------------------------- |
| 0   | Repository setup              | Monorepo, Docker Compose, CI with lint and tests  |
| 1   | Authentication                | Entra login, JWT validation, roles, `/me`         |
| 2   | Fairs, representatives, slots | Admin manages fairs; managers create slots        |
| 3   | Companies and contacts        | CRUD, visitor-created companies                   |
| 4   | Public registration           | QR code, open slots, register self and colleagues |
| 5   | Notifications                 | Outbox, SQS, worker, emails                       |
| 6   | Opportunities                 | Created from slots                                |
| 7   | Audit and concurrency         | Audit log, optimistic locking                     |
| 8   | AWS deployment                | Containers, RDS, SQS, SES, CloudFront             |
| 9   | NestJS migration              | API rebuilt on NestJS, same domain code           |

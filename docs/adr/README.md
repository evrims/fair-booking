# Architecture decision records

Each file records one decision: its context, the decision, its consequences and the alternatives considered. A decision is changed by adding a new ADR that supersedes the old one, never by rewriting history.

| ADR                                            | Decision                                                                 | Status   |
| ---------------------------------------------- | ------------------------------------------------------------------------ | -------- |
| [0001](0001-modular-monolith-with-worker.md)   | Modular monolith with a separate notification worker                     | accepted |
| [0002](0002-express-first-nestjs-ready.md)     | Express first, structured for a later NestJS migration                   | accepted |
| [0003](0003-entra-id-authentication.md)        | Microsoft Entra ID for staff authentication, hosted on AWS               | accepted |
| [0004](0004-public-visitor-registration.md)    | Public visitor registration with a fair access code                      | accepted |
| [0005](0005-postgresql-and-prisma.md)          | PostgreSQL with Prisma ORM                                               | accepted |
| [0006](0006-async-notifications-outbox-sqs.md) | Asynchronous notifications with a transactional outbox, SQS and a worker | accepted |
| [0007](0007-api-contract-zod-openapi.md)       | API contract with Zod and generated OpenAPI                              | accepted |
| [0008](0008-network-layout-without-nat.md)     | Network layout without a NAT gateway                                     | accepted |

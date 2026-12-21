# 0006: Asynchronous notifications with a transactional outbox, SQS and a worker

- Status: accepted
- Date: 2026-12-21

## Context

Registrations trigger emails to representatives and to contacts who gave an email. An email must be sent if and only if the registration was saved, and sending must not slow down or fail the request.

## Decision

1. In the same database transaction as the business change, the API inserts rows into `outbox_messages` (e.g. type `registration.created`).
2. A dispatcher in the API process reads pending rows (`FOR UPDATE SKIP LOCKED`), sends them to SQS and marks them dispatched.
3. The notification worker receives messages from SQS, renders the email and sends it via SES. It deletes the message only after success.
4. Failed messages are retried; after several failures SQS moves them to a dead-letter queue, which is monitored.
5. The worker is idempotent: each message has an ID, and sending the same message twice must not send two emails.

Locally, LocalStack provides SQS and Mailpit catches emails.

## Consequences

- No lost emails and no emails for rolled-back changes.
- Delivery is at least once, so idempotency is required.
- Two extra moving parts (queue, worker) to run and monitor.

## Alternatives considered

- **Send directly after commit in the request:** an email is lost if the process crashes between commit and send.
- **pg-boss (queue inside PostgreSQL):** fewer components and a good fit for small systems, but this project wants to learn a cloud queue.
- **BullMQ with Redis:** adds Redis just for the queue.

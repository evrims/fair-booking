# Security baseline

Every step, local or on AWS, follows this baseline. A deviation needs an ADR that states the risk and why it is accepted.

## Network

```mermaid
flowchart LR
    internet((Internet)) -->|HTTPS 443| cf[CloudFront]
    internet -->|HTTPS 443| alb[Load balancer]
    cf --> s3[(S3 bucket, private)]
    alb -->|port 3000, from load balancer SG only| api[API tasks]
    api -->|5432, from API and migration SGs only| db[(RDS, private subnets)]
    worker[Worker tasks] -->|HTTPS| sqs[SQS / SES]
    api -->|HTTPS| sqs
```

| Rule                                              | How                                                                                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| The database is never reachable from the internet | RDS in private subnets, "Publicly accessible" = No, no route to an internet gateway                                      |
| Only the application can reach the database       | RDS security group allows port 5432 only from the API, worker and migration task security groups, never from an IP range |
| Only the load balancer can reach the API          | API security group allows the app port only from the load balancer's security group                                      |
| Only HTTPS from the outside                       | Load balancer listens on 443 with an ACM certificate; port 80 only redirects to 443                                      |
| The frontend bucket is private                    | S3 Block Public Access on; CloudFront reads it through Origin Access Control                                             |
| Developers don't open database ports              | For debugging, use ECS Exec into a task or a one-off task; no bastion with SSH, no public database                       |

Tasks run in public subnets without a NAT gateway to save costs; see [ADR 0008](adr/0008-network-layout-without-nat.md).

## Encryption

- RDS storage encryption on (KMS); connections to the database use TLS with certificate verification.
- HTTPS everywhere: CloudFront, load balancer, API Gateway, AWS APIs.
- S3, SQS and Secrets Manager encrypted at rest (default).

## Identity and access

- People: IAM Identity Center with MFA. No IAM users with access keys, no root usage.
- Containers: a separate task role per service with only the permissions it needs, e.g. the worker may `sqs:ReceiveMessage`/`DeleteMessage` on one queue and `ses:SendEmail` from one identity. The execution role may only pull its image and read its own secrets.
- CI/CD: GitHub Actions assumes an IAM role via OIDC, restricted to this repository and the `main` branch. No stored AWS keys.
- Database: separate users. The app user can read and write data but can't change the schema; only the migration user can run DDL. The master user is used for nothing else.

## Secrets

- Secrets live in Secrets Manager (RDS-managed master password, app database password) and reach containers through the task definition's `secrets`.
- Never in Git, Docker images, Terraform outputs, logs or plain environment files. `.env` is git-ignored; `.env.example` has placeholders only.
- Rotate the database password at least once to practice it.

## Application

- Every staff endpoint requires a valid Entra token (signature, issuer, audience, expiry, scope) and an explicit role check; record-level checks in services.
- Public endpoints require the fair access code and are rate limited (see [ADR 0004](adr/0004-public-visitor-registration.md)).
- All input validated with Zod; unknown fields rejected; queries only through the ORM or parameterized SQL.
- Errors as Problem Details without stack traces, SQL or internal IDs of other records.
- `helmet` security headers; CORS allows only the frontend's origin; CloudFront sends a Content Security Policy.
- Request size limits and timeouts.

## Data protection (GDPR)

- Store only what the use case needs; contact email and phone are optional.
- No personal data or tokens in logs; log IDs instead.
- Define a retention period for visitor data and implement deletion (open question in the domain model).

## Supply chain and containers

- Lockfile committed; `pnpm audit` and Trivy (dependencies and image) run in CI; Renovate or Dependabot keeps dependencies current.
- Small, pinned base images (e.g. `node:<version>-alpine` by digest); containers run as a non-root user with a read-only root file system where possible.
- ECR image scanning on push.

## Operations

- CloudTrail on (management events), so every API action in the account is recorded.
- RDS: automated backups, deletion protection, final snapshot on delete.
- Alarms on 5xx errors, failing tasks and the dead-letter queue (step D8).
- Optional: GuardDuty for threat detection (costs money after the trial).

## Checklist per deployment step

- [ ] Nothing new is reachable from the internet except CloudFront and the load balancer (or API Gateway)
- [ ] Security groups reference other security groups, not `0.0.0.0/0` (except the load balancer on 443/80)
- [ ] New IAM permissions are scoped to specific resources, no `*` actions
- [ ] No secrets in code, images, logs or outputs
- [ ] Resources tagged `Project=fair-booking`

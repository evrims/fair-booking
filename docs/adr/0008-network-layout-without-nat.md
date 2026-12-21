# 0008: Network layout without a NAT gateway

- Status: accepted
- Date: 2026-12-21

## Context

Best practice is to run application containers in private subnets and give them outbound internet access through a NAT gateway (to pull images and call AWS APIs such as SQS, SES and Secrets Manager). A NAT gateway costs more than $30 per month even when idle, which is too much for a learning project. The alternative, VPC interface endpoints for each AWS service, also costs a fixed amount per endpoint and availability zone.

## Decision

- One VPC with public and private subnets in two availability zones.
- RDS runs in the private subnets, without internet access, reachable only from application security groups.
- ECS tasks (API, worker, migrations) run in public subnets with a public IP so they can reach ECR and AWS APIs without a NAT gateway.
- Their security groups allow **no inbound traffic from the internet**: the API accepts only the load balancer's security group, the worker and migration tasks accept nothing.
- S3 is reached through a free gateway endpoint.

## Consequences

- No NAT gateway costs; the database stays fully private.
- Tasks have public IPs, so their protection rests on security groups. A security group mistake would expose a task directly. The per-step checklist in `docs/security.md` checks this.
- Each task's public IPv4 address costs a small hourly fee.
- For a production setup, revisit this: private subnets for tasks with a NAT gateway or VPC endpoints.

## Alternatives considered

- **Private subnets + NAT gateway:** the standard production setup; rejected for cost.
- **Private subnets + VPC interface endpoints:** no internet path at all, but several endpoints with fixed monthly costs.

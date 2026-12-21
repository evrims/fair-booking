# Deployment

Fair Booking is deployed to AWS step by step. Each step is first done by hand in the AWS console and written down as a runbook in this folder. Terraform later rebuilds the same setup as code (step D7).

Region: `eu-central-1` (Frankfurt). Every resource gets the tag `Project=fair-booking`.

## Steps

| Step           | What                                                                                                       | Runbook               |
| -------------- | ---------------------------------------------------------------------------------------------------------- | --------------------- |
| D0             | Account security and cost guardrails                                                                       | this file, below      |
| D1             | Docker image of the API pushed to ECR                                                                      | `d1-ecr.md`           |
| D2             | RDS PostgreSQL in private subnets                                                                          | `d2-rds.md`           |
| D3             | API on ECS Fargate behind a load balancer, secrets, migrations as a one-off task                           | `d3-ecs-api.md`       |
| D3b (optional) | API Gateway HTTP API in front of the API: Entra JWT authorizer, throttling; compare with the load balancer | `d3b-api-gateway.md`  |
| D4             | Frontend on S3 + CloudFront, Entra redirect URI                                                            | `d4-frontend.md`      |
| D5             | SQS queue, worker service, SES                                                                             | `d5-notifications.md` |
| D6             | GitHub Actions deployment via OIDC                                                                         | `d6-cicd.md`          |
| D7             | Terraform: base stack and session stack                                                                    | `d7-terraform.md`     |
| D8             | CloudWatch logs and alarms                                                                                 | `d8-monitoring.md`    |

## D0: Account security and cost guardrails

Do this before creating any other resource.

### Security

1. Turn on MFA for the root user. Never create access keys for root.
2. Enable IAM Identity Center and create your own admin user; use it for daily work.
3. Set up the AWS CLI in WSL with `aws configure sso` and sign in with `aws sso login`.

### Budget alerts

In Billing and Cost Management → Budgets, create a monthly cost budget `fair-booking-monthly` with email alerts:

| Alert           | Threshold | Type       |
| --------------- | --------- | ---------- |
| Early warning   | $10       | Actual     |
| Check now       | $25       | Actual     |
| Stop everything | $50       | Actual     |
| Trend           | $25       | Forecasted |

Also:

- Turn on **Free Tier usage alerts** (Billing preferences).
- Turn on **Cost Anomaly Detection** with a daily email summary.
- Activate `Project` as a **cost allocation tag** (Billing → Cost allocation tags), so Cost Explorer can show this project's costs. It applies to costs from the day it is activated.

Budgets alert; they don't stop spending. Stopping resources is your job (next section).

### Things that cost money even when idle

| Resource                  | Approx. cost when left running | How to avoid                                                       |
| ------------------------- | ------------------------------ | ------------------------------------------------------------------ |
| NAT gateway               | $30+/month                     | Don't create one; run tasks in public subnets with security groups |
| Application Load Balancer | ~$20/month                     | Delete after the session (Terraform session stack)                 |
| RDS instance              | ~$15/month                     | Stop after the session; it restarts by itself after 7 days         |
| Public IPv4 addresses     | ~$4/month each                 | Stop tasks; release unused Elastic IPs                             |

Prices are approximate for Frankfurt; check the AWS Pricing Calculator.

## Daily sessions

`scripts/session.sh` starts, stops and checks the project's resources.

```bash
./scripts/session.sh start    # start RDS, scale ECS services to 1
./scripts/session.sh stop     # scale ECS services to 0, stop RDS
./scripts/session.sh status   # list everything that may still cost money
```

From step D7 on, `start` and `stop` also apply and destroy the Terraform session stack.

### End-of-session checklist

- [ ] `./scripts/session.sh stop`
- [ ] `./scripts/session.sh status` shows no running services, RDS `stopped` (or `stopping`), no load balancer, no NAT gateway
- [ ] No unexpected resources in the "Tagged resources" list
- [ ] Glance at Cost Explorer once a week

## D3b: API Gateway (optional, decide after D3)

Goal: learn API Gateway and decide whether it should replace the load balancer.

- Put an HTTP API in front of the ECS service via VPC Link.
- Configure a JWT authorizer for Entra ID (v2 tokens: `accessTokenAcceptedVersion: 2` in the API's app registration manifest).
- Set throttling limits per route, stricter for `/api/v1/public/*`.
- The API keeps validating tokens and checking roles itself; the gateway is an extra layer.
- Compare two setups: HTTP API → load balancer → ECS, and HTTP API → VPC Link → Cloud Map → ECS (no load balancer, pay per request).
- Record the outcome in an ADR: keep the load balancer, add API Gateway, or replace the load balancer.

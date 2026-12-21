#!/usr/bin/env bash
# Start, stop and check the fair-booking AWS resources for a learning session.
# Usage: ./scripts/session.sh start|stop|status
# Override names with environment variables, e.g. CLUSTER=my-cluster ./scripts/session.sh status

set -uo pipefail

REGION="${AWS_REGION:-eu-central-1}"
PROJECT="${PROJECT:-fair-booking}"
CLUSTER="${CLUSTER:-fair-booking}"
SERVICES="${SERVICES:-api worker}"
DB_ID="${DB_ID:-fair-booking-db}"

aws_cli() { aws --region "$REGION" "$@"; }

rds_status() {
  aws_cli rds describe-db-instances --db-instance-identifier "$DB_ID" \
    --query 'DBInstances[0].DBInstanceStatus' --output text 2>/dev/null || echo "not found"
}

scale_services() {
  local count="$1"
  for svc in $SERVICES; do
    if aws_cli ecs update-service --cluster "$CLUSTER" --service "$svc" \
      --desired-count "$count" >/dev/null 2>&1; then
      echo "ECS service $svc: desired count set to $count"
    else
      echo "ECS service $svc: not found, skipped"
    fi
  done
}

start() {
  local status
  status="$(rds_status)"
  if [[ "$status" == "stopped" ]]; then
    echo "Starting RDS $DB_ID (takes a few minutes)..."
    aws_cli rds start-db-instance --db-instance-identifier "$DB_ID" >/dev/null
    aws_cli rds wait db-instance-available --db-instance-identifier "$DB_ID"
    echo "RDS $DB_ID is available"
  else
    echo "RDS $DB_ID: $status"
  fi
  scale_services 1
}

stop() {
  scale_services 0
  local status
  status="$(rds_status)"
  if [[ "$status" == "available" ]]; then
    aws_cli rds stop-db-instance --db-instance-identifier "$DB_ID" >/dev/null
    echo "Stopping RDS $DB_ID (it restarts by itself after 7 days)"
  else
    echo "RDS $DB_ID: $status"
  fi
  echo "Run './scripts/session.sh status' to check that nothing is left running."
}

status() {
  echo "== ECS services (cluster $CLUSTER) =="
  for svc in $SERVICES; do
    aws_cli ecs describe-services --cluster "$CLUSTER" --services "$svc" \
      --query 'services[0].[serviceName,status,desiredCount,runningCount]' --output text 2>/dev/null \
      || echo "$svc: not found"
  done

  echo
  echo "== RDS =="
  echo "$DB_ID: $(rds_status)"

  echo
  echo "== Load balancers (cost money while they exist) =="
  aws_cli elbv2 describe-load-balancers --query 'LoadBalancers[].LoadBalancerName' --output text 2>/dev/null

  echo
  echo "== NAT gateways (should be empty) =="
  aws_cli ec2 describe-nat-gateways --filter Name=state,Values=available \
    --query 'NatGateways[].NatGatewayId' --output text 2>/dev/null

  echo
  echo "== Unattached Elastic IPs (should be empty) =="
  aws_cli ec2 describe-addresses --query 'Addresses[?AssociationId==null].PublicIp' --output text 2>/dev/null

  echo
  echo "== Resources tagged Project=$PROJECT =="
  aws_cli resourcegroupstaggingapi get-resources --tag-filters "Key=Project,Values=$PROJECT" \
    --query 'ResourceTagMappingList[].ResourceARN' --output text 2>/dev/null | tr '\t' '\n'
}

case "${1:-}" in
  start) start ;;
  stop) stop ;;
  status) status ;;
  *) echo "Usage: $0 start|stop|status"; exit 1 ;;
esac

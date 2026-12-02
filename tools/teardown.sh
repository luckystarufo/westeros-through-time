#!/bin/sh
# Removes everything tools/deploy.sh created (bucket contents, bucket, CloudFront, alarms, budget).
set -eu
cd "$(dirname "$0")/.."
export AWS_DEFAULT_REGION=us-east-1 AWS_REGION=us-east-1
[ -f .local/outputs.json ] || { echo "No .local/outputs.json: nothing recorded as deployed from here"; exit 1; }
BUCKET=$(python3 -c "import json;print(json.load(open('.local/outputs.json'))['Westeros']['BucketName'])")
printf 'Delete the Westeros stack and empty %s? Type yes: ' "$BUCKET"; read -r A; [ "$A" = yes ] || { echo aborted; exit 1; }
aws s3 rm "s3://$BUCKET" --recursive --no-progress
tools/cdk.sh destroy Westeros --force
rm -f .local/outputs.json

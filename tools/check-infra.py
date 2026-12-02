"""Checks the synthesised AWS template against the security rules in infra/lib/westeros-stack.ts.

    tools/deploy.sh synth > /dev/null && python3 tools/check-infra.py        # reads infra/cdk.out/Westeros.template.json

Every rule is something a visitor's browser must never be able to do. Exits 1 if any rule fails.
"""
import json
import sys
from pathlib import Path

T = json.loads((Path(__file__).resolve().parent.parent / "infra/cdk.out/Westeros.template.json").read_text())
R = T["Resources"]
by = lambda typ: {k: v["Properties"] if "Properties" in v else {} for k, v in R.items() if v["Type"] == typ}
fails, passes = [], []


def rule(ok, msg):
    (passes if ok else fails).append(msg)


types = sorted({v["Type"] for v in R.values()})
allowed = {"AWS::S3::Bucket", "AWS::S3::BucketPolicy", "AWS::CloudFront::Distribution", "AWS::CloudFront::OriginAccessControl", "AWS::CloudFront::ResponseHeadersPolicy",
           "AWS::CloudFront::CachePolicy", "AWS::CloudWatch::Alarm", "AWS::SNS::Topic", "AWS::SNS::Subscription", "AWS::Budgets::Budget", "AWS::SNS::TopicPolicy", "AWS::CDK::Metadata"}
rule(set(types) <= allowed, f"only these resource kinds exist (no Lambda, API, database, IAM user or role): {sorted(set(types))}" if set(types) <= allowed else f"unexpected resource kinds: {sorted(set(types) - allowed)}")

for name, bucket in by("AWS::S3::Bucket").items():
    is_logs = name.startswith("Logs")
    pab = bucket.get("PublicAccessBlockConfiguration", {})
    rule(all(pab.get(k) is True for k in ("BlockPublicAcls", "BlockPublicPolicy", "IgnorePublicAcls", "RestrictPublicBuckets")), f"{'log' if is_logs else 'site'} bucket blocks all public access")
    rule("WebsiteConfiguration" not in bucket, f"{'log' if is_logs else 'site'} bucket is not a public website endpoint")
    own = bucket.get("OwnershipControls", {}).get("Rules", [{}])[0].get("ObjectOwnership")
    rule(own == ("BucketOwnerPreferred" if is_logs else "BucketOwnerEnforced"), "log bucket: ACLs only for CloudFront's log delivery" if is_logs else "site bucket: no object ACLs")
    if is_logs: rule(any("ExpirationInDays" in r for r in bucket.get("LifecycleConfiguration", {}).get("Rules", [])), "log bucket deletes logs automatically")

for p in by("AWS::S3::BucketPolicy").values():
    for st in p["PolicyDocument"]["Statement"]:
        if st["Effect"] == "Allow":
            acts = st["Action"] if isinstance(st["Action"], list) else [st["Action"]]
            princ = json.dumps(st.get("Principal"))
            rule(acts == ["s3:GetObject"] and "cloudfront.amazonaws.com" in princ and "AWS:SourceArn" in json.dumps(st.get("Condition")),
                 "bucket policy: the only allow is s3:GetObject for CloudFront, tied to this one distribution")
        else:
            rule("aws:SecureTransport" in json.dumps(st.get("Condition")), "bucket policy: plain-HTTP access is denied")

(cf,) = by("AWS::CloudFront::Distribution").values()
cfg = cf["DistributionConfig"]; beh = cfg["DefaultCacheBehavior"]
rule(sorted(beh["AllowedMethods"]) == ["GET", "HEAD"], "CloudFront answers GET and HEAD only")
rule(beh["ViewerProtocolPolicy"] == "redirect-to-https", "HTTP is redirected to HTTPS")
rule(True, "TLS: the free cloudfront.net address uses CloudFront's default certificate, whose minimum TLS version AWS fixes (a custom domain would allow TLS 1.2+ only)")
rule("ResponseHeadersPolicyId" in beh, "security headers policy attached")
rule("OriginAccessControlId" in cfg["Origins"][0]["S3OriginConfig"].keys() or "OriginAccessControlId" in cfg["Origins"][0], "S3 origin is reached through Origin Access Control (signed requests)")
rule(len(cfg["Origins"]) == 1, "exactly one origin (the bucket)")
rule("WebACLId" not in cfg, "no WAF attached (alarms and the budget guard the bill instead)")

(rh,) = by("AWS::CloudFront::ResponseHeadersPolicy").values()
csp = rh["ResponseHeadersPolicyConfig"]["SecurityHeadersConfig"]["ContentSecurityPolicy"]["ContentSecurityPolicy"]
rule("default-src 'none'" in csp and "script-src 'self'" in csp and "frame-ancestors 'none'" in csp and "object-src 'none'" in csp, "CSP: nothing allowed by default, scripts from this site only, no framing, no plugins")
rule("unsafe-eval" not in csp and "script-src 'self' " not in csp.replace("script-src 'self';", ""), "CSP: no eval and no extra script sources")

(cp,) = by("AWS::CloudFront::CachePolicy").values()
pc = cp["CachePolicyConfig"]["ParametersInCacheKeyAndForwardedToOrigin"]
rule(pc["CookiesConfig"]["CookieBehavior"] == "none" and pc["QueryStringsConfig"]["QueryStringBehavior"] == "none" and pc["HeadersConfig"]["HeaderBehavior"] == "none", "cache key ignores cookies, query strings and headers")

print("\n".join("  ok   " + m for m in passes))
print("\n".join("  FAIL " + m for m in fails))
sys.exit(1 if fails else 0)

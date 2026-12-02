// Everything the Westeros page needs on AWS. It is a static site, so there is deliberately NO backend:
// no Lambda, no API, no database, no forms, no cookies. Nothing a visitor can send ever reaches code or storage.
//
//   browser ──HTTPS──> CloudFront (GET/HEAD only) ──signed, private──> S3 bucket (not public)
//
// Least-privilege choices (each one is checked by tools/check-infra.py against the synthesised template):
//   * the bucket blocks all public access, forces HTTPS, and only this one distribution may read it (Origin Access Control)
//   * the bucket policy allows s3:GetObject only: no listing, no writes, no other principal
//   * the distribution answers GET and HEAD only (no POST/PUT/DELETE reach it), and redirects HTTP to HTTPS
//   * a strict Content-Security-Policy and the usual security headers; search engines are told not to index it
//   * the cache key ignores cookies, query strings and request headers, so nobody can fill the cache with junk variants
//   * alarms + a budget email you if traffic or cost jumps; `tools/deploy.sh offline` switches the site off in one command
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as cw from 'aws-cdk-lib/aws-cloudwatch';
import * as cwActions from 'aws-cdk-lib/aws-cloudwatch-actions';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subs from 'aws-cdk-lib/aws-sns-subscriptions';
import * as budgets from 'aws-cdk-lib/aws-budgets';

export interface WesterosStackProps extends cdk.StackProps {
  notifyEmail: string;
  enabled: boolean;
  logs: boolean; // keep access logs (who loaded the page); see docs/aws.md
}

// What the page is allowed to load. Everything is our own origin except the CARTO map tiles (images) and the YouTube
// player (an iframe). No third-party script runs: Leaflet is vendored in web/vendor/. 'unsafe-inline' is for styles only
// (the page sets sizes and positions from code); inline *scripts* stay blocked.
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://cartocdn-gusc.global.ssl.fastly.net",
  "media-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src https://www.youtube-nocookie.com",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join('; ');

export class WesterosStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: WesterosStackProps) {
    super(scope, id, props);

    // --- Storage: a private bucket; the only reader is the distribution below -------------------------
    const bucket = new s3.Bucket(this, 'Site', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED, // no ACLs
      removalPolicy: cdk.RemovalPolicy.DESTROY, // tools/teardown.sh empties it first
    });

    // --- Access logs: one line per request, in a SEPARATE private bucket that deletes them after 90 days ---------
    // (CloudFront's log delivery needs ACLs on this bucket; the site bucket above has none.)
    const logBucket = props.logs ? new s3.Bucket(this, 'Logs', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_PREFERRED,
      lifecycleRules: [{ expiration: cdk.Duration.days(90) }],
      removalPolicy: cdk.RemovalPolicy.DESTROY, // tools/teardown.sh empties it first
    }) : undefined;

    // --- Headers on every response ---------------------------------------------------------------------
    const headers = new cloudfront.ResponseHeadersPolicy(this, 'Headers', {
      securityHeadersBehavior: {
        contentSecurityPolicy: { contentSecurityPolicy: CSP, override: true },
        strictTransportSecurity: { accessControlMaxAge: cdk.Duration.days(730), includeSubdomains: true, override: true },
        contentTypeOptions: { override: true },
        frameOptions: { frameOption: cloudfront.HeadersFrameOption.DENY, override: true },
        referrerPolicy: { referrerPolicy: cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN, override: true },
      },
      customHeadersBehavior: {
        customHeaders: [
          { header: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=()', override: true },
          { header: 'Cross-Origin-Opener-Policy', value: 'same-origin', override: true },
          { header: 'X-Robots-Tag', value: 'noindex, nofollow', override: true }, // unlisted: keep it out of search engines
        ],
      },
    });

    // --- Cache: static files only; nothing the visitor sends is part of the cache key --------------------
    const cachePolicy = new cloudfront.CachePolicy(this, 'Cache', {
      defaultTtl: cdk.Duration.hours(1),
      minTtl: cdk.Duration.seconds(0),
      maxTtl: cdk.Duration.days(1),
      cookieBehavior: cloudfront.CacheCookieBehavior.none(),
      headerBehavior: cloudfront.CacheHeaderBehavior.none(),
      queryStringBehavior: cloudfront.CacheQueryStringBehavior.none(),
      enableAcceptEncodingGzip: true,
      enableAcceptEncodingBrotli: true,
    });

    // --- CloudFront: HTTPS, GET/HEAD only ---------------------------------------------------------------
    const distribution = new cloudfront.Distribution(this, 'Cdn', {
      comment: 'Westeros Through Time',
      enabled: props.enabled,
      defaultRootObject: 'index.html',
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100, // the cheapest edge locations
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      enableLogging: props.logs,
      logBucket,
      logFilePrefix: 'cf/',
      logIncludesCookies: false,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(bucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
        cachedMethods: cloudfront.CachedMethods.CACHE_GET_HEAD,
        cachePolicy,
        originRequestPolicy: undefined, // forward nothing to S3
        responseHeadersPolicy: headers,
        compress: true,
      },
      // S3 answers 403 (not 404) for a file that does not exist when listing is not allowed: show a plain 404 page instead
      errorResponses: [
        { httpStatus: 403, responseHttpStatus: 404, responsePagePath: '/404.html', ttl: cdk.Duration.minutes(5) },
        { httpStatus: 404, responseHttpStatus: 404, responsePagePath: '/404.html', ttl: cdk.Duration.minutes(5) },
      ],
    });

    // --- Watching the bill: an email when traffic or cost jumps -----------------------------------------
    const topic = new sns.Topic(this, 'Alerts', { displayName: 'Westeros alerts' });
    topic.addSubscription(new subs.EmailSubscription(props.notifyEmail)); // confirm the subscription email once

    const metric = (name: string) => new cw.Metric({
      namespace: 'AWS/CloudFront', metricName: name, statistic: 'Sum', period: cdk.Duration.hours(1),
      dimensionsMap: { DistributionId: distribution.distributionId, Region: 'Global' },
    });
    const alarm = (name: string, m: cw.Metric, threshold: number, description: string) =>
      new cw.Alarm(this, name, {
        metric: m, threshold, evaluationPeriods: 1, comparisonOperator: cw.ComparisonOperator.GREATER_THAN_THRESHOLD,
        treatMissingData: cw.TreatMissingData.NOT_BREACHING, alarmDescription: description,
      }).addAlarmAction(new cwActions.SnsAction(topic));
    alarm('RequestsSpike', metric('Requests'), 20000, 'More than 20,000 requests in an hour: unusual for a page shared with friends. Run  tools/deploy.sh offline  to switch it off.');
    alarm('TransferSpike', metric('BytesDownloaded'), 2 * 1024 ** 3, 'More than 2 GB sent in an hour. Run  tools/deploy.sh offline  to switch it off.');

    // The month's AWS bill passing (or forecast to pass) $5. Budgets are free.
    const subscribers = [{ subscriptionType: 'EMAIL', address: props.notifyEmail }];
    new budgets.CfnBudget(this, 'SpendAlarm', {
      budget: { budgetType: 'COST', timeUnit: 'MONTHLY', budgetLimit: { amount: 5, unit: 'USD' } },
      notificationsWithSubscribers: [
        { notification: { notificationType: 'ACTUAL', comparisonOperator: 'GREATER_THAN', threshold: 80, thresholdType: 'PERCENTAGE' }, subscribers },
        { notification: { notificationType: 'FORECASTED', comparisonOperator: 'GREATER_THAN', threshold: 100, thresholdType: 'PERCENTAGE' }, subscribers },
      ],
    });

    new cdk.CfnOutput(this, 'Url', { value: `https://${distribution.distributionDomainName}/` });
    new cdk.CfnOutput(this, 'BucketName', { value: bucket.bucketName });
    if (logBucket) new cdk.CfnOutput(this, 'LogBucketName', { value: logBucket.bucketName });
    new cdk.CfnOutput(this, 'DistributionId', { value: distribution.distributionId });
  }
}

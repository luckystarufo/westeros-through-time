// The CDK app. The only setting is the notification email in .local/deploy.json (git-ignored):
//   { "notifyEmail": "you@example.com" }      (optional: "logs": false keeps no access logs)
// Pass  -c enabled=false  (tools/deploy.sh offline) to switch the site off without deleting anything.
import * as fs from 'fs';
import * as path from 'path';
import * as cdk from 'aws-cdk-lib';
import { WesterosStack } from '../lib/westeros-stack';

const configPath = path.join(__dirname, '..', '..', '.local', 'deploy.json');
if (!fs.existsSync(configPath)) throw new Error(`Missing ${configPath}: create it with {"notifyEmail": "you@example.com"}`);
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
if (typeof config.notifyEmail !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(config.notifyEmail)) {
  throw new Error(`${configPath}: "notifyEmail" must be an email address`);
}

const app = new cdk.App();
new WesterosStack(app, 'Westeros', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-east-1' },
  description: 'Westeros Through Time: a static fan page (private S3 + CloudFront, no backend)',
  notifyEmail: config.notifyEmail,
  enabled: app.node.tryGetContext('enabled') !== 'false',
  logs: config.logs !== false, // set "logs": false in .local/deploy.json to keep no access logs
});

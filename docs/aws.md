# Hosting on AWS (free `cloudfront.net` link)

A static site, so the setup is small and has **no backend at all**: no Lambda, no API, no database, no forms, no cookies. Nothing a
visitor sends can reach code or storage.

```
browser ──HTTPS──> CloudFront (GET/HEAD only) ──signed, private──> S3 bucket (not public)
                        └── access logs ──> a second private bucket (deleted after 90 days)
```

You get a link like `https://d1234abcd.cloudfront.net/`. It costs about $0 to a few cents a month for a page shared with friends
(S3 is ~5 MB, CloudFront's free tier covers 1 TB a month).

## What is locked down, and how it is checked

| Risk | What stops it |
|---|---|
| Someone reads or lists the bucket directly | All public access blocked; the one allow is `s3:GetObject` for this CloudFront distribution (Origin Access Control); no listing; HTTP denied |
| Someone writes or deletes files | The distribution answers **GET and HEAD only**; the bucket has no write permission for anyone but you |
| Someone uses your AWS account from the page | There are no AWS credentials, API endpoints or functions behind the page to call |
| Malicious script on the page | Strict **Content-Security-Policy**: scripts from this site only (Leaflet is vendored in `web/vendor/`), no inline scripts, no framing, no plugins; plus HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy` |
| Filling the cache with junk | The cache key ignores cookies, query strings and headers |
| A surprise bill | An email when traffic spikes (more than 20,000 requests or 2 GB in an hour), a $5 budget email, the cheapest CloudFront price class, and `tools/deploy.sh offline` to switch the site off |
| Search engines listing it | `X-Robots-Tag: noindex` and a `robots.txt` that disallows everything (unlisted, not secret: anyone with the link can open it) |

`python3 tools/check-infra.py` reads the generated template and fails if any of these rules stops being true, so a later edit cannot
loosen them without you noticing.

**Known limits.** The free `cloudfront.net` address uses CloudFront's default certificate, and AWS fixes its minimum TLS version
(modern browsers still negotiate TLS 1.2/1.3); a custom domain with your own certificate would let us require TLS 1.2+. There is no AWS
WAF (it costs about $6 a month); the alarms and the budget guard the bill instead. CloudFront also offers flat-rate plans with no
overage charges, which you can choose in the AWS console; I have not tested this stack with one.

## Set it up

You need an AWS account, **Docker**, and the **AWS CLI** with credentials. Prefer a dedicated IAM user or role (not the root account)
that can run CloudFormation/CDK, S3 and CloudFront for this stack.

```bash
# 1. once: the email that gets alerts (this file is git-ignored; it never goes into the repo)
mkdir -p .local && echo '{"notifyEmail": "you@example.com"}' > .local/deploy.json

# 2. once per AWS account and region (skip if you used CDK in us-east-1 before)
tools/cdk.sh bootstrap

# 3. check what would be created, then deploy
tools/deploy.sh diff
tools/deploy.sh                # prints the link
```

AWS emails you once to confirm the alert subscription: click it, or you will not get the alerts.

Optional first check, before deploying: `python3 tools/serve.py 8090 --prod-headers` serves the page with the **same security
headers** CloudFront will send. Open it and make sure the map, the cards and the clips still work.

## Everyday

```bash
tools/deploy.sh            # publish changes (rebuilds the data, uploads, refreshes the CDN cache)
tools/deploy.sh offline    # switch the site off, keep everything
tools/teardown.sh          # delete it all
```

Only `web/` is published, without the theme song, the scene lab (`lab.html`) or any file type that isn't on the allowlist in
`tools/deploy.sh`.

### The theme song (opt-in)

The theme is a copyrighted recording, so a normal deploy leaves it out (the app then plays silently). To publish **your own copy**
for your friends, put it at `web/audio/theme.mp3` and run:

```bash
tools/deploy.sh --with-audio     # asks you to type "yes", because anyone with the link can then play and download the file
```

It never goes to GitHub (the folder is git-ignored), and the security policy already allows it. A later plain `tools/deploy.sh` removes
it from the site again, so you have to repeat `--with-audio` on every deploy that should keep it.

## Seeing who visited

CloudFront access logs go to a separate private bucket and are deleted after 90 days. To read them:

```bash
python3 tools/traffic.py             # downloads the logs, then prints page loads, visitors, browsers, referrers
python3 tools/traffic.py --days 7
```

This shows **visits**: when, from which address (last part hidden unless `--full-ip`), with which browser, and from which CloudFront
city. It cannot show **clicks inside the page** (which event someone opened, which clip they played): that happens in the browser, and
the clips play from YouTube. Seeing that would need a script on the page sending data to a server you run, which is a backend that
anyone could also send fake data to, so it is deliberately not here. IP addresses are personal data: tell your friends you keep logs.
To keep none, put `"logs": false` in `.local/deploy.json` and deploy again.

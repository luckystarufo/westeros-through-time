"""Who loaded the page? Summarises CloudFront's access logs (kept 90 days in a private bucket).

    python3 tools/traffic.py                 # download new logs, then print the summary
    python3 tools/traffic.py --days 7        # only the last 7 days (default 30)
    python3 tools/traffic.py --full-ip       # show whole IP addresses (default: last part hidden)

What the logs can and cannot tell you:
  * They record every file a browser asked for: when, from which address, with which browser, from which page, and which
    CloudFront city served it. One "visit" here = one load of the main page (/ or /index.html).
  * They cannot see what a person did inside the page (which event they opened, which clip they played). Clicks happen in the
    browser and never reach AWS, and YouTube clips are streamed from YouTube.
  * IP addresses are personal data. Tell your friends you keep logs; the bucket deletes them after 90 days.
Needs the AWS CLI with your credentials, and a deployed stack (reads .local/outputs.json).
"""
import argparse
import collections
import datetime
import gzip
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOGS = ROOT / ".local" / "logs"


def browser(ua):
    ua = re.sub(r"%20", " ", ua)
    for key, name in (("Edg/", "Edge"), ("OPR/", "Opera"), ("Firefox/", "Firefox"), ("Chrome/", "Chrome"), ("Safari/", "Safari")):
        if key in ua: break
    else: return "other/bot"
    os_ = next((n for k, n in (("iPhone", "iPhone"), ("iPad", "iPad"), ("Android", "Android"), ("Mac OS X", "Mac"), ("Windows", "Windows"), ("Linux", "Linux")) if k in ua), "?")
    return f"{name} on {os_}"


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--days", type=int, default=30); ap.add_argument("--full-ip", action="store_true")
    a = ap.parse_args()
    out = ROOT / ".local" / "outputs.json"
    if not out.exists(): sys.exit("No .local/outputs.json: deploy first (tools/deploy.sh)")
    bucket = json.loads(out.read_text())["Westeros"].get("LogBucketName")
    if not bucket: sys.exit('This deployment keeps no logs ("logs": false in .local/deploy.json)')
    LOGS.mkdir(parents=True, exist_ok=True)
    subprocess.run(["aws", "s3", "sync", f"s3://{bucket}/cf/", str(LOGS), "--no-progress", "--region", "us-east-1"], check=True)

    since = datetime.date.today() - datetime.timedelta(days=a.days)
    rows = []
    for f in sorted(LOGS.glob("*.gz")):
        fields = []
        for line in gzip.open(f, "rt", errors="replace"):
            if line.startswith("#Fields:"): fields = line.split()[1:]; continue
            if line.startswith("#") or not fields: continue
            r = dict(zip(fields, line.rstrip("\n").split("\t")))
            if datetime.date.fromisoformat(r["date"]) >= since: rows.append(r)
    if not rows: print("No requests in that period yet."); return

    who = lambda r: hashlib.sha256((r["c-ip"] + r.get("cs(User-Agent)", "")).encode()).hexdigest()[:8]
    shown = lambda ip: ip if a.full_ip else re.sub(r"(\.\d+|:[0-9a-f]*)$", ".x" if "." in ip else ":x", ip)
    pages = [r for r in rows if r["cs-uri-stem"] in ("/", "/index.html") and r["sc-status"] in ("200", "304")]
    days = collections.defaultdict(lambda: [0, set()])
    for r in pages: d = days[r["date"]]; d[0] += 1; d[1].add(who(r))
    print(f"Last {a.days} days: {len(pages)} page loads by {len({who(r) for r in pages})} different visitors (address + browser), {len(rows)} requests in all\n")
    print("Per day (page loads / visitors):")
    for d in sorted(days): print(f"  {d}   {days[d][0]:3d} / {len(days[d][1])}")
    print("\nBrowsers:"); [print(f"  {n:3d}  {k}") for k, n in collections.Counter(browser(r.get("cs(User-Agent)", "")) for r in pages).most_common(8)]
    print("\nServed from (nearest CloudFront city, a rough sign of where people are):")
    [print(f"  {n:3d}  {k}") for k, n in collections.Counter(r["x-edge-location"][:3] for r in pages).most_common(8)]
    ref = collections.Counter((r.get("cs(Referer)", "-") or "-") for r in pages)
    print("\nCame from:"); [print(f"  {n:3d}  {k}") for k, n in ref.most_common(6)]
    print("\nRecent visitors:")
    for r in sorted(pages, key=lambda r: (r["date"], r["time"]))[-10:]:
        print(f"  {r['date']} {r['time']}  {shown(r['c-ip']):<18} {browser(r.get('cs(User-Agent)', ''))}")
    errs = collections.Counter(r["cs-uri-stem"] for r in rows if r["sc-status"].startswith(("4", "5")))
    if errs: print("\nRequests that failed (404s and such):"); [print(f"  {n:3d}  {k}") for k, n in errs.most_common(6)]


if __name__ == "__main__":
    main()

"""Tiny dev server for web/ that tells browsers never to cache.

Plain `python -m http.server` lets browsers cache JS modules, so after an edit you can end up
with a mix of old and new files (e.g. a new main.js running against an old events.js).

    python3 tools/serve.py [port]               # default 8090, serves ./web
    python3 tools/serve.py [port] --prod-headers  # also send the exact security headers CloudFront will send (Content-Security-Policy...)
                                                  # so you can check the page works under them before deploying
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent / "web"


import re
PROD_HEADERS = "--prod-headers" in sys.argv
if PROD_HEADERS:                                    # the policy is defined once, in the AWS stack
    _csp = re.search(r"const CSP = \[(.*?)\]\.join", (WEB.parent / "infra/lib/westeros-stack.ts").read_text(), re.S)
    CSP = "; ".join(re.findall(r'"([^"]+)"', _csp.group(1)))

PREVIEWS = WEB.parent / "previews"   # animation previews recorded by the scene lab (git-ignored)


class NoCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        if PROD_HEADERS:
            self.send_header("Content-Security-Policy", CSP.replace("upgrade-insecure-requests", "").strip("; "))
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("X-Frame-Options", "DENY")
            self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
            self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        super().end_headers()

    def do_POST(self):
        """POST /save/<name>.gif  (from the scene lab's recorder) stores the body in previews/<name>."""
        name = self.path.removeprefix("/save/")
        if not self.path.startswith("/save/") or "/" in name or ".." in name or not name.endswith((".gif", ".png")):
            self.send_error(400, "bad name"); return
        n = int(self.headers.get("Content-Length", 0))
        if n > 30_000_000:
            self.send_error(413); return
        PREVIEWS.mkdir(exist_ok=True)
        (PREVIEWS / name).write_bytes(self.rfile.read(n))
        self.send_response(200); self.end_headers(); self.wfile.write(b"ok")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    port = int(args[0]) if args else 8090
    handler = partial(NoCache, directory=str(WEB))
    print(f"Serving {WEB} on http://127.0.0.1:{port}  (no caching)")
    ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()

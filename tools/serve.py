"""Tiny dev server for web/ that tells browsers never to cache.

Plain `python -m http.server` lets browsers cache JS modules, so after an edit you can end up
with a mix of old and new files (e.g. a new main.js running against an old events.js).

    python3 tools/serve.py [port]      # default 8090, serves ./web
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent / "web"


PREVIEWS = WEB.parent / "previews"   # animation previews recorded by the scene lab (git-ignored)


class NoCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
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
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8090
    handler = partial(NoCache, directory=str(WEB))
    print(f"Serving {WEB} on http://127.0.0.1:{port}  (no caching)")
    ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()

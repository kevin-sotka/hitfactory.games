#!/usr/bin/env python3
"""Local web server for playing the game: python3 tools/serve.py [port]

Same as `python3 -m http.server`, but it can take many requests at once (the plain one drops
some, and then the game doesn't load) and browsers always get the newest files.
Serves the folder you run it from.
"""
import io
import os
import re
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class Handler(SimpleHTTPRequestHandler):
    def send_head(self):
        # iPads and iPhones ask for music a piece at a time.
        want = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        path = self.translate_path(self.path)
        if not want or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        a, b = int(want[1]), min(int(want[2] or size - 1), size - 1)
        if a > b:
            self.send_error(416)
            return None
        with open(path, "rb") as f:
            f.seek(a)
            piece = f.read(b - a + 1)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {a}-{b}/{size}")
        self.send_header("Content-Length", str(len(piece)))
        self.send_header("Accept-Ranges", "bytes")
        self.end_headers()
        return io.BytesIO(piece)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class Server(ThreadingHTTPServer):
    request_queue_size = 128


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
print(f"Open http://localhost:{port}")
Server(("", port), Handler).serve_forever()

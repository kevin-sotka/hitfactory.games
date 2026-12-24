#!/usr/bin/env python3
"""Local web server for playing the game: python3 tools/serve.py [port]

Same as `python3 -m http.server`, but it can take many requests at once (the plain one drops
some, and then the game doesn't load) and browsers always get the newest files.
Serves the folder you run it from.
"""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class Server(ThreadingHTTPServer):
    request_queue_size = 128


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
print(f"Open http://localhost:{port}")
Server(("", port), Handler).serve_forever()

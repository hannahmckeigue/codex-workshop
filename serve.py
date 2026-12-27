#!/usr/bin/env python3
"""Serve the game locally, telling the browser never to keep stale copies.

Python's plain `http.server` lets browsers cache the game's .mjs files, so after
an update you can end up playing old code. This server asks the browser to
check for a fresh copy of every file on every load.

Usage: python3 serve.py [port]   (default port 8765)
"""
import functools
import http.server
import os
import sys


class FreshHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript'}

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    root = os.path.dirname(os.path.abspath(__file__))
    handler = functools.partial(FreshHandler, directory=root)
    with http.server.ThreadingHTTPServer(('127.0.0.1', port), handler) as server:
        print(f'Home By Dusk is running at http://127.0.0.1:{port}/  (Ctrl+C to stop)')
        server.serve_forever()


if __name__ == '__main__':
    main()

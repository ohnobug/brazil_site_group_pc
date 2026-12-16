"""Run the preview with an allowlist. Do not expose private files under WORK."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, webbrowser

base = Path(
    os.environ.get("SLOTS_DATA", str(Path(__file__).resolve().parent))
).resolve()


class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(base), **kwargs)

    def end_headers(self):
        self.send_header("X-Robots-Tag", "noindex, nofollow")
        super().end_headers()

    def send_head(self):
        path = Path(self.translate_path(self.path)).resolve()
        if path == base:
            path = base / "index.html"
        if path != base / "index.html" and not any(
            path.is_relative_to(base / name) for name in ["web", "shots"]
        ):
            self.send_error(404)
            return
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)

    def copyfile(self, *args):
        try:
            super().copyfile(*args)
        except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
            pass


def serve():
    with ThreadingHTTPServer(("127.0.0.1", 0), Preview) as srv:
        link = "http://127.0.0.1:" + str(srv.server_port) + "/"
        print(link, flush=True)
        webbrowser.open(link)
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    serve()

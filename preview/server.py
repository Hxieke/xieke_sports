"""Local-only preview. Do not serve signing material or other workspace files."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import argparse

preview = Path(__file__).resolve().parent
web = preview.parent / "web"


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(web), **kwargs)

    def translate_path(self, path):
        if urlsplit(path).path in ("/preview", "/preview/", "/preview/index.html"):
            return str(preview / "index.html")
        return super().translate_path(path)

    def list_directory(self, path):
        self.send_error(404, "Not found")

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        super().end_headers()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--container", action="store_true")
    args = parser.parse_args()
    address = "0.0.0.0" if args.container else "127.0.0.1"
    with ThreadingHTTPServer((address, 18739), PreviewHandler) as server:
        print("YueLian: http://127.0.0.1:18739/preview/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

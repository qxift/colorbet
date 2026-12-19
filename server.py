"""Local, dependency-free web server; eSpeak NG provides text-to-IPA."""
import json
import os
import re
import shutil
import subprocess
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VOICES = {"en-us", "en-gb", "fr-fr", "ru", "de", "es", "it", "pt-br", "ja", "cmn", "nl", "uk", "pl"}
MAX_TEXT = 600


def engine():
    return shutil.which("espeak-ng") or shutil.which("espeak")


def transcribe(text, voice):
    if not isinstance(text, str) or not text.strip() or len(text) > MAX_TEXT:
        raise ValueError(f"Enter between 1 and {MAX_TEXT} characters.")
    if voice not in VOICES:
        raise ValueError("Select a supported language.")
    executable = engine()
    if not executable:
        raise RuntimeError("eSpeak NG is not installed. See README.md, or switch to direct IPA mode.")
    result = subprocess.run(
        [executable, "-q", "-b", "1", "-v", voice, "--ipa=1", "--stdin"],
        input=text + "\n", encoding="utf-8", errors="replace", capture_output=True,
        timeout=12, check=True,
    )
    # eSpeak can mark switches to another voice with parenthesized language tags.
    ipa = re.sub(r"\([a-zA-Z][a-zA-Z0-9-]*\)", "", result.stdout)
    ipa = " ".join(ipa.split())
    if not ipa:
        raise ValueError("No phonetic output was produced.")
    return ipa


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / "static"), **kwargs)

    def send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/health":
            self.send_json({"engine": bool(engine())})
        else:
            super().do_GET()

    def do_POST(self):
        if self.path != "/api/transcribe":
            self.send_json({"error": "Not found."}, 404)
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 10000:
                raise ValueError("Request is too large or empty.")
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict):
                raise ValueError("Expected a JSON object.")
            ipa = transcribe(data.get("text"), data.get("voice"))
            self.send_json({"ipa": ipa})
        except (ValueError, TypeError) as exc:
            self.send_json({"error": str(exc)}, 400)
        except RuntimeError as exc:
            self.send_json({"error": str(exc)}, 503)
        except (subprocess.SubprocessError, OSError):
            self.send_json({"error": "The phonetic engine could not transcribe this phrase."}, 502)


if __name__ == "__main__":
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    print(f"Colorbet Studio: http://{host}:{port}", flush=True)
    ThreadingHTTPServer((host, port), Handler).serve_forever()

#!/usr/bin/env python3
"""
Local static server & optional AI API proxy for Arcana Poké-Tarot Sanctuary.
Serves http://localhost:8788 and forwards POST /api/oracle using GEMINI_API_KEY,
XAI_API_KEY, or OPENAI_API_KEY from environment or a local .env file (never hardcoded).
"""
import http.server
import json
import os
import urllib.error
import urllib.request

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("TAROT_PORT", "8788"))


def load_dotenv():
    env_path = os.path.join(BASE_DIR, ".env")
    if not os.path.exists(env_path):
        return
    with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith("#") or "=" not in s:
                continue
            k, v = s.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def proxy_oracle(payload: dict) -> str:
    sys_prompt = payload.get("systemPrompt", "")
    user_prompt = payload.get("userPrompt", "")
    history = payload.get("history") or []
    model = (payload.get("model") or "").strip()

    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    xai_key = os.environ.get("XAI_API_KEY", "").strip()
    openai_key = os.environ.get("OPENAI_API_KEY", "").strip()

    if gemini_key:
        m = model or "gemini-2.5-flash"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent"
        contents = (
            [{"role": "user", "parts": [{"text": user_prompt}]}]
            if not history
            else [
                {"role": "model" if t.get("role") == "assistant" else "user", "parts": [{"text": t.get("content", "")}]}
                for t in history
            ]
        )
        body = json.dumps({
            "systemInstruction": {"parts": [{"text": sys_prompt}]},
            "contents": contents,
            "generationConfig": {"temperature": 0.78, "maxOutputTokens": 2800},
        }).encode("utf-8")
        req = urllib.request.Request(url, data=body, headers={
            "Content-Type": "application/json",
            "x-goog-api-key": gemini_key,
        }, method="POST")
        with urllib.request.urlopen(req, timeout=45) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        return "".join(p.get("text", "") for p in parts).strip()

    if xai_key or openai_key:
        is_xai = bool(xai_key)
        url = "https://api.x.ai/v1/chat/completions" if is_xai else "https://api.openai.com/v1/chat/completions"
        key = xai_key if is_xai else openai_key
        m = model or ("grok-3-mini" if is_xai else "gpt-4o-mini")
        msgs = [{"role": "system", "content": sys_prompt}]
        if not history:
            msgs.append({"role": "user", "content": user_prompt})
        else:
            msgs.extend({"role": t.get("role", "user"), "content": t.get("content", "")} for t in history)
        body = json.dumps({"model": m, "messages": msgs, "temperature": 0.78, "max_tokens": 2600}).encode("utf-8")
        req = urllib.request.Request(url, data=body, headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {key}",
        }, method="POST")
        with urllib.request.urlopen(req, timeout=45) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        return data["choices"][0]["message"]["content"].strip()

    raise RuntimeError("No GEMINI_API_KEY, XAI_API_KEY, or OPENAI_API_KEY found in .env or environment. Either add one to .env or paste your key directly in the top-right AI API modal.")


class TarotHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def do_POST(self):
        if self.path != "/api/oracle":
            self.send_error(404, "Not Found")
            return
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        try:
            payload = json.loads(raw.decode("utf-8"))
            text = proxy_oracle(payload)
            out = json.dumps({"text": text}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(out)
        except Exception as e:
            err = json.dumps({"error": str(e)}, ensure_ascii=False).encode("utf-8")
            self.send_response(400)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(err)


if __name__ == "__main__":
    load_dotenv()
    print(f"Arcana Poké-Tarot Sanctuary running at http://localhost:{PORT}")
    with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), TarotHandler) as httpd:
        httpd.serve_forever()

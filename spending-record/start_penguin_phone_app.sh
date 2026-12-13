#!/usr/bin/env zsh
set -euo pipefail

PORT="${PENGUIN_PORT:-8795}"
SERVER_PY="/Users/aaron/Documents/antigravity/programmer/sync-and-ops/credit-card-tracker/mobile_server.py"
STATUS_FILE="/Users/aaron/.gemini/antigravity/penguin_phone_tunnel.json"
KEY_FILE="/Users/aaron/.gemini/antigravity/muse_tunnel_ed25519"

# Ensure gmail CLI path is included
export PATH="/Users/aaron/.gemini/antigravity/bin:/Users/aaron/.local/bin:$PATH"
export PENGUIN_PORT="$PORT"

lsof -ti tcp:"$PORT" 2>/dev/null | xargs kill 2>/dev/null || true

python3 "$SERVER_PY" &
SRV_PID=$!
trap 'kill $SRV_PID 2>/dev/null || true' EXIT INT TERM

if [[ ! -f "$KEY_FILE" ]]; then
  ssh-keygen -t ed25519 -N "" -f "$KEY_FILE" -q
fi

while true; do
  if /Users/aaron/.local/bin/cloudflared tunnel --no-autoupdate --url "http://127.0.0.1:${PORT}" 2>&1 | python3 -u -c '
import sys, re, json, os, pathlib, datetime
sf = pathlib.Path("/Users/aaron/.gemini/antigravity/penguin_phone_tunnel.json")
pat = re.compile(r"https://[a-zA-Z0-9-]+\.trycloudflare\.com")
for line in sys.stdin:
    sys.stdout.write(line)
    sys.stdout.flush()
    if "status 429" in line or "Tunnelstore request failed" in line:
        sys.exit(42)
    m = pat.search(line)
    if m:
        url = m.group(0)
        sf.write_text(json.dumps({"url": url, "updated_at": datetime.datetime.now().isoformat()}, indent=2))
        os.chmod(sf, 0o600)
        print(f"=== PENGUIN PHONE URL READY: {url} ===", flush=True)
'; then
    break
  fi

  ssh -i "$KEY_FILE" \
    -o StrictHostKeyChecking=accept-new \
    -o ServerAliveInterval=30 \
    -o ServerAliveCountMax=3 \
    -o ExitOnForwardFailure=yes \
    -T -R "80:127.0.0.1:${PORT}" nokey@localhost.run 2>&1 | python3 -u -c '
import sys, re, json, os, pathlib, datetime
sf = pathlib.Path("/Users/aaron/.gemini/antigravity/penguin_phone_tunnel.json")
pat = re.compile(r"https://[a-zA-Z0-9-]+\.lhr\.life")
for line in sys.stdin:
    sys.stdout.write(line)
    sys.stdout.flush()
    m = pat.search(line)
    if m:
        url = m.group(0)
        sf.write_text(json.dumps({"url": url, "updated_at": datetime.datetime.now().isoformat()}, indent=2))
        os.chmod(sf, 0o600)
        print(f"=== PENGUIN PHONE URL READY: {url} ===", flush=True)
' || true
done

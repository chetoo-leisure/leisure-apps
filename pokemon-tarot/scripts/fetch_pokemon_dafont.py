#!/usr/bin/env python3
"""Download authentic Pokemon display & Game Boy RPG fonts from DaFont direct zip endpoints."""
import io
import os
import sys
import urllib.request
import zipfile

FONT_DIR = "/Users/aaron/Documents/antigravity/leisure/games-and-apps/pokemon-tarot/assets/fonts"
os.makedirs(FONT_DIR, exist_ok=True)

DAFONT_ZIPS = [
    ("pokemon_logo", "https://dl.dafont.com/dl/?f=pokemon"),
    ("pkmn_rbygsc", "https://dl.dafont.com/dl/?f=pkmn_rbygsc"),
]


def main() -> int:
    ok_count = 0
    for tag, url in DAFONT_ZIPS:
        req = urllib.request.Request(url, headers={
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
            "Referer": "https://www.dafont.com/",
        })
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                ctype = resp.headers.get("Content-Type", "")
                data = resp.read()
            if not data.startswith(b"PK"):
                print(f"  [SKIP] {tag}: non-zip response ({ctype}, {len(data)} bytes)")
                continue
            with zipfile.ZipFile(io.BytesIO(data)) as zf:
                for member in zf.namelist():
                    if member.lower().endswith((".ttf", ".otf")):
                        base = os.path.basename(member).replace(" ", "_")
                        out_path = os.path.join(FONT_DIR, base)
                        with open(out_path, "wb") as f:
                            f.write(zf.read(member))
                        print(f"  [OK] Extracted {base} ({os.path.getsize(out_path)} bytes)")
                        ok_count += 1
        except Exception as e:
            print(f"  [ERR] {tag}: {e}")
    return 0 if ok_count > 0 else 1


if __name__ == "__main__":
    sys.exit(main())

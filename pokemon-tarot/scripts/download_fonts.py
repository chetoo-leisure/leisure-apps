#!/usr/bin/env python3
"""Download open-licensed Google Fonts (.ttf) for authentic Pokemon Logo, TCG Card, and Pokedex RPG typography."""
import os
import sys
import urllib.request

FONT_DIR = "/Users/aaron/Documents/antigravity/leisure/games-and-apps/pokemon-tarot/assets/fonts"
os.makedirs(FONT_DIR, exist_ok=True)

FONTS = {
    # Chunky rounded heroic display font (Pokemon Title / Banner vibe)
    "LilitaOne-Regular.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/lilitaone/LilitaOne-Regular.ttf",
    # Rounded Game Freak / Pokemon Switch & TCG Pocket style bold sans (variable weight TTF)
    "Fredoka.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/fredoka/Fredoka%5Bwdth%2Cwght%5D.ttf",
    # Crisp geometric-humanist TCG body & move description font
    "Rubik.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/rubik/Rubik%5Bwght%5D.ttf",
    # Authentic GBA / DS Pokedex pixel RPG badge font
    "Silkscreen-Bold.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/silkscreen/Silkscreen-Bold.ttf",
    "PressStart2P-Regular.ttf": "https://raw.githubusercontent.com/google/fonts/main/ofl/pressstart2p/PressStart2P-Regular.ttf",
}


def main() -> int:
    fails = 0
    for fname, url in FONTS.items():
        dest = os.path.join(FONT_DIR, fname)
        if os.path.exists(dest) and os.path.getsize(dest) > 10000:
            print(f"  [OK cached] {fname} ({os.path.getsize(dest)} bytes)")
            continue
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 PokemonTarotFonts/1.0"})
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                data = resp.read()
            with open(dest, "wb") as f:
                f.write(data)
            print(f"  [OK] {fname} ({len(data)} bytes)")
        except Exception as e:
            print(f"  [FAIL] {fname}: {e}")
            fails += 1
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())

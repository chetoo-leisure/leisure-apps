#!/usr/bin/env python3
"""Download official high-resolution transparent Pokemon artwork PNGs for all 78 Tarot cards + companion figures."""
import concurrent.futures
import os
import sys
import urllib.request
from PIL import Image

OUT_DIR = "/Users/aaron/Documents/antigravity/leisure/games-and-apps/pokemon-tarot/assets/raw-pokemon"
os.makedirs(OUT_DIR, exist_ok=True)

# 78 Primary Arcana Pokemon + 4 Multi-Figure RWS Companion Pokemon = 82 unique IDs
POKEMON_IDS = [
    # Major Arcana (0 - XXI) + companions (381 Latios, 896 Glastrier, 897 Spectrier, 341 Corphish)
    25, 65, 282, 716, 244, 199, 380, 381, 898, 896, 897, 59, 448, 493, 638,
    687, 717, 245, 94, 145, 385, 197, 341, 250, 249, 151,
    # Suit of Wands (Fire)
    4, 156, 146, 38, 392, 6, 257, 663, 157, 323, 58, 78, 655, 637,
    # Suit of Cups (Water)
    490, 370, 272, 54, 816, 175, 518, 359, 131, 700, 7, 148, 730, 230,
    # Suit of Swords (Air)
    679, 123, 778, 488, 461, 149, 571, 292, 491, 625, 821, 823, 196, 376,
    # Suit of Pentacles (Earth)
    1, 133, 235, 52, 471, 242, 470, 959, 407, 3, 387, 389, 154, 248,
]

assert len(POKEMON_IDS) == len(set(POKEMON_IDS)), "Duplicate Pokemon IDs detected!"

BASE_URL = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/{id}.png"


def fetch_one(pid: int) -> tuple[int, bool, str]:
    dest = os.path.join(OUT_DIR, f"{pid:04d}.png")
    if os.path.exists(dest) and os.path.getsize(dest) > 2048:
        try:
            with Image.open(dest) as im:
                im.verify()
            return (pid, True, "cached")
        except Exception:
            pass
    url = BASE_URL.format(id=pid)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 PokemonTarot/1.0"})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = resp.read()
            with open(dest, "wb") as f:
                f.write(data)
            with Image.open(dest) as im:
                im.verify()
            return (pid, True, f"{len(data)} bytes")
        except Exception as e:
            err = str(e)
    return (pid, False, err)


def main() -> int:
    print(f"Downloading {len(POKEMON_IDS)} official high-res Pokemon PNGs into {OUT_DIR} ...")
    failures = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        for pid, ok, msg in pool.map(fetch_one, POKEMON_IDS):
            if not ok:
                print(f"  [FAIL] #{pid}: {msg}")
                failures.append(pid)
    print(f"Completed: {len(POKEMON_IDS) - len(failures)}/{len(POKEMON_IDS)} PNGs verified.")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())

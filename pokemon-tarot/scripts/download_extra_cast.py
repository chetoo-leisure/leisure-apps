#!/usr/bin/env python3
"""Download additional Pokemon PNGs for multi-character RWS ensembles and exact pose matches."""
import concurrent.futures
import os
import sys
import urllib.request
from PIL import Image

OUT_DIR = "/Users/aaron/Documents/antigravity/leisure/games-and-apps/pokemon-tarot/assets/raw-pokemon"
os.makedirs(OUT_DIR, exist_ok=True)

EXTRA_IDS = [
    # Major Arcana multi-character companions & exact RWS pose specialists
    744,  # Rockruff (loyal white-collared puppy leaping beside Pikachu in 0 The Fool!)
    447,  # Riolu (kneeling/attentive acolyte in V The Hierophant & XX Judgement)
    280,  # Ralts (attentive psychic acolyte in V The Hierophant)
    468,  # Togekiss (winged celestial herald blessing VI The Lovers from the clouds!)
    719,  # Diancie (gentle maiden calming mighty Arcanine face-to-face in VIII Strength!)
    308,  # Medicham (one-leg-bent yoga lotus posture — inverted 180° for XII The Hanged Man!)
    302,  # Sableye (spellbound gem-imp at left of Gengar's pedestal in XV The Devil)
    859,  # Impidimp (spellbound imp at right of Gengar's pedestal in XV The Devil)
    185,  # Sudowoodo (startled figure tumbling left from lightning-struck XVI The Tower)
    198,  # Murkrow (startled figure flying/tumbling right from XVI The Tower)
    262,  # Mightyena (wild wolf howling on right bank of XVIII The Moon opposite tame Growlithe/Rockruff!)
    77,   # Ponyta (joyful white-gold pony prancing beneath Ho-Oh & Pichu in XIX The Sun!)
    172,  # Pichu (joyful child-spirit celebrating in XIX The Sun & VI of Pentacles)
    147,  # Dratini (rising from ocean waves in XX Judgement)
    116,  # Horsea (rising from ocean waves in XX Judgement)

    # Minor Arcana multi-character ensembles & exact RWS pose matches
    37,   # Vulpix (celebrating beside Ninetales under floral arch in Four of Wands)
    106,  # Hitmonlee (dynamic kicking sparrer in Five of Wands)
    107,  # Hitmonchan (dynamic punching sparrer in Five of Wands)
    5,    # Charmeleon (cheering retinue in Six of Wands alongside Charizard & Charmander)
    57,   # Primeape (challenger pressing from below against Blaziken on high ridge in Seven of Wands)
    624,  # Pawniard (challenger pressing from below in Seven of Wands / Five of Swords)
    68,   # Machamp (4 arms carrying the heavy bundle of 10 staffs uphill in Ten of Wands!)

    311,  # Plusle (facing Minun in mutual devotion under Luvdisc Caduceus in Two of Cups)
    312,  # Minun (facing Plusle in Two of Cups)
    182,  # Bellossom (joyful festival dancer #2 in Three of Cups alongside Ludicolo & Politoed)
    186,  # Politoed (joyful festival dancer #3 in Three of Cups)
    26,   # Raichu (kind elder offering flower-filled chalice down to little Togepi in Six of Cups!)
    134,  # Vaporeon (family companion with Sylveon & Eevee under rainbow in Ten of Cups)
    647,  # Keldeo (gallant water-colt knight lifting one hoof gracefully in Knight of Cups!)

    143,  # Snorlax (reclining peacefully asleep in sanctuary truce beneath 3 wall swords in Four of Swords!)
    215,  # Sneasel (retreating rival behind Weavile in Five of Swords)
    104,  # Cubone (passenger ferried across troubled waters to calm shores by Dragonite in Six of Swords)
    658,  # Greninja (crouching stealthily sideways in Seven of Swords)

    424,  # Ambipom (twin-tailed juggler balancing 2 golden pentacles inside infinity loop in Two of Pentacles!)
    532,  # Timburr (guild builder working alongside artisan Smeargle & Kadabra in Three of Pentacles)
    64,   # Kadabra (master architect holding silver plumb-spoon in Three of Pentacles)
    613,  # Cubchoo (shivering little companion walking beside Glaceon outside stained-glass window in Five of Pentacles!)
    440,  # Happiny (grateful receiver alongside Pichu beneath Blissey's balanced scales in Six of Pentacles)
    2,    # Ivysaur (middle generation in Bulbasaur-Ivysaur-Venusaur 3-generation estate in Ten of Pentacles!)
]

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
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 PokemonTarot/2.0"})
    for _ in range(3):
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
    print(f"Fetching {len(EXTRA_IDS)} multi-cast & pose-matched Pokemon PNGs ...")
    fails = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        for pid, ok, msg in pool.map(fetch_one, EXTRA_IDS):
            if not ok:
                print(f"  [FAIL] #{pid}: {msg}")
                fails.append(pid)
    print(f"Completed: {len(EXTRA_IDS) - len(fails)}/{len(EXTRA_IDS)} extra PNGs verified.")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())

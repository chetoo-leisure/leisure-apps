#!/usr/bin/env python3
"""
Build all 78 illustrated Art Nouveau / Rider-Waite-Smith Pokemon Tarot cards (680x1020 PNGs,
2x supersampled 1360x2040 anti-aliased vector engraving, multi-Pokemon RWS ensembles, and exact pose choreography).
"""
import concurrent.futures
import json
import math
import os
import random
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

from deck_manifest import get_full_deck

BASE_DIR = "/Users/aaron/Documents/antigravity/leisure/games-and-apps/pokemon-tarot"
RAW_DIR = os.path.join(BASE_DIR, "assets", "raw-pokemon")
CARDS_DIR = os.path.join(BASE_DIR, "assets", "cards")
QA_DIR = os.path.join(BASE_DIR, "assets", "qa")
CARD_BACK_SRC = "/Users/aaron/.gemini/antigravity/brain/2d703aac-6107-4824-ab9a-40788bf1d043/card_back_final_1797070996693.jpg"
CARD_BACK_OUT = os.path.join(BASE_DIR, "assets", "card-back.png")
JS_DATA_OUT = os.path.join(BASE_DIR, "tarot_deck_data.js")

os.makedirs(CARDS_DIR, exist_ok=True)
os.makedirs(QA_DIR, exist_ok=True)

OUT_W, OUT_H = 680, 1020
SS = 2
W, H = OUT_W * SS, OUT_H * SS

INK = (34, 24, 18, 255)
INK_SOFT = (62, 46, 34, 215)
GOLD_DARK = (132, 96, 36, 255)
GOLD_MID = (190, 150, 68, 255)
GOLD_LIGHT = (230, 200, 128, 255)
PARCHMENT = (244, 233, 209, 255)
PARCHMENT_DARK = (225, 208, 174, 255)


def hex_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def mix(c1: tuple[int, int, int], c2: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return (
        int(c1[0] * (1 - t) + c2[0] * t),
        int(c1[1] * (1 - t) + c2[1] * t),
        int(c1[2] * (1 - t) + c2[2] * t),
    )


def load_font(paths: list[str], size: int, index: int = 0) -> ImageFont.FreeTypeFont:
    for p in paths:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size=size, index=index)
            except Exception:
                try:
                    return ImageFont.truetype(p, size=size)
                except Exception:
                    pass
    return ImageFont.load_default()


FONT_DIR = os.path.join(BASE_DIR, "assets", "fonts")


def load_var_bold(fname: str, size: int, axes: list[int]) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(os.path.join(FONT_DIR, fname), size=size)
    try:
        f.set_variation_by_axes(axes)
    except Exception:
        pass
    return f


FONT_POKE_LG = ImageFont.truetype(os.path.join(FONT_DIR, "Pokemon_Solid.ttf"), size=31 * SS)
FONT_POKE_MD = ImageFont.truetype(os.path.join(FONT_DIR, "Pokemon_Solid.ttf"), size=27 * SS)
FONT_POKE_SM = ImageFont.truetype(os.path.join(FONT_DIR, "Pokemon_Solid.ttf"), size=23 * SS)

FONT_GB_TOP = ImageFont.truetype(os.path.join(FONT_DIR, "Silkscreen-Bold.ttf"), size=16 * SS)
FONT_GB_DEX = ImageFont.truetype(os.path.join(FONT_DIR, "Silkscreen-Bold.ttf"), size=14 * SS)

FONT_SUB_BOLD = load_var_bold("Fredoka.ttf", 16 * SS, [700, 100])
FONT_SUB_SM = load_var_bold("Fredoka.ttf", 14 * SS, [700, 96])
FONT_PILLAR = load_var_bold("Fredoka.ttf", 28 * SS, [700, 100])

FONT_GLYPH = load_font([
    "/System/Library/Fonts/Apple Symbols.ttf",
    "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
    "/System/Library/Fonts/Supplemental/Times New Roman.ttf",
], 22 * SS)


def make_paper_grain() -> Image.Image:
    rng = random.Random(1909)
    small = Image.new("L", (170, 255))
    small.putdata([rng.randint(112, 144) for _ in range(170 * 255)])
    med = small.resize((OUT_W, OUT_H), Image.Resampling.BICUBIC)
    fine = Image.new("L", (OUT_W // 2, OUT_H // 2))
    fine.putdata([rng.randint(118, 138) for _ in range((OUT_W // 2) * (OUT_H // 2))])
    fine = fine.resize((OUT_W, OUT_H), Image.Resampling.BILINEAR)
    return ImageChops.blend(med, fine, 0.5)


PAPER_GRAIN = make_paper_grain()


def apply_paper_texture(img_out: Image.Image) -> Image.Image:
    rgb = img_out.convert("RGB")
    grain_rgb = ImageOps.colorize(PAPER_GRAIN, (214, 197, 166), (255, 249, 236))
    blended = ImageChops.multiply(rgb, grain_rgb)
    return Image.blend(rgb, blended, 0.34)


def stylize_pokemon_tarot(
    pid: int,
    target_box: tuple[int, int],
    accent_rgb: tuple[int, int, int],
    mirror: bool = False,
    rotate_deg: float = 0.0,
) -> Image.Image:
    """
    Pose-orient (mirror/rotate) and transform an official Pokemon PNG into
    Pamela Colman Smith woodblock ink & vintage gouache Tarot style.
    """
    src_path = os.path.join(RAW_DIR, f"{pid:04d}.png")
    raw = Image.open(src_path).convert("RGBA")
    if mirror:
        raw = ImageOps.mirror(raw)
    if abs(rotate_deg) > 0.1:
        raw = raw.rotate(rotate_deg, resample=Image.Resampling.BICUBIC, expand=True)
    bbox = raw.getbbox()
    if bbox:
        raw = raw.crop(bbox)

    max_w, max_h = target_box
    scale = min(max_w / raw.width, max_h / raw.height)
    nw, nh = max(1, int(raw.width * scale)), max(1, int(raw.height * scale))
    im = raw.resize((nw, nh), Image.Resampling.LANCZOS)

    pad = 26
    cw, ch = nw + pad * 2, nh + pad * 2
    padded = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    padded.paste(im, (pad, pad), im)
    r, g, b, a = padded.split()
    rgb = Image.merge("RGB", (r, g, b))

    smooth = rgb.filter(ImageFilter.MedianFilter(size=3))
    poster = ImageOps.posterize(smooth, bits=4)
    gouache = Image.blend(smooth, poster, 0.36)
    gouache = ImageEnhance.Color(gouache).enhance(0.82)
    gouache = ImageEnhance.Contrast(gouache).enhance(1.08)

    warm_wash = Image.new("RGB", (cw, ch), mix((245, 232, 204), accent_rgb, 0.10))
    gouache = Image.blend(gouache, ImageChops.multiply(gouache, warm_wash), 0.52)

    gray = gouache.convert("L")
    hatch = Image.new("L", (cw, ch), 255)
    hdraw = ImageDraw.Draw(hatch)
    for offset in range(-ch, cw + ch, 11):
        hdraw.line([(offset, 0), (offset - ch, ch)], fill=170, width=2)
    shadow_mask = gray.point(lambda v: max(0, min(165, (112 - v) * 3)) if v < 112 else 0)
    ink_rgb_plane = Image.new("RGB", (cw, ch), (35, 25, 18))
    gouache = Image.composite(Image.blend(gouache, ink_rgb_plane, 0.36), gouache, shadow_mask)

    b1 = gray.filter(ImageFilter.GaussianBlur(radius=1.2))
    b2 = gray.filter(ImageFilter.GaussianBlur(radius=4.2))
    diff = ImageChops.subtract(b2, b1)
    inner_alpha = a.filter(ImageFilter.MinFilter(size=5))
    line_mask = diff.point(lambda v: min(220, max(0, (v - 7) * 14)))
    line_mask = ImageChops.multiply(line_mask, inner_alpha)
    gouache = Image.composite(ink_rgb_plane, gouache, line_mask)

    dilated_halo = a.filter(ImageFilter.MaxFilter(size=15)).filter(ImageFilter.GaussianBlur(radius=5.0))
    halo_alpha = dilated_halo.point(lambda v: int(v * 0.42))
    out = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    halo_layer = Image.new("RGBA", (cw, ch), (249, 238, 212, 255))
    halo_layer.putalpha(halo_alpha)
    out = Image.alpha_composite(out, halo_layer)

    dilated_ink = a.filter(ImageFilter.MaxFilter(size=9))
    ink_outline = Image.new("RGBA", (cw, ch), (34, 24, 17, 248))
    ink_outline.putalpha(dilated_ink)
    out = Image.alpha_composite(out, ink_outline)

    painted_layer = gouache.convert("RGBA")
    painted_layer.putalpha(a)
    out = Image.alpha_composite(out, painted_layer)
    return out


# --- Engraved Suit & Sacred Geometry Drawers (2x Supersampled Coordinates) ---
def draw_wand_emblem(draw: ImageDraw.ImageDraw, cx: float, cy: float, size: float, angle_deg: float = 0.0):
    rad = math.radians(angle_deg)
    dx, dy = math.sin(rad) * size * 0.5, -math.cos(rad) * size * 0.5
    px, py = math.cos(rad), math.sin(rad)
    x1, y1 = cx - dx, cy - dy
    x2, y2 = cx + dx, cy + dy
    w = max(6, int(size * 0.095))
    draw.line([(x1, y1), (x2, y2)], fill=INK, width=w + 7)
    draw.line([(x1, y1), (x2, y2)], fill=(158, 104, 48, 255), width=w)
    for t, side in [(0.24, 1), (0.54, -1), (0.78, 1)]:
        lx = x1 + (x2 - x1) * t
        ly = y1 + (y2 - y1) * t
        leaf = [
            (lx, ly),
            (lx + px * side * size * 0.15 + dx * 0.08, ly + py * side * size * 0.15 + dy * 0.08),
            (lx + px * side * size * 0.24 + dx * 0.23, ly + py * side * size * 0.24 + dy * 0.23),
            (lx + px * side * size * 0.06 + dx * 0.16, ly + py * side * size * 0.06 + dy * 0.16),
        ]
        draw.polygon(leaf, fill=(84, 134, 72, 248), outline=INK)
    r_tip = max(6, size * 0.082)
    draw.ellipse([x2 - r_tip, y2 - r_tip, x2 + r_tip, y2 + r_tip],
                 fill=(242, 180, 74, 250), outline=INK, width=3)


def draw_cup_emblem(draw: ImageDraw.ImageDraw, cx: float, cy: float, size: float, spilled: bool = False, with_flower: bool = False):
    s = size * 0.5
    if spilled:
        bowl = [(cx - s * 0.5, cy - s * 0.35), (cx + s * 0.25, cy - s * 0.45),
                (cx + s * 0.25, cy + s * 0.45), (cx - s * 0.5, cy + s * 0.35)]
        draw.polygon(bowl, fill=(218, 178, 86, 248), outline=INK)
        draw.line([(cx - s * 0.5, cy), (cx - s * 0.95, cy)], fill=INK, width=7)
        draw.line([(cx - s * 0.95, cy - s * 0.32), (cx - s * 0.95, cy + s * 0.32)], fill=(218, 178, 86, 250), width=7)
        draw.pieslice([cx + s * 0.22, cy - s * 0.1, cx + s * 0.85, cy + s * 0.52], 0, 175,
                      fill=(108, 168, 198, 210), outline=INK, width=2)
        return
    bowl = [
        (cx - s * 0.56, cy - s * 0.72),
        (cx + s * 0.56, cy - s * 0.72),
        (cx + s * 0.42, cy - s * 0.02),
        (cx - s * 0.42, cy - s * 0.02),
    ]
    draw.polygon(bowl, fill=(224, 184, 92, 250), outline=INK)
    draw.ellipse([cx - s * 0.56, cy - s * 0.82, cx + s * 0.56, cy - s * 0.62],
                 fill=(120, 174, 200, 248), outline=INK, width=3)
    if with_flower:
        draw_star8(draw, cx, cy - s * 0.96, s * 0.38, s * 0.16, (252, 246, 232, 252))
        draw.ellipse([cx - s * 0.11, cy - s * 1.07, cx + s * 0.11, cy - s * 0.85], fill=(238, 182, 68, 255))
    draw.rectangle([cx - s * 0.10, cy - s * 0.02, cx + s * 0.10, cy + s * 0.56],
                   fill=(196, 152, 66, 252), outline=INK, width=3)
    draw.ellipse([cx - s * 0.19, cy + s * 0.15, cx + s * 0.19, cy + s * 0.35],
                 fill=(234, 198, 110, 255), outline=INK, width=3)
    foot = [(cx - s * 0.48, cy + s * 0.74), (cx + s * 0.48, cy + s * 0.74),
            (cx + s * 0.22, cy + s * 0.54), (cx - s * 0.22, cy + s * 0.54)]
    draw.polygon(foot, fill=(218, 178, 86, 252), outline=INK)


def draw_sword_emblem(draw: ImageDraw.ImageDraw, cx: float, cy: float, size: float, angle_deg: float = 0.0):
    rad = math.radians(angle_deg)
    ux, uy = math.sin(rad), -math.cos(rad)
    px, py = math.cos(rad), math.sin(rad)
    half = size * 0.5
    gx, gy = cx - ux * half * 0.46, cy - uy * half * 0.46
    tx, ty = cx + ux * half * 0.92, cy + uy * half * 0.92
    hx, hy = cx - ux * half * 0.90, cy - uy * half * 0.90
    bw = max(5.0, size * 0.058)
    blade = [
        (gx - px * bw, gy - py * bw),
        (gx + px * bw, gy + py * bw),
        (tx + px * (bw * 0.35) - ux * bw * 1.4, ty + py * (bw * 0.35) - uy * bw * 1.4),
        (tx, ty),
        (tx - px * (bw * 0.35) - ux * bw * 1.4, ty - py * (bw * 0.35) - uy * bw * 1.4),
    ]
    draw.polygon(blade, fill=(218, 226, 234, 252), outline=INK)
    draw.line([(gx, gy), (tx - ux * bw * 1.5, ty - uy * bw * 1.5)], fill=(116, 130, 146, 225), width=2)
    draw.line([(hx, hy), (gx, gy)], fill=INK, width=int(bw * 1.9) + 4)
    draw.line([(hx, hy), (gx, gy)], fill=(130, 80, 44, 255), width=max(4, int(bw * 1.25)))
    gw = size * 0.24
    draw.line([(gx - px * gw, gy - py * gw), (gx + px * gw, gy + py * gw)], fill=INK, width=11)
    draw.line([(gx - px * gw, gy - py * gw), (gx + px * gw, gy + py * gw)], fill=(220, 180, 84, 255), width=6)
    pr = max(5, size * 0.058)
    draw.ellipse([hx - pr, hy - pr, hx + pr, hy + pr], fill=(220, 180, 84, 255), outline=INK, width=3)


def draw_pentacle_emblem(draw: ImageDraw.ImageDraw, cx: float, cy: float, size: float):
    r = size * 0.46
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(228, 188, 88, 252), outline=INK, width=4)
    r_in = r * 0.80
    draw.ellipse([cx - r_in, cy - r_in, cx + r_in, cy + r_in], outline=(128, 90, 28, 238), width=3)
    pts = []
    for k in range(5):
        ang = math.radians(-90 + k * 72)
        pts.append((cx + math.cos(ang) * r_in * 0.92, cy + math.sin(ang) * r_in * 0.92))
    star_order = [0, 2, 4, 1, 3, 0]
    for i in range(5):
        draw.line([pts[star_order[i]], pts[star_order[i + 1]]], fill=INK, width=4)


def draw_star8(draw: ImageDraw.ImageDraw, cx: float, cy: float, r_outer: float, r_inner: float, fill_col):
    pts = []
    for i in range(16):
        ang = math.radians(i * 22.5 - 90)
        r = r_outer if i % 2 == 0 else r_inner
        pts.append((cx + math.cos(ang) * r, cy + math.sin(ang) * r))
    draw.polygon(pts, fill=fill_col, outline=INK)


def draw_lemniscate(draw: ImageDraw.ImageDraw, cx: float, cy: float, a: float):
    pts = []
    for deg in range(0, 361, 4):
        t = math.radians(deg)
        denom = 1 + math.sin(t) ** 2
        x = cx + (a * math.cos(t)) / denom
        y = cy + (a * math.sin(t) * math.cos(t)) / denom * 0.85
        pts.append((x, y))
    draw.line(pts, fill=INK, width=13)
    draw.line(pts, fill=(246, 208, 106, 255), width=7)


def draw_scales(draw: ImageDraw.ImageDraw, mcx: float, top_y: float, span: float):
    draw.line([(mcx - span, top_y), (mcx + span, top_y)], fill=INK, width=12)
    draw.line([(mcx - span, top_y), (mcx + span, top_y)], fill=(224, 182, 82, 255), width=7)
    draw.line([(mcx, top_y - 36), (mcx, top_y + 24)], fill=(224, 182, 82, 255), width=7)
    for sx in (mcx - span, mcx + span):
        draw.line([(sx, top_y), (sx - 38, top_y + 78)], fill=INK, width=4)
        draw.line([(sx, top_y), (sx + 38, top_y + 78)], fill=INK, width=4)
        draw.pieslice([sx - 46, top_y + 58, sx + 46, top_y + 102], 0, 180,
                      fill=(224, 182, 82, 252), outline=INK)


def draw_scenic_backdrop(card: dict) -> Image.Image:
    img = Image.new("RGBA", (W, H), PARCHMENT)
    draw = ImageDraw.Draw(img, "RGBA")

    c0 = hex_rgb(card["palette"][0])
    c1 = hex_rgb(card["palette"][1])
    c2 = hex_rgb(card["palette"][2])

    ix1, iy1, ix2, iy2 = 58 * SS, 96 * SS, W - 58 * SS, H - 150 * SS
    iw, ih = ix2 - ix1, iy2 - iy1

    # Five of Pentacles gets a deep snowy winter sanctuary night!
    is_snow_night = (card["id"] == "minor-68-five-of-pentacles")
    sky_top = (36, 48, 72) if is_snow_night else mix(c0, (244, 233, 209), 0.36)
    sky_mid = (58, 74, 98) if is_snow_night else mix(c1, (242, 229, 200), 0.44)
    ground_col = (224, 230, 236) if is_snow_night else mix(c2, (218, 198, 162), 0.38)

    for y in range(iy1, iy2, 2):
        t = (y - iy1) / max(1, ih)
        col = mix(sky_top, sky_mid, t / 0.72) if t < 0.72 else mix(sky_mid, ground_col, (t - 0.72) / 0.28)
        draw.rectangle([ix1, y, ix2, y + 1], fill=(*col, 255))

    rng = random.Random(card["index"] * 97 + 13)
    for y in range(iy1 + 28, int(iy1 + ih * 0.68), 18):
        for _ in range(rng.randint(2, 4)):
            sx = rng.randint(ix1 + 24, ix2 - 180)
            ex = min(ix2 - 24, sx + rng.randint(70, 230))
            draw.line([(sx, y), (ex, y)], fill=(235, 240, 250, 42) if is_snow_night else (38, 28, 20, 38), width=2)

    hy = int(iy1 + ih * 0.73)
    xs1 = list(range(ix1, ix2, 32)) + [ix2]
    hill1 = [(ix1, iy2)]
    for x in xs1:
        off = math.sin((x / SS + card["index"] * 31) * 0.015) * 48 + math.cos((x / SS) * 0.03) * 20
        hill1.append((x, hy + off))
    hill1.append((ix2, iy2))
    h1_fill = (206, 216, 226) if is_snow_night else mix(c2, (195, 176, 140), 0.42)
    draw.polygon(hill1, fill=(*h1_fill, 238), outline=(34, 24, 18, 165))

    xs2 = list(range(ix1, ix2, 36)) + [ix2]
    hill2 = [(ix1, iy2)]
    for x in xs2:
        off = math.cos((x / SS + card["index"] * 17) * 0.018) * 32
        hill2.append((x, hy + 108 + off))
    hill2.append((ix2, iy2))
    h2_fill = (232, 238, 244) if is_snow_night else mix(c2, (162, 142, 108), 0.35)
    draw.polygon(hill2, fill=(*h2_fill, 248), outline=(34, 24, 18, 210))

    mcx, mcy = W // 2, int(iy1 + ih * 0.43)
    mr = 186 * SS
    if not is_snow_night:
        for deg in range(0, 360, 10):
            ang = math.radians(deg)
            r_end = mr + (52 if deg % 30 == 0 else (28 if deg % 15 == 0 else 14))
            draw.line([
                (mcx + math.cos(ang) * (mr * 0.55), mcy + math.sin(ang) * (mr * 0.55)),
                (mcx + math.cos(ang) * r_end, mcy + math.sin(ang) * r_end)
            ], fill=(240, 214, 148, 100), width=4 if deg % 30 == 0 else 2)

        draw.ellipse([mcx - mr, mcy - mr, mcx + mr, mcy + mr],
                     fill=(249, 239, 216, 172), outline=(140, 102, 38, 220), width=5)
        draw.ellipse([mcx - mr + 20, mcy - mr + 20, mcx + mr - 20, mcy + mr - 20],
                     outline=(42, 30, 20, 155), width=3)
        for deg in range(0, 360, 30):
            ang = math.radians(deg)
            bx = mcx + math.cos(ang) * (mr - 10)
            by = mcy + math.sin(ang) * (mr - 10)
            draw.ellipse([bx - 5, by - 5, bx + 5, by + 5], fill=GOLD_MID, outline=INK, width=2)

    # --- Major Arcana Architectural & Symbolic Stage Sets ---
    scene = card["scene"]
    if scene == "fool_cliff":
        draw.pieslice([ix2 - 300, iy1 - 120, ix2 + 140, iy1 + 320], 90, 185,
                      fill=(252, 242, 196, 242), outline=INK, width=4)
        # Cliff precipice drops sharply on the LEFT where Pikachu steps out into open sky!
        cliff = [(ix1 + 190, iy2), (ix1 + 165, hy - 36), (ix2, hy + 18), (ix2, iy2)]
        draw.polygon(cliff, fill=(182, 146, 102, 252), outline=INK)
        draw_star8(draw, ix1 + 115, hy - 120, 30, 13, (252, 249, 240, 255))
    elif scene == "magician_altar":
        draw_lemniscate(draw, mcx, iy1 + 104, 74)
        draw.rectangle([ix1 + 64, iy2 - 156, ix2 - 64, iy2], fill=(186, 168, 138, 252), outline=INK, width=4)
        draw_wand_emblem(draw, ix1 + 210, iy2 - 78, 92, 25)
        draw_cup_emblem(draw, ix1 + 430, iy2 - 78, 84)
        draw_sword_emblem(draw, ix2 - 430, iy2 - 78, 96, -20)
        draw_pentacle_emblem(draw, ix2 - 210, iy2 - 78, 88)
    elif scene == "priestess_pillars":
        draw.rectangle([ix1 + 148, iy1 + 150, ix2 - 148, iy2 - 200],
                       fill=(196, 178, 142, 110), outline=(92, 68, 42, 155), width=3)
        for px_p in (ix1 + 235, mcx, ix2 - 235):
            for py_p in (iy1 + 230, iy2 - 275):
                draw.ellipse([px_p - 22, py_p - 22, px_p + 22, py_p + 22],
                             fill=(186, 76, 66, 195), outline=INK, width=3)
        draw.rectangle([ix1 + 24, iy1 + 88, ix1 + 152, iy2], fill=(44, 42, 48, 250), outline=INK, width=4)
        draw.rectangle([ix2 - 152, iy1 + 88, ix2 - 24, iy2], fill=(238, 231, 214, 250), outline=INK, width=4)
        draw.text((ix1 + 66, iy1 + 245), "B", font=FONT_PILLAR, fill=(236, 224, 196, 255))
        draw.text((ix2 - 108, iy1 + 245), "J", font=FONT_PILLAR, fill=INK)
        cres = Image.new("RGBA", (220, 150), (0, 0, 0, 0))
        cd = ImageDraw.Draw(cres, "RGBA")
        cd.ellipse([10, 10, 210, 140], fill=(238, 228, 186, 245), outline=INK, width=4)
        cut = Image.new("L", (220, 150), 0)
        ImageDraw.Draw(cut).ellipse([38, -18, 218, 112], fill=255)
        cres.putalpha(ImageChops.subtract(cres.split()[3], cut))
        img.alpha_composite(cres, (mcx - 110, iy2 - 165))
    elif scene == "empress_garden":
        for k in range(12):
            ang = math.radians(-165 + k * (150 / 11))
            draw_star8(draw, mcx + math.cos(ang) * 390, mcy + math.sin(ang) * 350, 20, 8, (248, 222, 134, 248))
        stream = [(ix2 - 320, hy), (ix2 - 180, hy), (ix2 - 60, iy2), (ix2 - 360, iy2)]
        draw.polygon(stream, fill=(134, 182, 202, 225), outline=INK)
    elif scene == "emperor_throne":
        draw.rectangle([ix1 + 130, iy1 + 230, ix2 - 130, iy2], fill=(154, 128, 112, 198), outline=INK, width=4)
        for sx in (ix1 + 196, ix2 - 196):
            draw.ellipse([sx - 52, iy1 + 250, sx + 52, iy1 + 354], fill=(214, 174, 88, 248), outline=INK, width=4)
    elif scene == "hierophant_temple":
        draw.rectangle([ix1 + 32, iy1 + 70, ix1 + 136, iy2], fill=(156, 152, 144, 244), outline=INK, width=4)
        draw.rectangle([ix2 - 136, iy1 + 70, ix2 - 32, iy2], fill=(156, 152, 144, 244), outline=INK, width=4)
        # Raised stepped stone dais for Slowking above kneeling Riolu & Ralts
        draw.rectangle([mcx - 210, iy2 - 470, mcx + 210, iy2], fill=(182, 166, 142, 215), outline=INK, width=4)
        draw.line([(mcx - 74, iy2 - 44), (mcx + 74, iy2 - 122)], fill=(218, 176, 78, 255), width=10)
        draw.line([(mcx - 74, iy2 - 122), (mcx + 74, iy2 - 44)], fill=(198, 196, 190, 255), width=10)
    elif scene == "lovers_duality":
        # Radiant sun aura behind Togekiss at top + Twin Trees left/right + central mountain peak
        draw.ellipse([mcx - 175, iy1 + 20, mcx + 175, iy1 + 330], fill=(254, 232, 146, 175), outline=(222, 174, 68, 215), width=4)
        peak = [(mcx - 230, iy2), (mcx, hy - 145), (mcx + 230, iy2)]
        draw.polygon(peak, fill=(158, 124, 116, 238), outline=INK)
        # Left Flame Tree & Right Fruiting Tree trunks
        for tx, leaf_col in [(ix1 + 92, (214, 96, 56, 235)), (ix2 - 92, (78, 138, 76, 235))]:
            draw.rectangle([tx - 16, hy - 110, tx + 16, iy2], fill=(116, 78, 46, 248), outline=INK, width=3)
            draw.ellipse([tx - 64, hy - 210, tx + 64, hy - 86], fill=leaf_col, outline=INK, width=4)
    elif scene == "chariot_steeds":
        draw.rectangle([ix1, iy1, ix2, iy1 + 136], fill=(38, 62, 104, 242), outline=INK, width=4)
        for sx in range(ix1 + 88, ix2 - 60, 136):
            draw_star8(draw, sx, iy1 + 68, 22, 9, (246, 224, 142, 248))
        apron = [ix1 + 145, iy2 - 260, ix2 - 145, iy2 - 54]
        draw.rounded_rectangle(apron, radius=18, fill=(182, 170, 148, 232), outline=INK, width=4)
        wing_y = iy2 - 188
        draw.polygon([(mcx - 32, wing_y), (mcx - 175, wing_y - 26), (mcx - 148, wing_y + 18), (mcx - 32, wing_y + 16)],
                     fill=GOLD_LIGHT, outline=INK)
        draw.polygon([(mcx + 32, wing_y), (mcx + 175, wing_y - 26), (mcx + 148, wing_y + 18), (mcx + 32, wing_y + 16)],
                     fill=GOLD_LIGHT, outline=INK)
        draw.ellipse([mcx - 34, wing_y - 26, mcx + 34, wing_y + 42], fill=(238, 186, 72, 252), outline=INK, width=4)
        draw.polygon([(mcx - 42, wing_y + 52), (mcx + 42, wing_y + 52), (mcx + 32, wing_y + 104),
                      (mcx, wing_y + 124), (mcx - 32, wing_y + 104)], fill=(184, 62, 54, 240), outline=INK)
    elif scene == "strength_infinity":
        # Position Lemniscate directly above Diancie's diamond crown on the left!
        draw_lemniscate(draw, 200 * SS, 325 * SS, 72)
    elif scene == "hermit_peak":
        for _ in range(30):
            sx, sy = rng.randint(ix1 + 32, ix2 - 32), rng.randint(iy1 + 28, hy - 60)
            draw.ellipse([sx - 4, sy - 4, sx + 4, sy + 4], fill=(248, 236, 188, 215))
        peak = [(ix1, iy2), (ix1 + 220, hy - 40), (mcx + 160, hy - 130), (ix2, iy2)]
        draw.polygon(peak, fill=(228, 234, 240, 248), outline=INK)
        # Lantern placed on the LEFT directly in front of left-facing Lucario's gaze & outstretched paw!
        lx_h, ly_h = ix1 + 195, iy1 + 430
        draw.ellipse([lx_h - 110, ly_h - 110, lx_h + 110, ly_h + 110], fill=(254, 234, 138, 115))
        draw.rectangle([lx_h - 38, ly_h - 52, lx_h + 38, ly_h + 52], fill=(254, 242, 184, 235), outline=INK, width=4)
        draw_star8(draw, lx_h, ly_h, 30, 12, (248, 198, 68, 255))
    elif scene == "wheel_cosmos":
        draw.ellipse([mcx - 412, mcy - 412, mcx + 412, mcy + 412], fill=(218, 176, 78, 215), outline=INK, width=6)
        draw.ellipse([mcx - 336, mcy - 336, mcx + 336, mcy + 336], fill=(244, 232, 204, 218), outline=INK, width=4)
        for deg in range(0, 360, 45):
            ang = math.radians(deg)
            draw.line([(mcx, mcy), (mcx + math.cos(ang) * 412, mcy + math.sin(ang) * 412)], fill=INK, width=4)
        for cx_c, cy_c, gfn in [
            (ix1 + 116, iy1 + 124, lambda d, x, y: draw_sword_emblem(d, x, y, 84)),
            (ix2 - 116, iy1 + 124, lambda d, x, y: draw_cup_emblem(d, x, y, 76)),
            (ix1 + 116, iy2 - 124, lambda d, x, y: draw_wand_emblem(d, x, y, 84)),
            (ix2 - 116, iy2 - 124, lambda d, x, y: draw_pentacle_emblem(d, x, y, 80)),
        ]:
            draw.ellipse([cx_c - 68, cy_c - 68, cx_c + 68, cy_c + 68], fill=(244, 233, 208, 242), outline=INK, width=4)
            gfn(draw, cx_c, cy_c)
    elif scene == "justice_scales":
        draw.rectangle([ix1 + 40, iy1 + 90, ix1 + 144, iy2], fill=(168, 162, 150, 244), outline=INK, width=4)
        draw.rectangle([ix2 - 144, iy1 + 90, ix2 - 40, iy2], fill=(168, 162, 150, 244), outline=INK, width=4)
        draw_scales(draw, mcx, iy1 + 138, 190)
    elif scene == "hanged_tau":
        # Living Wooden Tau Cross + sprouting leaves anchored on bark + golden rope knotted to inverted ankle + halo centered on head!
        draw.rectangle([ix1 + 72, iy1 + 36, ix2 - 72, iy1 + 92], fill=(126, 86, 48, 248), outline=INK, width=4)
        draw.rectangle([ix1 + 72, iy1 + 36, ix1 + 124, iy2], fill=(126, 86, 48, 248), outline=INK, width=4)
        draw.rectangle([ix2 - 124, iy1 + 36, ix2 - 72, iy2], fill=(126, 86, 48, 248), outline=INK, width=4)
        for lx_l, ly_l, sgn in [(ix1 + 120, iy1 + 210, 1), (ix1 + 120, iy1 + 450, 1),
                                (ix2 - 120, iy1 + 260, -1), (ix2 - 120, iy1 + 500, -1)]:
            leaf = [(lx_l, ly_l), (lx_l + sgn * 42, ly_l - 22), (lx_l + sgn * 62, ly_l), (lx_l + sgn * 28, ly_l + 18)]
            draw.polygon(leaf, fill=(84, 136, 72, 248), outline=INK)
        # Golden rope tether descending from top Tau crossbeam straight to Medicham's inverted ankle!
        draw.line([(mcx - 8, iy1 + 54), (mcx - 8, iy1 + 355)], fill=INK, width=18)
        draw.line([(mcx - 8, iy1 + 54), (mcx - 8, iy1 + 355)], fill=(228, 186, 82, 255), width=10)
        # Radiant golden halo centered directly behind Medicham's inverted head!
        halo_cy = iy2 - 395
        for hr, ha in [(205, 105), (148, 185)]:
            draw.ellipse([mcx - hr, halo_cy - hr, mcx + hr, halo_cy + hr],
                         fill=(254, 232, 128, ha), outline=(218, 176, 72, 230), width=4)
    elif scene == "death_dawn":
        draw.pieslice([mcx - 150, hy - 136, mcx + 150, hy + 136], 180, 360, fill=(252, 218, 108, 250), outline=INK, width=4)
        draw.rectangle([mcx - 330, hy - 172, mcx - 216, hy + 36], fill=(124, 116, 112, 248), outline=INK, width=4)
        draw.rectangle([mcx + 216, hy - 172, mcx + 330, hy + 36], fill=(124, 116, 112, 248), outline=INK, width=4)
    elif scene == "temperance_alchemy":
        for idx_r, rcol in enumerate([(214, 96, 78, 115), (238, 192, 92, 115), (102, 168, 146, 115)]):
            rr = 450 - idx_r * 24
            draw.arc([mcx - rr, iy1 + 50, mcx + rr, iy1 + 50 + rr * 2], 195, 345, fill=rcol, width=20)
        draw.rectangle([ix1, hy + 56, ix2, iy2], fill=(104, 162, 184, 220), outline=INK, width=4)
        # Twin golden chalices exchanging diagonal living water stream!
        draw_cup_emblem(draw, ix1 + 150, iy1 + 235, 90)
        draw_cup_emblem(draw, ix2 - 150, iy2 - 185, 90)
        draw.line([(ix1 + 185, iy1 + 260), (ix2 - 185, iy2 - 215)], fill=(124, 196, 224, 185), width=16)
    elif scene == "devil_shadow":
        # Raised central obsidian altar pedestal for Gengar + loose golden chains extending to Sableye & Impidimp!
        ped = [mcx - 210, iy2 - 420, mcx + 210, iy2 - 90]
        draw.rectangle(ped, fill=(46, 38, 52, 250), outline=INK, width=4)
        for rx, target_x in [(mcx - 105, ix1 + 195), (mcx + 105, ix2 - 195)]:
            draw.ellipse([rx - 28, iy2 - 210, rx + 28, iy2 - 154], outline=(214, 174, 82, 250), width=7)
            draw.line([(rx, iy2 - 182), (target_x, iy2 - 235)], fill=(196, 158, 78, 220), width=6)
    elif scene == "tower_lightning":
        draw.polygon([(mcx - 170, iy2), (mcx - 126, iy1 + 250), (mcx + 126, iy1 + 250), (mcx + 170, iy2)],
                     fill=(76, 72, 78, 238), outline=INK)
        # Tumbling golden crown knocked off top of tower
        draw_court_crown(draw, ix2 - 165, iy1 + 215, 14)
        bolt1 = [(ix1 + 50, iy1 + 36), (mcx - 40, iy1 + 220), (mcx - 100, iy1 + 248), (mcx + 70, iy1 + 410)]
        bolt2 = [(ix2 - 50, iy1 + 48), (mcx + 56, iy1 + 230), (mcx + 104, iy1 + 256), (mcx - 48, iy1 + 430)]
        for b in (bolt1, bolt2):
            draw.line(b, fill=INK, width=18)
            draw.line(b, fill=(254, 228, 112, 255), width=10)
    elif scene == "star_waters":
        draw_star8(draw, mcx, iy1 + 148, 92, 36, (254, 232, 134, 255))
        for sx, sy in [
            (ix1 + 184, iy1 + 130), (ix2 - 184, iy1 + 130),
            (ix1 + 128, iy1 + 290), (ix2 - 128, iy1 + 290),
            (ix1 + 300, iy1 + 236), (ix2 - 300, iy1 + 236),
            (mcx, iy1 + 304),
        ]:
            draw_star8(draw, sx, sy, 36, 14, (248, 220, 126, 245))
        draw.rectangle([ix1, hy + 68, ix2, iy2], fill=(72, 134, 168, 228), outline=INK, width=4)
    elif scene == "moon_towers":
        draw.ellipse([mcx - 124, iy1 + 46, mcx + 124, iy1 + 294], fill=(248, 228, 144, 252), outline=INK, width=4)
        draw.rectangle([ix1 + 46, hy - 290, ix1 + 164, hy + 20], fill=(116, 116, 128, 248), outline=INK, width=4)
        draw.rectangle([ix2 - 164, hy - 290, ix2 - 46, hy + 20], fill=(116, 116, 128, 248), outline=INK, width=4)
        # Winding silver path from pool up between towers
        path_poly = [(mcx - 85, iy2 - 190), (mcx + 85, iy2 - 190), (mcx + 28, hy - 40), (mcx - 28, hy - 40)]
        draw.polygon(path_poly, fill=(228, 218, 190, 225), outline=INK)
        draw.rectangle([ix1, iy2 - 205, ix2, iy2], fill=(42, 74, 108, 244), outline=INK, width=4)
    elif scene == "sun_radiance":
        scx, scy, sr = mcx, iy1 + 168, 112
        for i in range(16):
            ang = math.radians(i * 22.5)
            r_tip = sr + (92 if i % 2 == 0 else 60)
            draw.line([(scx, scy), (scx + math.cos(ang) * r_tip, scy + math.sin(ang) * r_tip)],
                      fill=(244, 184, 68, 238), width=8 if i % 2 == 0 else 4)
        draw.ellipse([scx - sr, scy - sr, scx + sr, scy + sr], fill=(254, 228, 118, 255), outline=INK, width=4)
        draw.rectangle([ix1, iy2 - 148, ix2, iy2], fill=(186, 174, 152, 248), outline=INK, width=4)
        for fx in range(ix1 + 104, ix2 - 60, 188):
            draw_star8(draw, fx, iy2 - 180, 44, 20, (244, 192, 62, 252))
            draw.ellipse([fx - 16, iy2 - 196, fx + 16, iy2 - 164], fill=(104, 66, 34, 255))
    elif scene == "judgement_awakening":
        for rr in (190, 290, 390):
            draw.arc([mcx - rr, iy1 - 60, mcx + rr, iy1 - 60 + rr * 2], 20, 160,
                     fill=(248, 226, 152, 195), width=6)
        draw.rectangle([ix1, hy + 10, ix2, iy2], fill=(64, 106, 146, 242), outline=INK, width=4)
    elif scene == "world_wreath":
        draw.ellipse([ix1 + 76, iy1 + 88, ix2 - 76, iy2 - 88], outline=INK, width=52)
        draw.ellipse([ix1 + 84, iy1 + 96, ix2 - 84, iy2 - 96], outline=(78, 136, 88, 248), width=36)
        for ry in (iy1 + 100, iy2 - 100):
            draw.ellipse([mcx - 56, ry - 24, mcx + 56, ry + 24], fill=(184, 58, 54, 252), outline=INK, width=4)
        for cx_c, cy_c, gfn in [
            (ix1 + 112, iy1 + 116, lambda d, x, y: draw_sword_emblem(d, x, y, 76)),
            (ix2 - 112, iy1 + 116, lambda d, x, y: draw_cup_emblem(d, x, y, 72)),
            (ix1 + 112, iy2 - 116, lambda d, x, y: draw_wand_emblem(d, x, y, 76)),
            (ix2 - 112, iy2 - 116, lambda d, x, y: draw_pentacle_emblem(d, x, y, 72)),
        ]:
            draw.ellipse([cx_c - 64, cy_c - 64, cx_c + 64, cy_c + 64], fill=(244, 233, 208, 248), outline=INK, width=4)
            gfn(draw, cx_c, cy_c)

    # --- Minor Arcana Custom RWS Scenic Sets & Pip Choreography ---
    if card["arcana"] == "minor":
        suit = card["suit"]
        num = card["number"]
        cid = card["id"]

        if cid == "minor-25-four-of-wands":
            # 4 tall ceremonial wands supporting a floral celebration garland arch!
            for wx in (ix1 + 125, ix1 + 245, ix2 - 245, ix2 - 125):
                draw_wand_emblem(draw, wx, iy1 + 380, 520, 0)
            draw.arc([ix1 + 120, iy1 + 90, ix2 - 120, iy1 + 310], 0, 180, fill=(84, 138, 74, 245), width=26)
            for gx in range(ix1 + 165, ix2 - 140, 90):
                draw_star8(draw, gx, iy1 + 215, 28, 12, (242, 186, 78, 250))
        elif cid == "minor-26-five-of-wands":
            for wx, ang in [(mcx - 240, 32), (mcx - 110, -26), (mcx, 18), (mcx + 120, -34), (mcx + 240, 24)]:
                draw_wand_emblem(draw, wx, mcy + 40, 440, ang)
        elif cid == "minor-28-seven-of-wands":
            # High foreground cliff ledge for Blaziken + 6 rising challenger wands below
            ridge = [(ix1 + 120, hy - 30), (ix2 - 120, hy - 50), (ix2 - 60, hy + 95), (ix1 + 80, hy + 95)]
            draw.polygon(ridge, fill=(166, 130, 96, 245), outline=INK)
            for k in range(6):
                draw_wand_emblem(draw, ix1 + 140 + k * 170, iy2 - 175, 290, -14 + k * 6)
            draw_wand_emblem(draw, mcx + 150, iy1 + 360, 320, 28)
        elif cid == "minor-29-eight-of-wands":
            for k in range(8):
                px = ix1 + 170 + (k % 4) * 260
                py = iy1 + 160 + (k // 4) * 1060
                draw_wand_emblem(draw, px, py, 132, angle_deg=54)
        elif cid == "minor-31-ten-of-wands":
            # Distant town gable on right + 10 bundled staffs drawn over/behind Machamp in render_one_card
            draw.polygon([(ix2 - 190, hy + 8), (ix2 - 130, hy - 58), (ix2 - 70, hy + 8)],
                         fill=(188, 92, 68, 242), outline=INK)
            draw.rectangle([ix2 - 180, hy + 8, ix2 - 80, hy + 72], fill=(228, 214, 186, 242), outline=INK, width=3)
        elif cid == "minor-37-two-of-cups":
            # Winged Caduceus archway between Plusle & Minun + 2 golden chalices
            draw.polygon([(mcx - 35, iy1 + 160), (mcx - 220, iy1 + 115), (mcx - 185, iy1 + 185)], fill=GOLD_LIGHT, outline=INK)
            draw.polygon([(mcx + 35, iy1 + 160), (mcx + 220, iy1 + 115), (mcx + 185, iy1 + 185)], fill=GOLD_LIGHT, outline=INK)
            draw_cup_emblem(draw, mcx - 105, iy2 - 220, 96)
            draw_cup_emblem(draw, mcx + 105, iy2 - 220, 96)
        elif cid == "minor-38-three-of-cups":
            for px, py in [(mcx - 230, iy1 + 180), (mcx, iy1 + 130), (mcx + 230, iy1 + 180)]:
                draw_cup_emblem(draw, px, py, 94)
        elif cid == "minor-39-four-of-cups":
            # Shady tree trunk left + 3 cups sitting at feet + 4th cup offered from silver cloud on right!
            draw.rectangle([ix1 + 24, iy1 + 120, ix1 + 118, hy + 130], fill=(112, 78, 48, 245), outline=INK, width=4)
            draw.ellipse([ix1 - 40, iy1 + 20, ix1 + 360, iy1 + 260], fill=(78, 126, 72, 238), outline=INK, width=4)
            for k in range(3):
                draw_cup_emblem(draw, ix1 + 175 + k * 130, iy2 - 105, 86)
            draw.ellipse([ix2 - 290, mcy - 85, ix2 - 20, mcy + 75], fill=(238, 242, 246, 235), outline=INK, width=3)
            draw_cup_emblem(draw, ix2 - 155, mcy - 10, 102)
        elif cid == "minor-40-five-of-cups":
            # Stone bridge over river right + 3 spilled cups left + 2 upright cups right
            draw.arc([ix2 - 340, hy - 35, ix2 - 20, hy + 115], 180, 360, fill=(154, 146, 136, 245), width=28)
            for px in (ix1 + 150, ix1 + 295, ix1 + 440):
                draw_cup_emblem(draw, px, iy2 - 92, 88, spilled=True)
            for px in (ix2 - 275, ix2 - 140):
                draw_cup_emblem(draw, px, iy2 - 106, 92, spilled=False)
        elif cid == "minor-41-six-of-cups":
            # 5 flower-filled cups on garden pedestals + 1 gift cup held between Raichu & Togepi!
            for px in (ix1 + 125, ix1 + 255, ix2 - 255, ix2 - 125):
                draw_cup_emblem(draw, px, iy2 - 96, 84, with_flower=True)
            draw_cup_emblem(draw, mcx, iy1 + 145, 88, with_flower=True)
            draw_cup_emblem(draw, mcx + 15, mcy + 85, 96, with_flower=True)
        elif cid == "minor-43-eight-of-cups":
            # Eclipse moon top-right + mountain trail ascending right + 8 stacked golden cups left behind lower-left!
            draw.ellipse([ix2 - 230, iy1 + 56, ix2 - 70, iy1 + 216], fill=(246, 224, 138, 248), outline=INK, width=4)
            for k in range(5):
                draw_cup_emblem(draw, ix1 + 105 + k * 92, iy2 - 84, 76)
            for k in range(3):
                draw_cup_emblem(draw, ix1 + 150 + k * 96, iy2 - 196, 76)
        elif cid == "minor-45-ten-of-cups":
            draw.arc([ix1 + 48, iy1 + 56, ix2 - 48, iy1 + 760], 188, 352, fill=(234, 178, 92, 175), width=36)
            for k in range(10):
                ang = math.radians(194 + k * (152 / 9))
                draw_cup_emblem(draw, mcx + math.cos(ang) * 464, (iy1 + 430) + math.sin(ang) * 330, 80)
        elif cid == "minor-47-knight-of-cups":
            # Winding silver river + floating golden chalice in front of Keldeo's graceful trot
            river = [(ix1, hy + 95), (mcx - 80, hy + 40), (ix2, hy + 135), (ix2, iy2), (ix1, iy2)]
            draw.polygon(river, fill=(104, 166, 198, 232), outline=INK)
            draw_cup_emblem(draw, ix2 - 150, mcy - 70, 108)
        elif cid == "minor-52-three-of-swords":
            for rx in range(ix1 + 48, ix2 - 32, 52):
                draw.line([(rx, iy1 + 32), (rx - 28, iy1 + 340)], fill=(70, 88, 110, 105), width=2)
            for px, ang in [(mcx - 170, 28), (mcx, 0), (mcx + 170, -28)]:
                draw_sword_emblem(draw, px, iy1 + 184, 148, angle_deg=ang)
        elif cid == "minor-53-four-of-swords":
            # Stained-glass cathedral window top-left + stone wall plaque with 3 crisp vertical hanging swords + 1 plinth sword!
            draw.rounded_rectangle([ix1 + 52, iy1 + 52, ix1 + 255, iy1 + 320], radius=90,
                                   fill=(228, 186, 96, 215), outline=INK, width=5)
            draw.rounded_rectangle([mcx - 35, iy1 + 46, ix2 - 48, iy1 + 340], radius=16,
                                   fill=(92, 102, 118, 185), outline=INK, width=4)
            for sx in (mcx + 55, mcx + 180, mcx + 305):
                draw_sword_emblem(draw, sx, iy1 + 195, 220, angle_deg=180)
            draw.rectangle([ix1 + 56, iy2 - 195, ix2 - 56, iy2 - 34], fill=(176, 168, 154, 248), outline=INK, width=4)
            draw_sword_emblem(draw, mcx, iy2 - 112, 290, angle_deg=90)
        elif cid == "minor-54-five-of-swords":
            # 2 fallen blades on ground behind Sneasel + 3 held near Weavile
            draw_sword_emblem(draw, ix1 + 195, iy2 - 90, 150, angle_deg=76)
            draw_sword_emblem(draw, ix1 + 345, iy2 - 65, 150, angle_deg=-82)
            for sx, ang in [(ix2 - 250, -14), (ix2 - 175, 4), (ix2 - 105, 18)]:
                draw_sword_emblem(draw, sx, iy1 + 195, 155, angle_deg=ang)
        elif cid == "minor-55-six-of-swords":
            # Calm water top, choppy dark water bottom + wooden ferry boat hull with 6 upright swords along gunwale!
            draw.rectangle([ix1, hy - 30, ix2, iy2], fill=(78, 122, 154, 238), outline=INK, width=4)
            hull = [(ix1 + 65, iy2 - 150), (ix2 - 65, iy2 - 210), (ix2 - 135, iy2 - 65), (ix1 + 140, iy2 - 55)]
            draw.polygon(hull, fill=(132, 88, 52, 248), outline=INK)
            for k in range(6):
                draw_sword_emblem(draw, ix1 + 175 + k * 115, iy2 - 220 - k * 8, 140, angle_deg=180)
        elif cid == "minor-56-seven-of-swords":
            # 2 swords left standing at camp on left + 5 carried diagonally on right with Greninja
            for sx in (ix1 + 110, ix1 + 185):
                draw_sword_emblem(draw, sx, iy2 - 180, 165, angle_deg=180)
            for k in range(5):
                draw_sword_emblem(draw, mcx - 20 + k * 78, iy1 + 165, 145, angle_deg=35)
        elif cid == "minor-65-two-of-pentacles":
            # Rolling ocean waves behind Ambipom + giant figure-8 infinity loop drawn around twin tail-palm pentacles!
            draw.rectangle([ix1, hy + 25, ix2, iy2], fill=(76, 132, 162, 228), outline=INK, width=4)
            draw_lemniscate(draw, mcx, mcy - 95, 285)
            draw_pentacle_emblem(draw, mcx - 215, mcy - 95, 126)
            draw_pentacle_emblem(draw, mcx + 215, mcy - 95, 126)
        elif cid == "minor-66-three-of-pentacles":
            # Stone Gothic cathedral archway with 3 carved pentacles in trefoil apex!
            draw.arc([ix1 + 60, iy1 + 40, ix2 - 60, iy1 + 640], 180, 360, fill=(138, 130, 120, 245), width=32)
            for px, py in [(mcx, iy1 + 145), (mcx - 95, iy1 + 245), (mcx + 95, iy1 + 245)]:
                draw_pentacle_emblem(draw, px, py, 92)
        elif cid == "minor-67-four-of-pentacles":
            # 1 pentacle above Meowth's crown, 2 under feet, 1 held at chest (drawn over Meowth in render_one_card)
            draw_pentacle_emblem(draw, mcx, iy1 + 145, 106)
            draw_pentacle_emblem(draw, mcx - 155, iy2 - 96, 106)
            draw_pentacle_emblem(draw, mcx + 155, iy2 - 96, 106)
        elif cid == "minor-68-five-of-pentacles":
            # Glowing golden arched stained-glass sanctuary window with 5 pentacles + falling white snowflakes!
            win = [mcx - 215, iy1 + 48, mcx + 215, iy1 + 540]
            draw.rounded_rectangle(win, radius=210, fill=(58, 44, 34, 248), outline=GOLD_MID, width=8)
            draw.rounded_rectangle([win[0] + 18, win[1] + 18, win[2] - 18, win[3] - 18],
                                   radius=192, fill=(142, 92, 38, 210), outline=INK, width=4)
            for px, py in [
                (mcx, iy1 + 155),
                (mcx - 105, iy1 + 280), (mcx + 105, iy1 + 280),
                (mcx - 105, iy1 + 425), (mcx + 105, iy1 + 425),
            ]:
                draw_pentacle_emblem(draw, px, py, 98)
            for _ in range(55):
                sx, sy = rng.randint(ix1 + 20, ix2 - 20), rng.randint(iy1 + 20, iy2 - 20)
                sr_f = rng.randint(4, 8)
                draw.ellipse([sx - sr_f, sy - sr_f, sx + sr_f, sy + sr_f], fill=(250, 252, 255, 220))
        elif cid == "minor-69-six-of-pentacles":
            draw_scales(draw, mcx, iy1 + 245, 175)
            for k in range(6):
                ang = math.radians(198 + k * (144 / 5))
                draw_pentacle_emblem(draw, mcx + math.cos(ang) * 430, (iy1 + 370) + math.sin(ang) * 285, 84)
        elif cid == "minor-73-ten-of-pentacles":
            # Stone family estate archway + 10 Pentacles arranged in authentic Qabalistic Tree-of-Life geometry!
            draw.arc([ix1 + 30, iy1 + 24, ix2 - 30, iy1 + 560], 180, 360, fill=(156, 144, 124, 238), width=36)
            tree_pts = [
                (mcx, iy1 + 98),                                    # 1 Kether
                (mcx + 195, iy1 + 175), (mcx - 195, iy1 + 175),     # 2 Chokmah, 3 Binah
                (mcx + 195, iy1 + 315), (mcx - 195, iy1 + 315),     # 4 Chesed, 5 Geburah
                (mcx, iy1 + 285),                                   # 6 Tiphareth
                (mcx + 195, iy1 + 455), (mcx - 195, iy1 + 455),     # 7 Netzach, 8 Hod
                (mcx, iy1 + 435),                                   # 9 Yesod
                (mcx, iy2 - 78),                                    # 10 Malkuth
            ]
            for px, py in tree_pts:
                draw_pentacle_emblem(draw, px, py, 82)
        elif cid == "minor-75-knight-of-pentacles":
            # Ploughed fertile brown earth furrows beneath motionless Torterra!
            for fy in range(hy + 45, iy2 - 15, 32):
                draw.line([(ix1 + 16, fy), (ix2 - 16, fy - 14)], fill=(96, 68, 42, 185), width=6)
            draw_pentacle_emblem(draw, ix2 - 145, iy1 + 165, 112)
        else:
            # Standard clean RWS Pip Constellations & Court Heraldry
            draw_fn = {
                "Wands": lambda x, y, s, a=0, sp=False: draw_wand_emblem(draw, x, y, s, a),
                "Cups": lambda x, y, s, a=0, sp=False: draw_cup_emblem(draw, x, y, s, sp),
                "Swords": lambda x, y, s, a=0, sp=False: draw_sword_emblem(draw, x, y, s, a),
                "Pentacles": lambda x, y, s, a=0, sp=False: draw_pentacle_emblem(draw, x, y, s),
            }[suit]
            if num <= 10:
                pip_coords = get_pip_constellation(num, ix1, iy1, ix2, iy2)
                sz = (68 if num == 1 else (54 if num <= 4 else (46 if num <= 7 else 42))) * SS
                for idx_p, (px, py) in enumerate(pip_coords):
                    ang = (32 if idx_p == 0 else -32) if (suit == "Swords" and num == 2) else 0
                    draw_fn(px, py, sz, ang)
            else:
                draw_fn(ix1 + 132, iy1 + 144, 108, -12 if suit in ("Wands", "Swords") else 0)
                draw_fn(ix2 - 132, iy1 + 144, 108, 12 if suit in ("Wands", "Swords") else 0)
                draw_court_crown(draw, mcx, iy1 + 120, num)

    return img


def get_pip_constellation(n: int, ix1: int, iy1: int, ix2: int, iy2: int) -> list[tuple[float, float]]:
    cx = (ix1 + ix2) / 2
    top_y = iy1 + 74 * SS
    bot_y = iy2 - 58 * SS
    lx, rx = ix1 + 64 * SS, ix2 - 64 * SS
    mid_y = (iy1 + iy2) / 2
    s = SS
    layouts = {
        1: [(cx, top_y + 10 * s)],
        2: [(lx + 24 * s, top_y + 6 * s), (rx - 24 * s, top_y + 6 * s)],
        3: [(cx, top_y), (lx + 22 * s, bot_y), (rx - 22 * s, bot_y)],
        4: [(lx + 18 * s, top_y), (rx - 18 * s, top_y), (lx + 18 * s, bot_y), (rx - 18 * s, bot_y)],
        5: [(cx, top_y - 6 * s), (lx + 14 * s, top_y + 82 * s), (rx - 14 * s, top_y + 82 * s), (lx + 22 * s, bot_y), (rx - 22 * s, bot_y)],
        6: [(lx + 12 * s, top_y), (rx - 12 * s, top_y), (lx, mid_y), (rx, mid_y), (lx + 12 * s, bot_y), (rx - 12 * s, bot_y)],
        7: [(cx, top_y - 8 * s), (lx + 12 * s, top_y + 56 * s), (rx - 12 * s, top_y + 56 * s),
            (lx, mid_y + 30 * s), (rx, mid_y + 30 * s), (lx + 18 * s, bot_y), (rx - 18 * s, bot_y)],
        8: [(lx + 14 * s, top_y), (cx - 64 * s, top_y), (cx + 64 * s, top_y), (rx - 14 * s, top_y),
            (lx + 14 * s, bot_y), (cx - 64 * s, bot_y), (cx + 64 * s, bot_y), (rx - 14 * s, bot_y)],
        9: [(cx, top_y - 10 * s),
            (lx + 12 * s, top_y + 38 * s), (cx - 75 * s, top_y + 18 * s), (cx + 75 * s, top_y + 18 * s), (rx - 12 * s, top_y + 38 * s),
            (lx + 12 * s, bot_y), (cx - 75 * s, bot_y), (cx + 75 * s, bot_y), (rx - 12 * s, bot_y)],
        10: [(lx + 10 * s, top_y), (cx - 82 * s, top_y - 8 * s), (cx, top_y - 14 * s), (cx + 82 * s, top_y - 8 * s), (rx - 10 * s, top_y),
             (lx + 10 * s, bot_y), (cx - 82 * s, bot_y), (cx, bot_y + 4 * s), (cx + 82 * s, bot_y), (rx - 10 * s, bot_y)],
    }
    return layouts[n]


def draw_court_crown(draw: ImageDraw.ImageDraw, cx: float, cy: float, rank_num: int):
    s = SS
    pts = {
        11: [(cx - 32 * s, cy + 16 * s), (cx - 14 * s, cy - 10 * s), (cx, cy + 4 * s), (cx + 22 * s, cy - 18 * s), (cx + 32 * s, cy + 16 * s)],
        12: [(cx - 42 * s, cy + 16 * s), (cx - 26 * s, cy - 14 * s), (cx - 8 * s, cy + 4 * s), (cx, cy - 18 * s), (cx + 8 * s, cy + 4 * s), (cx + 26 * s, cy - 14 * s), (cx + 42 * s, cy + 16 * s)],
        13: [(cx - 44 * s, cy + 16 * s), (cx - 36 * s, cy - 12 * s), (cx - 18 * s, cy + 4 * s), (cx, cy - 22 * s), (cx + 18 * s, cy + 4 * s), (cx + 36 * s, cy - 12 * s), (cx + 44 * s, cy + 16 * s)],
        14: [(cx - 48 * s, cy + 18 * s), (cx - 44 * s, cy - 18 * s), (cx - 22 * s, cy + 2 * s), (cx, cy - 24 * s), (cx + 22 * s, cy + 2 * s), (cx + 44 * s, cy - 18 * s), (cx + 48 * s, cy + 18 * s)],
    }[rank_num]
    draw.polygon(pts, fill=(234, 194, 94, 250), outline=INK)
    draw.rectangle([pts[0][0], cy + 12 * s, pts[-1][0], cy + 21 * s], fill=(184, 138, 48, 255), outline=INK, width=3)


def draw_art_nouveau_frame_and_cartouches(img: Image.Image, card: dict):
    s = SS
    ix1, iy1, ix2, iy2 = 58 * s, 96 * s, W - 58 * s, H - 150 * s

    frame_mask = Image.new("RGBA", (W, H), PARCHMENT)
    fmd = ImageDraw.Draw(frame_mask, "RGBA")
    fmd.rounded_rectangle([ix1, iy1, ix2, iy2], radius=24 * s, fill=(0, 0, 0, 0))
    img.alpha_composite(frame_mask)

    draw = ImageDraw.Draw(img, "RGBA")

    for side in (-1, 1):
        cx_sp = ix1 if side == -1 else ix2
        draw.arc([cx_sp - 48 * s, iy1 - 48 * s, cx_sp + 48 * s, iy1 + 48 * s],
                 0 if side == -1 else 90, 90 if side == -1 else 180, fill=GOLD_MID, width=4)

    draw.rounded_rectangle([14 * s, 14 * s, W - 14 * s, H - 14 * s], radius=22 * s, outline=INK, width=7)
    draw.rounded_rectangle([22 * s, 22 * s, W - 22 * s, H - 22 * s], radius=18 * s, outline=GOLD_DARK, width=5)
    draw.rounded_rectangle([32 * s, 32 * s, W - 32 * s, H - 32 * s], radius=14 * s, outline=GOLD_MID, width=4)

    for y in range(122 * s, H - 165 * s, 36 * s):
        for sx in (45 * s, W - 45 * s):
            pts = [(sx, y - 10 * s), (sx + 7 * s, y), (sx, y + 10 * s), (sx - 7 * s, y)]
            draw.polygon(pts, fill=GOLD_LIGHT, outline=INK)

    for cx_c, cy_c in [(46 * s, 46 * s), (W - 46 * s, 46 * s), (46 * s, H - 46 * s), (W - 46 * s, H - 46 * s)]:
        draw.ellipse([cx_c - 15 * s, cy_c - 15 * s, cx_c + 15 * s, cy_c + 15 * s], fill=GOLD_MID, outline=INK, width=4)
        draw_star8(draw, cx_c, cy_c, 11 * s, 5 * s, PARCHMENT)

    draw.rounded_rectangle([ix1 - 4 * s, iy1 - 4 * s, ix2 + 4 * s, iy2 + 4 * s], radius=26 * s, outline=GOLD_MID, width=7)
    draw.rounded_rectangle([ix1, iy1, ix2, iy2], radius=24 * s, outline=INK, width=5)

    # --- TOP POKEMON RPG / TCG ARCANA HEADER BAR ---
    elem_orb_colors = {
        "Fire": ((228, 86, 48, 255), (255, 214, 102, 255)),
        "Water": ((48, 134, 208, 255), (192, 238, 255, 255)),
        "Air": ((96, 108, 198, 255), (226, 232, 255, 255)),
        "Earth": ((68, 152, 82, 255), (208, 244, 178, 255)),
    }
    orb_bg, orb_hi = elem_orb_colors.get(card["element"], ((188, 148, 68, 255), PARCHMENT))

    tc_w = 276 * s
    tc_box = [W // 2 - tc_w // 2, 40 * s, W // 2 + tc_w // 2, 88 * s]
    draw.rounded_rectangle([tc_box[0] - 3 * s, tc_box[1] - 3 * s, tc_box[2] + 3 * s, tc_box[3] + 3 * s],
                           radius=14 * s, fill=GOLD_MID, outline=INK, width=4)
    draw.rounded_rectangle(tc_box, radius=12 * s, fill=(28, 44, 82, 252), outline=INK, width=4)

    top_label = (
        f"ARCANA {card['roman']}"
        if card["arcana"] == "major"
        else f"{card['suit'].upper()} {card['roman']}"
    )
    rb = draw.textbbox((0, 0), top_label, font=FONT_GB_TOP)
    rw, rh = rb[2] - rb[0], rb[3] - rb[1]
    draw.text((W // 2 - rw / 2, 64 * s - rh / 2 - rb[1]), top_label, font=FONT_GB_TOP, fill=(255, 216, 76, 255))

    # Left Elemental TCG Energy Orb
    lx_orb = tc_box[0] - 34 * s
    draw.ellipse([lx_orb - 20 * s, 44 * s, lx_orb + 20 * s, 84 * s], fill=orb_bg, outline=INK, width=4)
    draw.ellipse([lx_orb - 13 * s, 49 * s, lx_orb - 3 * s, 57 * s], fill=orb_hi)
    glyph = card["glyph"]
    gb = draw.textbbox((0, 0), glyph, font=FONT_GLYPH)
    gw, gh = gb[2] - gb[0], gb[3] - gb[1]
    draw.text((lx_orb - gw / 2, 64 * s - gh / 2 - gb[1]), glyph, font=FONT_GLYPH, fill=(255, 252, 240, 255))

    # Right National Pokedex Pixel Pill (NO.025)
    rx_pill = [tc_box[2] + 10 * s, 46 * s, W - 74 * s, 82 * s]
    draw.rounded_rectangle(rx_pill, radius=10 * s, fill=PARCHMENT_DARK, outline=INK, width=4)
    dex_str = f"#{card['pokemonId']:03d}"
    db = draw.textbbox((0, 0), dex_str, font=FONT_GB_DEX)
    dw, dh = db[2] - db[0], db[3] - db[1]
    rcx = (rx_pill[0] + rx_pill[2]) / 2
    draw.text((rcx - dw / 2, 64 * s - dh / 2 - db[1]), dex_str, font=FONT_GB_DEX, fill=(26, 46, 92, 255))

    # --- BOTTOM POKEMON LOGO + PRECISE DIAGNOSTIC PLAQUE ---
    bc_box = [48 * s, H - 144 * s, W - 48 * s, H - 36 * s]
    draw.rounded_rectangle([bc_box[0] - 4 * s, bc_box[1] - 4 * s, bc_box[2] + 4 * s, bc_box[3] + 4 * s],
                           radius=15 * s, fill=GOLD_MID, outline=INK, width=4)
    draw.rounded_rectangle(bc_box, radius=13 * s, fill=PARCHMENT, outline=INK, width=4)
    draw.rounded_rectangle([bc_box[0] + 6 * s, bc_box[1] + 6 * s, bc_box[2] - 6 * s, bc_box[3] - 6 * s],
                           radius=9 * s, outline=(33, 72, 146, 195), width=3)

    # Title Case Card Name in authentic Pokemon_Solid.ttf (Golden-Yellow + Classic Cerulean Blue outline!)
    title_str = card["name"]
    tfont = FONT_POKE_LG if len(title_str) <= 14 else (FONT_POKE_MD if len(title_str) <= 18 else FONT_POKE_SM)
    sw_stroke = 5 * s
    tb = draw.textbbox((0, 0), title_str, font=tfont, stroke_width=sw_stroke)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    tx = W // 2 - tw / 2 - tb[0]
    ty = bc_box[1] + 35 * s - th / 2 - tb[1]
    # Outer dark shadow pass + Classic Pokemon Blue stroke + Pokemon Yellow-Gold fill
    draw.text((tx + 2 * s, ty + 3 * s), title_str, font=tfont, fill=(18, 28, 56, 230),
              stroke_width=sw_stroke, stroke_fill=(18, 28, 56, 230))
    draw.text((tx, ty), title_str, font=tfont, fill=(255, 210, 36, 255),
              stroke_width=sw_stroke, stroke_fill=(29, 68, 142, 255))

    draw.line([(bc_box[0] + 36 * s, bc_box[1] + 69 * s), (bc_box[2] - 36 * s, bc_box[1] + 69 * s)],
              fill=GOLD_DARK, width=2)

    # Crisp Rounded Bold Pokemon Cast + Precise Diagnostic Tagline
    poke_short = card["pokemon"].upper()
    tagline = card.get("tagline", card["element"].upper())
    sub_str = f"{poke_short}  ·  {tagline}"
    sfont = FONT_SUB_BOLD if len(sub_str) <= 40 else FONT_SUB_SM
    if len(sub_str) > 50:
        sub_str = f"#{card['pokemonId']:03d} {poke_short.split(',')[0].split('&')[0].strip()} · {tagline}"
    sb = draw.textbbox((0, 0), sub_str, font=sfont)
    sw_sub, sh_sub = sb[2] - sb[0], sb[3] - sb[1]
    draw.text((W // 2 - sw_sub / 2 - sb[0], bc_box[1] + 87 * s - sh_sub / 2 - sb[1]),
              sub_str, font=sfont, fill=(28, 34, 52, 255))


def place_cast(img: Image.Image, accent: tuple[int, int, int], specs: list[tuple]):
    """
    Composite a choreographed list of (pid, (max_w_1x, max_h_1x), (cx_1x, cy_1x), mirror, rotate_deg).
    Coordinates are in 1x card space (680x1020) and scaled automatically by SS.
    """
    for pid, (bw, bh), (cx, cy), mir, rot in specs:
        art = stylize_pokemon_tarot(pid, (int(bw * SS), int(bh * SS)), accent, mirror=mir, rotate_deg=rot)
        px = int(cx * SS - art.width // 2)
        py = int(cy * SS - art.height // 2)
        img.alpha_composite(art, (px, py))


# Choreographed multi-character & RWS-pose stage blocking (in 1x 680x1020 coordinates; window x:58..622, y:96..870)
STAGE_CHOREOGRAPHY = {
    # --- MAJOR ARCANA ---
    "major-00-the-fool": [
        # Pikachu leaping open-armed toward left cliff edge + loyal Rockruff puppy leaping at its heels!
        (25, (300, 340), (260, 445), False, 0),
        (744, (195, 215), (475, 655), False, 6),
    ],
    "major-01-the-magician": [
        # Kadabra raising right silver wand-spoon straight UP ("As above") & pointing left hand DOWN ("So below")!
        (64, (395, 455), (340, 468), False, 0),
    ],
    "major-02-the-high-priestess": [
        (282, (365, 455), (332, 485), False, 0),
    ],
    "major-05-the-hierophant": [
        # Crowned Slowking enthroned high center + kneeling acolytes Riolu (facing right) & Ralts (facing left)!
        (199, (285, 345), (340, 385), False, 0),
        (447, (195, 235), (175, 695), True, 0),
        (280, (185, 230), (505, 700), False, 0),
    ],
    "major-06-the-lovers": [
        # Winged Togekiss blessing from solar clouds above + Latias (facing right) & Latios (facing left) meeting!
        (468, (230, 185), (340, 215), False, 0),
        (380, (255, 295), (200, 515), True, 0),
        (381, (265, 305), (475, 495), False, 0),
    ],
    "major-07-the-chariot": [
        # Sovereign Calyrex above winged sun-disk chariot + white Glastrier (left) & black Spectrier (right)!
        (898, (305, 355), (340, 375), False, 0),
        (896, (215, 235), (185, 720), False, 0),
        (897, (215, 235), (495, 725), True, 0),
    ],
    "major-08-strength": [
        # Gentle Diancie (under infinity halo on left) soothing mighty Arcanine muzzle-to-hand!
        (719, (235, 285), (200, 545), False, 0),
        (59, (305, 345), (455, 535), False, 0),
    ],
    "major-09-the-hermit": [
        # Solitary Lucario facing LEFT on snowy mountain summit toward its glowing star lantern!
        (448, (355, 445), (410, 515), False, 0),
    ],
    "major-12-the-hanged-man": [
        # Medicham rotated 180° in one-legged yoga figure-4 posture suspended from top Tau crossbeam into golden halo!
        (308, (355, 455), (340, 480), False, 180),
    ],
    "major-15-the-devil": [
        # Grinning Gengar atop dark obsidian pedestal + loosely chained Sableye (left) & Impidimp (right)!
        (94, (305, 325), (340, 395), False, 0),
        (302, (185, 215), (175, 715), True, 0),
        (859, (185, 215), (505, 715), False, 0),
    ],
    "major-16-the-tower": [
        # Zapdos blasting tower crown at top + startled Sudowoodo & Murkrow tumbling outward left & right!
        (145, (330, 305), (340, 315), False, 0),
        (185, (195, 230), (175, 675), False, 30),
        (198, (185, 215), (508, 665), True, -26),
    ],
    "major-18-the-moon": [
        # Umbreon (left bank facing moon) & wild Mightyena (right bank facing moon) + Corphish rising from pool!
        (197, (235, 265), (195, 515), True, 0),
        (262, (245, 275), (485, 515), False, 0),
        (341, (155, 165), (340, 760), False, 0),
    ],
    "major-19-the-sun": [
        # Radiant Ho-Oh blazing overhead + joyful Pichu & prancing Ponyta above blooming sunflower wall!
        (250, (320, 295), (345, 345), False, 0),
        (172, (165, 185), (215, 635), True, 0),
        (77, (235, 255), (445, 615), True, 0),
    ],
    "major-20-judgement": [
        # Winged herald Lugia calling from parting sky + Dratini, Riolu & Horsea rising upward from ocean waves!
        (249, (380, 295), (340, 285), False, 0),
        (147, (175, 195), (170, 690), False, 0),
        (447, (185, 215), (340, 675), True, 0),
        (116, (165, 190), (510, 695), False, 0),
    ],

    # --- MINOR ARCANA MULTI-POKEMON ENSEMBLES & EXACT RWS POSES ---
    "minor-25-four-of-wands": [
        (38, (265, 295), (230, 590), True, 0),
        (37, (205, 230), (460, 625), False, 0),
    ],
    "minor-26-five-of-wands": [
        # 3-way martial sparring clash: Hitmonlee kicking right, Infernape lunging center, Hitmonchan punching left!
        (106, (225, 255), (180, 575), True, 0),
        (392, (270, 305), (345, 445), False, 0),
        (107, (215, 255), (505, 585), False, 0),
    ],
    "minor-27-six-of-wands": [
        (6, (325, 340), (340, 405), False, 0),
        (5, (190, 220), (175, 690), True, 0),
        (4, (175, 205), (505, 700), False, 0),
    ],
    "minor-28-seven-of-wands": [
        # Blaziken defending high ridge above lunging Primeape & Pawniard!
        (257, (300, 340), (340, 375), False, 0),
        (57, (205, 215), (195, 705), True, 0),
        (624, (190, 215), (490, 710), False, 0),
    ],
    "minor-31-ten-of-wands": [
        # Machamp striding uphill rightward straining under 10 bundled staffs!
        (68, (370, 430), (315, 520), True, -6),
    ],
    "minor-37-two-of-cups": [
        # Luvdisc inside winged Caduceus above + Plusle & Minun toasting each other!
        (370, (145, 160), (340, 275), False, 0),
        (311, (215, 255), (185, 595), True, 0),
        (312, (215, 255), (495, 595), False, 0),
    ],
    "minor-38-three-of-cups": [
        # Festive trio circle dance: Bellossom, Ludicolo & Politoed!
        (272, (265, 295), (340, 485), False, 0),
        (182, (195, 225), (175, 655), True, 0),
        (186, (205, 235), (505, 650), False, 0),
    ],
    "minor-39-four-of-cups": [
        # Psyduck sitting pensively on left clutching head while 4th cup floats from cloud on right!
        (54, (275, 325), (245, 545), True, 0),
    ],
    "minor-40-five-of-cups": [
        # Sobble looking left toward 3 spilled cups while 2 upright cups wait on right!
        (816, (275, 325), (325, 515), False, 0),
    ],
    "minor-41-six-of-cups": [
        # Kind elder Raichu offering flower-cup down to little Togepi!
        (26, (265, 300), (215, 525), True, 0),
        (175, (195, 220), (470, 585), False, 0),
    ],
    "minor-43-eight-of-cups": [
        # Absol climbing uphill rightward toward moonlit pass away from 8 cups left behind!
        (359, (290, 330), (425, 455), True, -6),
    ],
    "minor-45-ten-of-cups": [
        # Sylveon, Vaporeon & joyful Eevee beneath the 10-cup rainbow!
        (700, (240, 280), (205, 590), True, 0),
        (134, (235, 265), (480, 610), False, 0),
        (133, (175, 200), (345, 690), False, 0),
    ],
    "minor-47-knight-of-cups": [
        # Keldeo trotting gracefully rightward beside winding river toward floating chalice!
        (647, (340, 395), (295, 525), True, 0),
    ],
    "minor-53-four-of-swords": [
        # Snorlax reclining fast asleep on stone sanctuary plinth beneath 3 wall swords!
        (143, (355, 325), (340, 590), False, 0),
    ],
    "minor-54-five-of-swords": [
        # Smirking Weavile large in right foreground while Sneasel turns away smaller in left distance!
        (215, (185, 215), (195, 515), False, 0),
        (461, (295, 350), (435, 565), False, 0),
    ],
    "minor-55-six-of-swords": [
        # Dragonite guiding pensive Cubone in wooden ferry across water!
        (149, (285, 330), (270, 455), True, 0),
        (104, (185, 210), (455, 545), True, 0),
    ],
    "minor-56-seven-of-swords": [
        # Greninja crouched low in sideways ninja stealth dash!
        (658, (370, 350), (365, 520), False, 0),
    ],
    "minor-65-two-of-pentacles": [
        # Ambipom centered with raised twin tail-palms aligned right beneath the 2 infinity-loop pentacles!
        (424, (360, 390), (340, 565), False, 0),
    ],
    "minor-66-three-of-pentacles": [
        # Guild collaboration: Smeargle painting left, Alakazam architect center, Timburr builder right!
        (235, (220, 265), (185, 605), True, 0),
        (65, (250, 285), (355, 525), False, 0),
        (532, (205, 235), (500, 650), False, 0),
    ],
    "minor-67-four-of-pentacles": [
        (52, (330, 380), (340, 515), False, 0),
    ],
    "minor-68-five-of-pentacles": [
        # Glaceon & shivering Cubchoo trudging leftward together through snow beneath 5-pentacle church window!
        (471, (265, 295), (245, 675), False, 0),
        (613, (185, 215), (465, 695), False, 0),
    ],
    "minor-69-six-of-pentacles": [
        # Blissey centered beneath scales sharing down to Happiny (left) & Pichu (right)!
        (242, (280, 310), (340, 535), False, 0),
        (440, (165, 195), (165, 705), True, 0),
        (172, (165, 190), (515, 705), False, 0),
    ],
    "minor-73-ten-of-pentacles": [
        # 3-generation lineage: Venusaur anchoring estate + Ivysaur (left) & Bulbasaur (right)!
        (3, (335, 315), (340, 540), False, 0),
        (2, (195, 195), (190, 700), True, 0),
        (1, (170, 175), (495, 710), False, 0),
    ],
}


def render_one_card(card: dict) -> str:
    s = SS
    img = draw_scenic_backdrop(card)
    accent = hex_rgb(card["palette"][0])
    ix1, iy1, ix2, iy2 = 58 * s, 96 * s, W - 58 * s, H - 150 * s
    ih = iy2 - iy1
    cid = card["id"]

    if cid in STAGE_CHOREOGRAPHY:
        place_cast(img, accent, STAGE_CHOREOGRAPHY[cid])
        draw_fg = ImageDraw.Draw(img, "RGBA")
        if cid == "minor-31-ten-of-wands":
            # Bundle of 10 heavy wooden staffs held across Machamp's 4 straining arms!
            for k in range(10):
                draw_wand_emblem(draw_fg, (355 + (k - 4.5) * 14) * s, (455 + (k % 3) * 12) * s, 390 * s, angle_deg=34)
        elif cid == "minor-67-four-of-pentacles":
            # 4th golden pentacle clutched right against Meowth's chest!
            draw_pentacle_emblem(draw_fg, 340 * s, 545 * s, 98 * s)
    else:
        is_dense_pip = card["arcana"] == "minor" and 5 <= card["number"] <= 10
        box_w = (405 if not is_dense_pip else 365) * s
        box_h = (470 if not is_dense_pip else 415) * s
        # Flip Knight of Swords & Rapidash/Court directionality where forward-right energy fits RWS
        mir = cid in ("minor-33-knight-of-wands", "minor-61-knight-of-swords")
        p_art = stylize_pokemon_tarot(card["pokemonId"], (box_w, box_h), accent, mirror=mir)
        px = W // 2 - p_art.width // 2
        py_center = iy1 + int(ih * (0.52 if card["arcana"] == "major" else 0.50))
        py = max(iy1 + 65 * s, min(iy2 - p_art.height - 22 * s, py_center - p_art.height // 2))
        img.alpha_composite(p_art, (px, py))

    draw_art_nouveau_frame_and_cartouches(img, card)

    downsampled = img.resize((OUT_W, OUT_H), Image.Resampling.LANCZOS)
    final_rgb = apply_paper_texture(downsampled)

    fname = f"{card['index']:02d}-{card['id']}.png"
    out_path = os.path.join(CARDS_DIR, fname)
    final_rgb.save(out_path, "PNG", optimize=True)
    return fname


def build_card_back():
    back = Image.open(CARD_BACK_SRC).convert("RGB")
    back_fitted = ImageOps.fit(back, (OUT_W, OUT_H), method=Image.Resampling.LANCZOS)
    back_fitted.save(CARD_BACK_OUT, "PNG", optimize=True)
    print(f"Saved reversible card back -> {CARD_BACK_OUT} ({OUT_W}x{OUT_H})")


def make_sheet(deck: list[dict], indices: list[int], cols: int, out_name: str):
    rows = (len(indices) + cols - 1) // cols
    tw, th = 270, 405
    sheet = Image.new("RGB", (cols * tw + 24, rows * th + 24), (22, 20, 26))
    for i, idx in enumerate(indices):
        c = deck[idx]
        p = os.path.join(CARDS_DIR, c["imageFile"])
        im = Image.open(p).resize((tw - 10, th - 10), Image.Resampling.LANCZOS)
        sheet.paste(im, (12 + (i % cols) * tw + 5, 12 + (i // cols) * th + 5))
    qp = os.path.join(QA_DIR, out_name)
    sheet.save(qp, "PNG")
    print(f"Saved QA sheet -> {qp}")


def main():
    build_card_back()
    deck = get_full_deck()
    print(f"Rendering {len(deck)} 2x-supersampled Multi-Pokemon & Pose-Matched Tarot cards ({OUT_W}x{OUT_H}) ...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        fnames = list(pool.map(render_one_card, deck))
    for card, fname in zip(deck, fnames):
        card["image"] = f"assets/cards/{fname}"
        card["imageFile"] = fname

    # Sheet 1: 14 Choreographed Major Arcana
    make_sheet(deck, [0, 1, 2, 5, 6, 7, 8, 9, 12, 15, 16, 18, 19, 20], 7, "qa_multi_major_14.png")
    # Sheet 2: 18 Choreographed Minor Arcana (Ensembles & Pose Specialists)
    make_sheet(deck, [25, 26, 27, 28, 31, 37, 38, 39, 40, 41, 43, 45, 47, 53, 54, 55, 56, 65, 66, 67, 68, 69, 73, 75], 6, "qa_multi_minor_24.png")

    js_payload = (
        "// Auto-generated 78-Card Rider-Waite-Smith Pokemon Tarot Deck Manifest\n"
        "window.POKEMON_TAROT_DECK = " + json.dumps(deck, ensure_ascii=False, indent=2) + ";\n"
    )
    with open(JS_DATA_OUT, "w", encoding="utf-8") as f:
        f.write(js_payload)
    print(f"Exported deck data -> {JS_DATA_OUT} ({len(deck)} cards).")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""雪天街屋的暫用圖：從現有的兩間積雪石屋改出三間，放在 assets/map/streets/snow/。

原圖一間把煙畫死在圖裡，一間是有銅頂的觀星小屋，都不能一整排蓋在街上。
  cottage  石屋，去掉煙
  hut      石屋，去掉煙囪和木柴堆
  lodge    觀星小屋，去掉銅頂和星星，露出整片雪屋頂
Codex 的 front-a-snow 等正式圖到了，這三張就可以拿掉。用法：python3 scripts/art/snow-houses.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

MAP = Path(__file__).resolve().parents[2] / 'assets/map'


def load(name): return Image.open(MAP / f'millstone/{name}.webp').convert('RGBA')
def shift(im, dx, dy): out = Image.new('RGBA', im.size); out.paste(im, (dx, dy)); return out


def poly(size, points, blur):
    """邊緣柔化的多邊形遮罩"""
    mask = Image.new('L', (size[0] * 4, size[1] * 4), 0)
    ImageDraw.Draw(mask).polygon([(x * 4, y * 4) for x, y in points], fill=255)
    return mask.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))


def fade(im, keep):
    """只動透明度，邊緣才不會發黑"""
    a = np.array(im); a[..., 3] = (a[..., 3] * keep).astype('uint8'); return Image.fromarray(a)


def wipe(im, mask): return fade(im, 1 - np.array(mask) / 255)
def lay(base, layer, mask): base.alpha_composite(fade(layer, np.array(mask) / 255))
def sky(im, y): a = np.array(im); a[:y, :, 3] = 0; return Image.fromarray(a)


def cottage(): return sky(load('cottage'), 67)


def hut():
    art = cottage(); size = art.size
    base = wipe(art, poly(size, [(186, 0), (250, 0), (250, 160), (238, 143), (186, 112)], .6))
    # 煙囪後面的屋頂：取右坡的雪，沿著坡往左上接
    for dx, dy in [(-46, -34), (-24, -18), (-34, -20), (-12, -8)]:
        lay(base, shift(art, dx, dy), poly(size, [(250 + dx, 140 + dy), (284 + dx, 166 + dy), (284 + dx, 212 + dy), (250 + dx, 190 + dy)], 1.2))
    base = wipe(base, poly(size, [(186, 0), (320, 0), (320, 170), (262, 148), (232, 132), (204, 112), (186, 103)], .8))
    # 木柴堆：牆往下接，再把左邊的草叢和石頭翻過來
    lay(base, shift(art, 0, 54), poly(size, [(200, 274), (292, 274), (292, 330), (200, 330)], 2.5))
    lay(base, art.transpose(Image.FLIP_LEFT_RIGHT), poly(size, [(214, 284), (312, 284), (312, 343), (202, 343), (202, 322)], 1.5))
    return base


def lodge():
    art = load('dome'); size = art.size
    house = wipe(art, poly(size, [(0, 0), (236, 0), (236, 95), (204, 96), (186, 128), (150, 152), (56, 152), (44, 134), (44, 60), (0, 60)], .8))
    house = wipe(house, poly(size, [(236, 0), (325, 0), (325, 90), (268, 90), (258, 94), (236, 94)], .3))
    snow = Image.new('RGBA', size, (206, 210, 220, 255))
    for dx, dy in [(26, -62), (-20, -62), (66, -60), (10, -34), (40, -32), (-12, -32), (4, -12)]:
        lay(snow, shift(art, dx, dy), poly(size, [(24 + dx, 166 + dy), (50 + dx, 152 + dy), (140 + dx, 152 + dy), (140 + dx, 176 + dy), (24 + dx, 182 + dy)], 3))
    roof = fade(snow, np.array(poly(size, [(38, 140), (74, 97), (120, 94), (170, 96), (208, 95), (216, 100), (200, 130), (165, 158), (52, 160)], 1)) / 255)
    roof.alpha_composite(house)
    return sky(roof, 91)


for name, make in [('cottage', cottage), ('hut', hut), ('lodge', lodge)]:
    art = make(); art = art.crop((0, art.getbbox()[1], art.width, art.height)); file = MAP / f'streets/snow/{name}.webp'
    file.parent.mkdir(exist_ok=True); art.save(file, quality=86, method=6); print(name, art.size, file.stat().st_size)

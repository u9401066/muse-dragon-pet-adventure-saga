#!/usr/bin/env python3
"""破屋的暫用圖：從現有的圖改出兩間，放在 assets/map/streets/ruin/。

  a  銀脊的兩層空屋，屋頂和二樓塌了，剩下石牆、門洞和兩根柱子
  b  舊城的矮牆，去掉搬石車，只留左邊那一段牆角
Codex 的正式圖到了，這兩張就可以拿掉。用法：python3 scripts/art/ruins.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

MAP = Path(__file__).resolve().parents[2] / 'assets/map'


def load(name): return Image.open(MAP / f'{name}.webp').convert('RGBA')


def poly(size, points, blur=.5):
    """邊緣柔化的多邊形遮罩"""
    mask = Image.new('L', (size[0] * 4, size[1] * 4), 0)
    ImageDraw.Draw(mask).polygon([(x * 4, y * 4) for x, y in points], fill=255)
    return np.array(mask.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))) / 255


def keep(im, mask):
    a = np.array(im); a[..., 3] = (a[..., 3] * mask).astype('uint8'); return Image.fromarray(a)


def dim(im, k): a = np.array(im).astype(float); a[..., :3] *= k; return Image.fromarray(a.astype('uint8'))


def house():
    art = load('streets/ridge/empty-a'); size = art.size; w, h = size
    # 石牆的頂：高高低低，左邊留得高
    front = keep(art, poly(size, [(0, h), (0, 186), (22, 186), (22, 148), (48, 150), (56, 162), (74, 160), (84, 176), (98, 176), (98, 158), (192, 158), (192, 196), (214, 194), (222, 208), (244, 206), (250, 192), (288, 192), (288, h)]))
    front = keep(front, 1 - poly(size, [(113, 168), (183, 168), (183, 289), (113, 289)]))
    # 門洞裡看得到後面那道牆，暗一點
    wall = keep(art, poly(size, [(24, 262), (24, 158), (98, 158), (98, 262)]))
    back = Image.new('RGBA', size)
    for x in (18, 74, 118): back.alpha_composite(wall, (x, 0))
    back = dim(keep(back, poly(size, [(40, 262), (40, 176), (84, 168), (112, 186), (150, 180), (176, 200), (220, 206), (220, 262)])), .55)
    out = Image.new('RGBA', size)
    out.alpha_composite(back); out.alpha_composite(front)
    fern = load('millstone/fern'); fern.thumbnail((74, 74))
    out.alpha_composite(fern, (104, h - fern.height - 4)); out.alpha_composite(fern.transpose(Image.FLIP_LEFT_RIGHT).resize((54, 41)), (160, h - 45))
    return out.crop((0, 130, w, h))


def corner():
    art = load('old-city/ruin-wall').crop((0, 0, 350, 271)); size = art.size
    art = keep(art, poly(size, [(0, 0), (330, 0), (330, 150), (344, 190), (336, 271), (0, 271)], 1.5))
    box = art.getbbox(); art = art.crop(box)
    return art.resize((round(art.width * .82), round(art.height * .82)), Image.LANCZOS)


if __name__ == '__main__':
    out = MAP / 'streets/ruin'; out.mkdir(exist_ok=True)
    for name, art in (('a', house()), ('b', corner())):
        art.save(out / f'{name}.webp', quality=88, method=6); print(name, art.size)

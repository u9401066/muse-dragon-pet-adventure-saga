#!/usr/bin/env python3
"""破屋的暫用圖：從現有的圖改出三張，放在 assets/map/streets/ruin/。

  a  銀脊的兩層空屋，屋頂和二樓塌了，剩下石牆、門洞和兩根柱子
  b  舊城的矮牆，去掉搬石車，只留左邊那一段牆角
  b-snow  b 的積雪版：綠葉去掉，牆頭和牆腳積雪，給雷痕崖用
Codex 的正式圖到了，這幾張就可以拿掉。用法：python3 scripts/art/ruins.py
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



def snowy(art):
    """綠葉換成枯色，石頭偏冷，朝上的邊蓋一層雪"""
    a = np.array(art).astype(float); rgb, alpha = a[..., :3], a[..., 3] / 255; r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    green = (np.clip(((g - b) / np.maximum(r, 1) - .2) / .12, 0, 1) * np.clip((g / np.maximum(r, 1) - .84) / .06, 0, 1))[..., None]; grey = rgb.mean(axis=2, keepdims=True)
    rgb = rgb * (1 - green) + grey * np.array([1.02, .98, .95]) * green
    rgb = rgb * .72 + rgb.mean(axis=2, keepdims=True) * .28 * np.array([.94, 1.0, 1.1])
    # 往上看幾個像素：上面是空的，這裡就是積得住雪的頂
    h, w = alpha.shape; edge = np.zeros((h, w))
    for n in range(1, 19):
        above = np.zeros((h, w)); above[n:] = alpha[:-n]; edge = np.maximum(edge, (1 - above) * (1 - max(0, n - 9) / 10))
    # 牆腳也堆一點，高低不平
    drift = np.clip((np.arange(h)[:, None] - (h - 26 + 8 * np.sin(np.arange(w) / 19)[None, :] + 4 * np.sin(np.arange(w) / 7)[None, :])) / 7, 0, 1)
    snow = Image.fromarray((np.maximum(edge * .96, drift * .92) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.6))
    k = (np.array(snow) / 255)[..., None]; shade = np.clip(grey / 150, .86, 1.06)
    a[..., :3] = np.clip(rgb * (1 - k) + np.array([226, 231, 240]) * shade * k, 0, 255)
    return Image.fromarray(a.astype('uint8'))


if __name__ == '__main__':
    out = MAP / 'streets/ruin'; out.mkdir(exist_ok=True)
    for name, art in (('a', house()), ('b', corner()), ('b-snow', snowy(corner()))):
        art.save(out / f'{name}.webp', quality=88, method=6); print(name, art.size)

"""試玩頁用的縮圖：只改 dist/game，原圖不動。

試玩頁一版最多 256 MB。圖包裡的插圖與立繪照手機看得到的大小重存一次，正式版不必跑。
uv run -q --no-project --with pillow python scripts/art/slim.py [dist/game] [快取資料夾]
"""
import base64, hashlib, io, json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image

# 圖包開頭 → (最長邊, 畫質)。主人要求維持高品質（2026-12-26）：能不縮就不縮，把 256 MB 用滿。
# 插圖、怪物、地圖都保留原尺寸；只有對話立繪縮到半個畫面高在三倍密度手機上的大小。沒列出來的一律用原圖
FULL = 4096
RULES = {'scene': (FULL, 57), 'face': (760, 74), 'foe': (FULL, 80), 'map': (FULL, 82), 'stations': (FULL, 82), 'trek': (FULL, 82), 'motion': (FULL, 84)}
ALONE = (FULL, 82)


def slim(job):
    raw, side, quality, cache = job
    keep = cache / f'{hashlib.sha256(raw).hexdigest()[:24]}-{side}-{quality}.webp'
    if keep.exists():
        return keep.read_bytes()
    im = Image.open(io.BytesIO(raw))
    if getattr(im, 'is_animated', False):
        return raw
    im.thumbnail((side, side), Image.LANCZOS)
    out = io.BytesIO()
    im.save(out, 'WEBP', quality=quality, method=5)
    best = out.getvalue() if out.tell() < len(raw) * 0.9 else raw
    keep.write_bytes(best)
    return best


def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist/game')
    cache = Path(sys.argv[2] if len(sys.argv) > 2 else 'dist/slim')
    cache.mkdir(parents=True, exist_ok=True)
    before = after = 0
    with ProcessPoolExecutor() as pool:
        for f in sorted((root / 'packs').glob('*.json')):
            rule = RULES.get(f.stem.split('-')[0].split('.')[0])
            if not rule:
                continue
            pack = json.loads(f.read_text('utf-8'))
            names = [k for k, v in pack.items() if k.endswith('.webp') and isinstance(v, str)]
            for k, raw in zip(names, pool.map(slim, [(base64.b64decode(pack[k]), *rule, cache) for k in names])):
                pack[k] = base64.b64encode(raw).decode()
            before += f.stat().st_size
            f.write_text(json.dumps(pack, ensure_ascii=False, separators=(',', ':')), 'utf-8')
            after += f.stat().st_size
        loose = sorted((root / 'img').glob('*.webp'))
        for f, raw in zip(loose, pool.map(slim, [(f.read_bytes(), *ALONE, cache) for f in loose])):
            before += f.stat().st_size
            f.write_bytes(raw)
            after += len(raw)
    total = sum(x.stat().st_size for x in root.rglob('*') if x.is_file())
    print(f'圖 {before / 2**20:.0f} MB → {after / 2**20:.0f} MB，整份 {total / 2**20:.0f} MB（上限 256）')


if __name__ == '__main__':
    main()

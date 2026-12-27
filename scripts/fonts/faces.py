"""其他字型的小份：介面、章名、喚名、古字。照 docs/fonts.md。正文與題目仍是芫荽（subset.py）。

用法：uv run --no-project --with fonttools --with brotli python scripts/fonts/faces.py <放原始字型的資料夾> [只做哪幾種]
資料夾裡要有 Huninn.ttf、Song.ttf（Noto Serif TC 可變字重）、Brush.woff2（正風毛筆粗體）、Runic.ttf、Uncial.ttf、Black.ttf、Seal.ttf（霞鶩篆書）。
下載：Google Fonts 的 huninn、notoseriftc、notosansrunic、uncialantiqua、unifrakturmaguntia
（https://github.com/google/fonts/tree/main/ofl ），正風毛筆 https://github.com/max32002/masafont ，
霞鶩篆書 https://github.com/lxgw/LxgwSeal 。來源與授權見 CREDITS.md，授權全文在 src/ui/fonts/licenses/。新增標題或真名以後要重跑；漏掉的字會退回芫荽。
"""
import json
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.varLib import instancer

SRC, OUT = Path(sys.argv[1]), Path('src/ui/fonts')
TITLES = {'title', 'name', 'zone', 'chapter'}
NAMES = {'inscription', 'words', 'verse'}


def pick(value, keys):
    """JSON 裡指定欄位的字串，全部收集起來"""
    if isinstance(value, dict):
        for k, v in value.items():
            if k in keys and isinstance(v, str):
                yield v
            else:
                yield from pick(v, keys)
    elif isinstance(value, list):
        for v in value:
            yield from pick(v, keys)


data = [json.loads(p.read_text(encoding='utf-8')) for p in sorted(Path('src/content').rglob('*.json'))]
code = ''.join(p.read_text(encoding='utf-8') for p in sorted([*Path('src/ui').rglob('*.ts*'), *Path('src/engine').rglob('*.ts')]))
han = lambda s: set(re.findall(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]', s))
latin = {chr(c) for c in range(32, 127)}
every = set(Path('src/ui/fonts/chars.txt').read_text(encoding='utf-8'))
titles = {c for d in data for s in pick(d, TITLES) for c in s} & every
names = {c for d in data for s in pick(d, NAMES) for c in s} & every
regalia = han(Path('src/engine/regalia.ts').read_text(encoding='utf-8'))
ui = han(code)
names |= regalia
FACES = {
    'round-game': ('Huninn.ttf', every | latin, None),
    'song-game': ('Song.ttf', titles | names | ui | latin, {'wght': 900}),
    'brush-game': ('Brush.woff2', names | han(''.join(p.read_text(encoding='utf-8') for p in Path('src/ui/battle').rglob('*.ts*'))) | latin, None),
    'rune-game': ('Runic.ttf', {chr(c) for c in range(0x16A0, 0x16F9)}, None),
    'seal-game': ('Seal.ttf', names, None),
    'uncial-game': ('Uncial.ttf', latin, None),
    'black-game': ('Black.ttf', latin, None),
}
only = set(sys.argv[2:])
for name, (file, chars, axis) in FACES.items():
    if only and name not in only:
        continue
    options = subset.Options(flavor='woff2', layout_features=['*'], name_IDs=[0, 13, 14])
    font = subset.load_font(str(SRC / file), options)
    sub = subset.Subsetter(options)
    sub.populate(text=''.join(sorted(chars)))
    sub.subset(font)
    if axis:
        font = instancer.instantiateVariableFont(font, axis)
    have = set(map(chr, font.getBestCmap()))
    out = OUT / f'{name}.woff2'
    font.flavor = 'woff2'
    font.save(str(out))
    if name == 'seal-game':
        # 篆書字不齊，程式照這份清單決定哪幾個字有篆書可以看
        (OUT / 'seal.txt').write_text(''.join(sorted(have & names)) + '\n', encoding='utf-8')
    lost = sorted(c for c in chars - have if not c.isspace())
    print(f'{name} {len(have)} 字 {out.stat().st_size // 1024} KB' + (f'，缺 {len(lost)}：{"".join(lost[:40])}' if lost else ''))
# 給 tests/font.smoke.ts 核對真名與標題有沒有漏字
(OUT / 'names.txt').write_text(''.join(sorted(names)) + '\n', encoding='utf-8')
(OUT / 'titles.txt').write_text(''.join(sorted(titles | names)) + '\n', encoding='utf-8')

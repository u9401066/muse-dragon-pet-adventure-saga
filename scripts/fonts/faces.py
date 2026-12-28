"""其他字型的小份：介面、章名、喚名、古字。照 docs/fonts.md。正文與題目仍是芫荽（subset.py）。

用法：uv run --no-project --with fonttools --with brotli python scripts/fonts/faces.py <放原始字型的資料夾> [只做哪幾種]
資料夾裡要有 Huninn.ttf、Song.ttf（Noto Serif TC 可變字重）、Brush.woff2（正風毛筆粗體）、Runic.ttf、Uncial.ttf、Black.ttf、Seal.ttf（霞鶩篆書）、
GoRound.ttf（昭源環方，可變字重）、ChenYu.ttf（辰宇落雁體）、Vibes.ttf、Quint.ttf。
下載：Google Fonts 的 huninn、chirongoroundtc、notoseriftc、notosansrunic、uncialantiqua、unifrakturmaguntia、greatvibes、quintessential
（https://github.com/google/fonts/tree/main/ofl ），正風毛筆 https://github.com/max32002/masafont ，
霞鶩篆書 https://github.com/lxgw/LxgwSeal ，辰宇落雁體 https://github.com/Chenyu-otf/chenyuluoyan_thin 。來源與授權見 CREDITS.md，授權全文在 src/ui/fonts/licenses/。新增標題或真名以後要重跑；漏掉的字會退回芫荽。
重做粉圓（round-game、round-fix）以後，要接著重跑封面小字型（cover.py）。
"""
import json
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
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
# 已經定稿、還沒接進遊戲的失名者：名字和真名的字先備好
data += [json.loads(p.read_text(encoding='utf-8'))['foes'] for p in sorted(Path('docs').glob('foe-new*.json'))]
code = ''.join(p.read_text(encoding='utf-8') for p in sorted([*Path('src/ui').rglob('*.ts*'), *Path('src/engine').rglob('*.ts'), Path('src/content/peak-groups.ts'), Path('src/content/crossings.ts')]))
han = lambda s: set(re.findall(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]', s))
latin = {chr(c) for c in range(32, 127)}
every = set(Path('src/ui/fonts/chars.txt').read_text(encoding='utf-8'))
titles = {c for d in data for s in pick(d, TITLES) for c in s} & every
names = {c for d in data for s in pick(d, NAMES) for c in s} & every
regalia = han(Path('src/engine/regalia.ts').read_text(encoding='utf-8'))
ui = han(code)
# 粉圓的「真」和用到它的字是舊字形，跟課本不同，換成昭源環方的（game.css 用 unicode-range 接起來）
ROUND_FIX = set('真鎮填慎顛嗔滇縝巔癲')
# 粉圓本來就沒有的字（部首「氵、艹」和少見的字）也用昭源環方補，免得同一句話混進手機的字型
ROUND_FIX |= {c for c in every - set(map(chr, TTFont(SRC / 'Huninn.ttf', lazy=True).getBestCmap())) if '\u2e80' <= c <= '\u9fff'}
grade = lambda p: int(m[1]) if (m := re.search(r'(?:ch-g|/[a-z])(\d)', str(p))) else 0
pages, letters = set(), set()
for p in sorted(Path('src/content').rglob('*.json')):
    def walk(v):
        if isinstance(v, dict):
            if isinstance(v.get('text'), str) and 'title' in v and (v.get('type') in ('passage', 'tale') or 'readingId' in v):
                (pages if grade(p) >= 5 else set()).update(v['text'])
                # 署名：最後兩行裡不太長、沒有標點的一行（src/ui/hand.ts）
                for line in v['text'].split('\n'):
                    if re.fullmatch(r'[\u4e00-\u9fff\u3000 ]{1,14}', line.strip(' \u3000')):
                        letters.update(line)
            for x in v.values():
                walk(x)
        elif isinstance(v, list):
            for x in v:
                walk(x)
    walk(json.loads(p.read_text(encoding='utf-8')))
pages |= han(''.join(p.read_text(encoding='utf-8') for p in Path('assets/gentle').glob('*.ts')))  # 安心顯示會把書頁上的幾個詞換掉
names |= regalia | han(Path('src/content/crossings.ts').read_text(encoding='utf-8'))  # 過橋喚名也用毛筆字
FACES = {
    'round-game': ('Huninn.ttf', (every | latin) - ROUND_FIX, None),
    'round-fix': ('GoRound.ttf', ROUND_FIX, {'wght': 470}),
    'song-game': ('Song.ttf', titles | names | ui | latin, {'wght': 900}),
    'song-text': ('Song.ttf', (pages & every) | latin | set('‘’“”—…'), {'wght': 500}),
    'sign-game': ('ChenYu.ttf', (letters & every) | latin, None),
    'vibes-game': ('Vibes.ttf', latin | {'’'}, None),
    'quint-game': ('Quint.ttf', latin | {'’'}, None),
    'brush-game': ('Brush.woff2', names | han(''.join(p.read_text(encoding='utf-8') for p in Path('src/ui/battle').rglob('*.ts*'))) | latin, None),
    'rune-game': ('Runic.ttf', {chr(c) for c in range(0x16A0, 0x16F9)}, None),
    'seal-game': ('Seal.ttf', every, None),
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
        (OUT / 'seal.txt').write_text(''.join(sorted(have & every)) + '\n', encoding='utf-8')
    if name == 'round-fix':
        print('game.css 那一行的 unicode-range 要寫：' + ', '.join(f'U+{ord(c):X}' for c in sorted(have & chars)))
    lost = sorted(c for c in chars - have if not c.isspace())
    print(f'{name} {len(have)} 字 {out.stat().st_size // 1024} KB' + (f'，缺 {len(lost)}：{"".join(lost[:40])}' if lost else ''))
# 給 tests/font.smoke.ts 核對真名與標題有沒有漏字
(OUT / 'names.txt').write_text(''.join(sorted(names)) + '\n', encoding='utf-8')
(OUT / 'pages.txt').write_text(''.join(sorted((pages & every) | latin)) + '\n', encoding='utf-8')
(OUT / 'signs.txt').write_text(''.join(sorted((letters & every) | latin)) + '\n', encoding='utf-8')
(OUT / 'titles.txt').write_text(''.join(sorted(titles | names)) + '\n', encoding='utf-8')

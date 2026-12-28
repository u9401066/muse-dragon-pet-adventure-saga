"""封面小字型：從已經縮好的芫荽和粉圓再拆出封面、開場和各種提示會用到的字，字形和字寬跟整套一樣。

用法：bun run scripts/fonts/cover-text.ts && uv run --no-project --with fonttools --with brotli python scripts/fonts/cover.py
要拆哪些字由 cover-text.ts 決定（src/ui/fonts/cover.txt）。重做 kai-game、round-game 或 round-fix 以後也要重跑：
cover.css 第二行記著是從哪一份拆的，對不上時 tests/cover-font.smoke.ts 會擋。
另外做一份只有空白的字型：整套字型還在路上時，小字型沒有的字先照原來的寬度空著，不拿別的字型代替。
"""
import hashlib
from pathlib import Path

from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

OUT = Path('src/ui/fonts')
want = {ord(c) for c in (OUT / 'cover.txt').read_text(encoding='utf-8') if c != '\n'}
css = ['/* 由 scripts/fonts/cover.py 產生，不要手改。整套字型由 src/ui/typeface.ts 在背後下載。 */']
mark = lambda name: hashlib.sha256((OUT / f'{name}.woff2').read_bytes()).hexdigest()[:16]
css.append('/* 拆自：' + '，'.join(f'{name} {mark(name)}' for name in ['kai-game', 'round-game', 'round-fix']) + ' */')


def spans(codes):
    """連著的字寫成一段"""
    out = []
    for c in sorted(codes):
        if out and c == out[-1][1] + 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return ','.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in out)


fix = set(TTFont(OUT / 'round-fix.woff2').getBestCmap())
for key in ['kai', 'round']:
    options = subset.Options(flavor='woff2', layout_features=['*'], name_IDs=['*'])
    font = subset.load_font(str(OUT / f'{key}-game.woff2'), options)
    have = set(font.getBestCmap())
    codes = want & have
    lost = sorted(want - have - (fix if key == 'round' else set()))
    sub = subset.Subsetter(options)
    sub.populate(unicodes=codes)
    sub.subset(font)
    file = OUT / f'{key}-cover.woff2'
    subset.save_font(font, str(file), options)
    css.append(f"@font-face {{ font-family: '{key.title()} Game'; src: url('./{key}-cover.woff2') format('woff2'); font-display: swap; unicode-range: {spans(codes)}; }}")
    print(f'{file.name} {len(codes)} 字 {file.stat().st_size // 1024} KB' + (f'，缺 {"".join(map(chr, lost))}' if lost else ''))

# 空白字型：整套有、小字型沒有的中文字，全部對到同一個空的字形，寬度一個字。
# 不要改成整個漢字區都做：壓縮比超過一百倍，瀏覽器會當成壞檔不肯用。
codes = sorted({c for key in ['kai', 'round'] for c in TTFont(OUT / f'{key}-game.woff2').getBestCmap()} - want)
codes = [c for c in codes if 0x3000 <= c <= 0x9FFF or 0xFF00 <= c <= 0xFFEF]
pen = TTGlyphPen(None)
pen.moveTo((100, 0))
pen.lineTo((100, 800))
pen.lineTo((900, 800))
pen.closePath()
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(['.notdef', 'blank'])
fb.setupCharacterMap(dict.fromkeys(codes, 'blank'))
fb.setupGlyf({'.notdef': pen.glyph(), 'blank': TTGlyphPen(None).glyph()})
fb.setupHorizontalMetrics({'.notdef': (1000, 100), 'blank': (1000, 0)})
fb.setupHorizontalHeader(ascent=940, descent=-180)
fb.setupNameTable({'familyName': 'Blank Game', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=940, sTypoDescender=-180, usWinAscent=940, usWinDescent=180)
fb.setupPost(keepGlyphNames=False)
fb.font.flavor = 'woff2'
fb.font.save(OUT / 'blank-game.woff2')
css.append(f"@font-face {{ font-family: 'Blank Game'; src: url('./blank-game.woff2') format('woff2'); font-display: block; unicode-range: U+3000-9FFF,U+FF00-FFEF; }}")
print(f'blank-game.woff2 {len(codes)} 字 {(OUT / "blank-game.woff2").stat().st_size} 位元組')
(OUT / 'cover.css').write_text('\n'.join(css) + '\n', encoding='utf-8')

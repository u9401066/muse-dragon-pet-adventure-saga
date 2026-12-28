"""在兩套遊戲字型更新後執行。保留原有授權與字形，只拆出書封和存檔地名。
uv run --no-project --with fonttools --with brotli python scripts/fonts/cover.py
"""
from pathlib import Path
import json
from fontTools import subset
from fontTools.ttLib import TTFont

ui = Path('src/ui')
folder = ui / 'fonts'
text = '　・＋月日版本洛恩王國新遊戲繼續第本讀取存檔選單正在找你的書…準備中全《》暫時不到進度沒有消失，請稍後再試。一次這臺裝置無法啟動畫面換個瀏覽器關掉頁就會重來保存'
for name in ['Outside.tsx', 'game.ts', 'Renewed.tsx', 'version.ts']:
    text += (ui / name).read_text(encoding='utf-8')
for path in Path('src/content/maps').glob('*.json'):
    zone = json.loads(path.read_text(encoding='utf-8'))
    if isinstance(zone, dict):
        text += zone.get('name', '')
chars = set(range(32, 127)) | {ord(c) for c in text if c.isprintable() or c == '　'}
css = ['/* scripts/fonts/cover.py 產生。後寫的同名字型只優先處理書封有的字。 */']
for key in ['kai', 'round']:
    font = TTFont(folder / f'{key}-game.woff2', recalcTimestamp=False)
    codes = sorted(chars.intersection(font.getBestCmap()))
    sub = subset.Subsetter(subset.Options(layout_features=['*'], name_IDs=['*']))
    sub.populate(unicodes=codes)
    sub.subset(font)
    font.save(folder / f'{key}-cover.woff2')
    spans = ','.join(f'U+{c:X}' for c in codes)
    css.append(f"@font-face {{ font-family: '{key.title()} Game'; src: url('./{key}-cover.woff2') format('woff2'); font-display: swap; unicode-range: {spans}; }}")
(folder / 'cover.css').write_text('\n'.join(css)+'\n', encoding='utf-8')

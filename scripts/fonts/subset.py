"""把芫荽縮成遊戲用得到的字（劇本、地圖、介面、題庫、出題程式與知識卡）。新增劇本後要重跑，接著重跑封面小字型（cover.py）。

用法：uv run --no-project --with fonttools --with brotli python scripts/fonts/subset.py <Iansui-Regular.ttf>
芫荽的字形貼近教育部標準字體，孩子看到的「為、真」和課本一致；不要換回舊字形的字型。
字型來源：https://github.com/google/fonts/tree/main/ofl/iansui（OFL 1.1，授權全文 src/ui/fonts/OFL.txt）
"""
import json
import sys
from pathlib import Path

from fontTools import subset

files = [*Path('src/content').rglob('*.json'), *Path('src/content').rglob('*.ts'), *Path('src/ui').rglob('*.ts*'), *Path('src/engine').rglob('*.ts'), *[p for p in Path('assets').rglob('*.ts*') if '/ref/' not in str(p) and '.smoke.' not in p.name],  # 美術夾裡也有給孩子讀的字
         *Path('data/questions').glob('*.json'), *Path('data/knowledge').glob('*.json')]
# 已經定稿、還沒接進遊戲的失名者，字先備好
waiting = ''.join(json.dumps(json.loads(p.read_text(encoding='utf-8'))['foes'], ensure_ascii=False) for p in Path('docs').glob('foe-new*.json'))
chars = {c for t in [waiting, *(f.read_text(encoding='utf-8') for f in files)] for c in t if c.isprintable()} | {chr(c) for c in range(32, 127)}
options = subset.Options(flavor='woff2', layout_features=['*'], name_IDs=[0, 13, 14])
font = subset.load_font(sys.argv[1], options)
sub = subset.Subsetter(options)
sub.populate(text=''.join(sorted(chars)))
sub.subset(font)
out = Path('src/ui/fonts/kai-game.woff2')
subset.save_font(font, str(out), options)
# 想要的字。原字型沒有的也列在這裡，真的有沒有由 tests/font.smoke.ts 打開字型檔看
Path('src/ui/fonts/chars.txt').write_text(''.join(sorted(chars)) + '\n', encoding='utf-8')
lost = sorted(c for c in chars - set(map(chr, font.getBestCmap())) if not c.isspace())
print(f'{len(chars)} 字，{out.stat().st_size // 1024} KB，原字型沒有的 {len(lost)}：{"".join(lost)}')

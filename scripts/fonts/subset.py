"""把霞鶩文楷 TC 縮成遊戲用得到的字（劇本、地圖、介面）。新增劇本後要重跑。

用法：uv run --no-project --with fonttools --with brotli python scripts/fonts/subset.py <LXGWWenKaiTC-Regular.ttf>
字型來源：https://github.com/google/fonts/tree/main/ofl/lxgwwenkaitc（OFL 1.1，授權全文 src/ui/fonts/OFL.txt）
"""
import sys
from pathlib import Path

from fontTools import subset

files = [*Path('src/content').rglob('*.json'), *Path('src/ui').rglob('*.ts*'), Path('src/engine/survey.ts')]
chars = {c for f in files for c in f.read_text(encoding='utf-8') if c.isprintable()} | {chr(c) for c in range(32, 127)}
options = subset.Options(flavor='woff2', layout_features=['*'], name_IDs=[0, 13, 14])
font = subset.load_font(sys.argv[1], options)
sub = subset.Subsetter(options)
sub.populate(text=''.join(sorted(chars)))
sub.subset(font)
out = Path('src/ui/fonts/wenkai-game.woff2')
subset.save_font(font, str(out), options)
print(f'{len(chars)} 字，{out.stat().st_size // 1024} KB')

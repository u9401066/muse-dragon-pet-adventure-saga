#!/usr/bin/env bun
/** 打包試玩版成單一 HTML（圖片、字型、程式全部內嵌）：bun run demo → dist/demo.html */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const out = await Bun.build({
  entrypoints: ['src/ui/main.tsx'], target: 'browser', minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.woff2': 'dataurl' },
  plugins: [{
    name: '圖片內嵌',
    setup(b) {
      b.onLoad({ filter: /\.webp$/ }, ({ path }) => ({ loader: 'js', contents: `export default "data:image/webp;base64,${readFileSync(path).toString('base64')}"` }));
    },
  }],
});
if (!out.success) { console.error(out.logs.join('\n')); process.exit(1); }
const text = async (ext: string) => (await Promise.all(out.outputs.filter((o) => o.path.endsWith(ext)).map((o) => o.text()))).join('\n');
const js = (await text('.js')).replaceAll('</script', '<\\/script');
const css = await text('.css');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/demo.html', `<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>幼龍養成冒險記：石磨鎮試玩</title><meta name="claude:search" content="直拿手機試玩：大地圖走動、石磨鎮任務、閱讀殘卷、限時校銘戰"><style>${css}</style></head>
<body><div id="root"></div><script type="module">${js}</script></body></html>
`);
console.log(`dist/demo.html ${(js.length / 1048576).toFixed(1)} MB（程式＋圖片）`);

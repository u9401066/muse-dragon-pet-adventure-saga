#!/usr/bin/env bun
/**
 * 打包：bun run demo（說明見 docs/packs.md）
 * - dist/game/      分包版：圖片、字型、劇本與題庫各自成檔，走到才下載。正式版用這個
 * - dist/web/       網站版：和分包版一樣，但每張圖都是原檔、各自下載。放一般網站（GitHub Pages）用；`bun run web` 才會產生
 * - dist/demo.html  單一檔案版：全部內嵌。圖多了以後要吃 7 GB 以上的記憶體，只有 `bun run demo single` 才做
 * - dist/server.js  存檔結算與內容，給 Muse space 的 server action 使用（Zod 已包在裡面）
 */
import { basename, relative, resolve } from 'node:path';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { packsOf } from './list-content.ts';
import { artPacks } from './art-packs.ts';
import { arrivalImages } from '../assets/runtime/arrival.ts';
import { GAME } from '../src/ui/game.ts';

process.chdir(resolve(import.meta.dir, '..')); // 從任何目錄執行都找得到字型與圖片
const sha = Bun.spawnSync(['git', 'rev-parse', '--short=7', 'HEAD']).stdout.toString().trim(), dirty = Bun.spawnSync(['git', 'status', '--porcelain', '-uno']).stdout.length > 0;
const now = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).replace(',', '');
/** 建置代號會顯示在遊戲裡（src/ui/version.ts）。有還沒提交的改動時加上「＋」 */
const define = { 'process.env.NODE_ENV': '"production"', __BUILD__: JSON.stringify(`${now}・${sha}${dirty ? '＋' : ''}`) };
const HEAD = `<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${GAME.name}：${GAME.tagline}（試玩版）</title><meta name="claude:search" content="直拿手機試玩：在古地圖上旅行，走進石磨鎮、三燈港、無聲穀窖與雷痕崖，閱讀羊皮信、解開託付、限時喚名戰、照顧小龍">`;
const ok = <T extends { success: boolean; logs: unknown[] }>(r: T): T => { if (!r.success) { console.error(r.logs.join('\n')); process.exit(1); } return r; };
const mb = (n: number) => `${(n / 1048576).toFixed(1)} MB`;
mkdirSync('dist', { recursive: true });

async function single() {
  const out = ok(await Bun.build({
    entrypoints: ['src/ui/main-single.ts'], target: 'browser', minify: true, define, loader: { '.woff2': 'dataurl', '.ttf': 'dataurl', '.mp3': 'dataurl' },
    plugins: [{
      name: '圖片內嵌',
      setup(b) { b.onLoad({ filter: /\.webp$/ }, ({ path }) => ({ loader: 'js', contents: `export default "data:image/webp;base64,${readFileSync(path).toString('base64')}"` })); },
    }],
  }));
  const text = async (ext: string) => (await Promise.all(out.outputs.filter((o) => o.path.endsWith(ext)).map((o) => o.text()))).join('\n');
  const js = (await text('.js')).replaceAll('</script', '<\\/script'), css = await text('.css');
  writeFileSync('dist/demo.html', `${HEAD}<style>${css}</style></head>\n<body><div id="root"></div><script type="module">${js}</script></body></html>\n`);
  return `dist/demo.html ${mb(js.length)}（單一檔案）`;
}
/** 網站版的圖留在原來的資料夾結構裡，網址帶內容指紋，換圖以後瀏覽器會重抓 */
const webUrl = (f: string) => `img/${relative('assets', f)}?v=${Bun.hash(readFileSync(f)).toString(36).slice(0, 7)}`;
async function split(web = false) {
  const dir = web ? 'dist/web' : 'dist/game';
  rmSync(dir, { recursive: true, force: true });
  const art = artPacks(), home = new Map(Object.entries(art).flatMap(([name, files]) => files.map((f) => [f, name] as const)));
  const out = ok(await Bun.build({
    plugins: [{ name: '圖包', setup(b) { b.onLoad({ filter: /\.(webp|mp3)$/ }, ({ path }) => { const name = home.get(path); return name ? { loader: 'js', contents: `export default ${JSON.stringify(web ? webUrl(path) : `pack:${name}/${basename(path)}`)}` } : undefined; }); } }],
    entrypoints: ['src/ui/main-packs.ts'], target: 'browser', minify: true, define: { ...define, __AHEAD__: String(web) }, outdir: dir, publicPath: '',
    loader: { '.woff2': 'file', '.ttf': 'file', '.webp': 'file', '.mp3': 'file' }, splitting: true, naming: { entry: 'game-[hash].[ext]', chunk: 'part-[hash].[ext]', asset: 'img/[name]-[hash].[ext]' },
  }));
  const name = (ext: string) => out.outputs.find((o) => o.path.endsWith(ext) && o.kind !== 'chunk')!.path.split('/').at(-1)!;
  mkdirSync(`${dir}/packs`); licences(dir);
  const packs = Object.entries(packsOf()).map(([id, p]) => { const s = JSON.stringify(p); writeFileSync(`${dir}/packs/${id}.json`, s); return `${id} ${(Buffer.byteLength(s) / 1024).toFixed(0)} KB`; });
  if (web) {
    for (const f of home.keys()) cpSync(f, `${dir}/img/${relative('assets', f)}`);
    // 只送出需要預備的幾張圖，對話仍可依劇本直接取得其他圖片。
    const ahead: Record<string, string[]> = {};
    for (const kind of ['face', 'scene']) for (const [name, files] of Object.entries(art)) { const zone = new RegExp(`^${kind}-(.+)-\\d+$`).exec(name)?.[1]; if (zone && zone !== 'common') (ahead[zone] ??= []).push(...files.map(webUrl)); }
    for (const zone of Object.keys(ahead)) ahead[zone] = arrivalImages(ahead[zone]!);
    writeFileSync(`${dir}/packs/ahead.json`, JSON.stringify(ahead));
    writeFileSync(`${dir}/.nojekyll`, '');
  } else for (const [name, files] of Object.entries(art)) writeFileSync(`${dir}/packs/${name}.json`, JSON.stringify(Object.fromEntries(files.map((f) => [basename(f), readFileSync(f).toString('base64')]))));
  writeFileSync(`${dir}/index.html`, `${HEAD}<link rel="stylesheet" href="${name('.css')}"></head>\n<body><div id="root"><p style="font:18px serif;text-align:center;padding-top:40vh;color:#ecdcb4">翻開書頁……</p></div><script type="module" src="${name('.js')}"></script></body></html>\n`);
  const heavy = (parts: boolean) => out.outputs.filter((o) => /\.(js|css|woff2)$/.test(o.path) && (o.kind === 'chunk') === parts).reduce((n, o) => n + o.size, 0);
  return `${dir}/ 程式與字型 ${mb(heavy(false))}，翻開存檔時再載 ${mb(heavy(true))}，另有圖片 ${out.outputs.filter((o) => o.path.endsWith('.webp')).length} 張、圖包與聲音包 ${Object.keys(art).length} 個\n  ${packs.join('、')}`;
}
/** 用到的程式與字型，授權全文要跟著一起散布 */
function licences(dir: string) {
  const part = (title: string, file: string) => `${'='.repeat(60)}\n${title}\n${'='.repeat(60)}\n${readFileSync(file, 'utf8').trim()}\n`;
  const code = [['React', 'react/LICENSE'], ['React DOM', 'react-dom/LICENSE'], ['Scheduler', 'scheduler/LICENSE'], ['Phaser', 'phaser/LICENSE.md'], ['EventEmitter3', 'eventemitter3/LICENSE'], ['Zod', 'zod/LICENSE']] as const;
  const fonts = readdirSync('src/ui/fonts/licenses').sort();
  writeFileSync(`${dir}/licenses.txt`, [`《${GAME.name}》用到的程式與字型，授權全文如下。其他來源見專案的 CREDITS.md。\n`,
    ...code.map(([n, f]) => part(n, `node_modules/${f}`)), part('字型：芫荽 Iansui', 'src/ui/fonts/OFL.txt'), ...fonts.map((f) => part(`字型：${f.replace('.txt', '')}`, `src/ui/fonts/licenses/${f}`))].join('\n'));
}
async function server() {
  ok(await Bun.build({ entrypoints: ['src/host/server.ts'], target: 'node', outdir: 'dist', naming: 'server.js' }));
  return 'dist/server.js';
}
const what = process.argv[2];
console.log(what === 'web' ? await split(true) : what === 'single' ? await single() : (await Promise.all([split(), server()])).join('\n'));

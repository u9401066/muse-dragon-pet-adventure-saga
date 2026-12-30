#!/usr/bin/env bun
/**
 * 打包：bun run demo（說明見 docs/packs.md）
 * - dist/game/      分包版：圖片、字型、劇本與題庫各自成檔，走到才下載。正式版用這個
 * - dist/web/       網站版：和分包版一樣，但每張圖都是原檔、各自下載。放一般網站（GitHub Pages）用；`bun run web` 才會產生
 * - dist/demo.html  單一檔案版：全部內嵌。圖多了以後要吃 7 GB 以上的記憶體，只有 `bun run demo single` 才做
 * - dist/server.js  存檔結算與內容，給 Muse space 的 server action 使用（Zod 已包在裡面）
 */
import { basename, dirname, relative, resolve } from 'node:path';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { packsOf } from './list-content.ts';
import { artPacks } from './art-packs.ts';
import { bootBody } from './boot.ts';
import { weigh, WEIGHT_FILE } from './weight.ts';
import { arrivalImages } from '../assets/runtime/arrival.ts';
import { GAME } from '../src/ui/game.ts';
import { version } from '../package.json';

process.chdir(resolve(import.meta.dir, '..')); // 從任何目錄執行都找得到字型與圖片
const git = (...args: string[]) => Bun.spawnSync(['git', ...args]).stdout.toString().trim();
// 版號和清單指向同一次提交。開發中仍能打包，但有未提交的遊戲素材時不可當正式版。
const source = git('rev-parse', 'HEAD'), sha = source.slice(0, 7);
const changed = () => {
  const files = Bun.spawnSync(['git','status','--porcelain','--untracked-files=normal','--','src','assets','data','scripts']);
  return !files.success || files.stdout.length > 0 || git('status', '--porcelain', '-uno').length > 0;
};
const dirty = !source || changed();
const now = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).replace(',', '');
/** 建置代號會顯示在遊戲裡（src/ui/version.ts）。有還沒提交的改動時加上「＋」 */
const build = `${now}・${sha}${dirty ? '＋' : ''}`, define = { 'process.env.NODE_ENV': '"production"', __BUILD__: JSON.stringify(build) };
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
/** 樣式裡的字型一律留成獨立的檔，畫面用到才下載。不這樣寫的話，打包工具會把小的那幾種直接塞進樣式檔，人人一打開就先載 */
const fontFiles = (dir: string): Bun.BunPlugin => ({
  name: '字型', setup(b) {
    b.onResolve({ filter: /\.woff2$/ }, ({ path, importer }) => {
      const from = resolve(dirname(importer), path), to = `img/${basename(path, '.woff2')}-${mark(readFileSync(from))}.woff2`;
      cpSync(from, `${dir}/${to}`);
      // 程式自己下載的（typeface.ts）拿到的是網址；樣式裡的照原樣寫成 url()
      return /\.tsx?$/.test(importer) ? { path: to, namespace: 'font-url' } : { path: to, external: true };
    });
    b.onLoad({ filter: /./, namespace: 'font-url' }, ({ path }) => ({ loader: 'js', contents: `export default ${JSON.stringify(path)}` }));
  },
});
/** 內容指紋 */
const mark = (data: string | Uint8Array) => Bun.hash(data).toString(36).slice(0, 7);
/** 網站版的圖留在原來的資料夾結構裡，網址帶內容指紋，換圖以後瀏覽器會重抓 */
const webUrl = (f: string) => `img/${relative('assets', f)}?v=${mark(readFileSync(f))}`;
async function split(web = false) {
  const dir = web ? 'dist/web' : 'dist/game';
  rmSync(dir, { recursive: true, force: true }); mkdirSync(`${dir}/img`, { recursive: true });
  const art = artPacks(), home = new Map(Object.entries(art).flatMap(([name, files]) => files.map((f) => [f, name] as const)));
  const packs: Record<string, string> = Object.fromEntries(Object.entries(packsOf()).map(([id, p]) => [id, JSON.stringify(p)]));
  if (web) {
    // 只送出需要預備的幾張圖，對話仍可依劇本直接取得其他圖片。
    const ahead: Record<string, string[]> = {};
    for (const kind of ['face', 'scene']) for (const [name, files] of Object.entries(art)) { const zone = new RegExp(`^${kind}-(.+)-\\d+$`).exec(name)?.[1]; if (zone && zone !== 'common') (ahead[zone] ??= []).push(...files.map(webUrl)); }
    for (const zone of Object.keys(ahead)) ahead[zone] = arrivalImages(ahead[zone]!);
    packs.ahead = JSON.stringify(ahead);
  }
  /** 檔名帶內容指紋：內容一改就是另一個檔，開著舊頁面的人不會拿到新內容 */
  const named = Object.fromEntries(Object.entries(packs).map(([id, s]) => [id, `${id}-${mark(s)}`]));
  const out = ok(await Bun.build({
    metafile: true,
    plugins: [fontFiles(dir), { name: '圖包', setup(b) { b.onLoad({ filter: /\.(webp|mp3)$/ }, ({ path }) => { const name = home.get(path); return name ? { loader: 'js', contents: `export default ${JSON.stringify(web ? webUrl(path) : `pack:${name}/${basename(path)}`)}` } : undefined; }); } }],
    entrypoints: ['src/ui/main-packs.ts'], target: 'browser', minify: true, define: { ...define, __AHEAD__: String(web), __PACKS__: JSON.stringify(named) }, outdir: dir, publicPath: '',
    loader: { '.ttf': 'file', '.webp': 'file', '.mp3': 'file' }, splitting: true, naming: { entry: 'game-[hash].[ext]', chunk: 'part-[hash].[ext]', asset: 'img/[name]-[hash].[ext]' },
  }));
  // 晚載的包引用的樣式，Bun 會另外寫一份 part-*.css，可是沒有人會去載；能用是因為主樣式裡也有同一份。哪天不是這樣了，要在這裡知道
  const css = out.outputs.filter((o) => o.path.endsWith('.css')), rules = async (o: (typeof css)[number]) => (await o.text()).split('}').map((r) => r.trim());
  const whole = new Set((await Promise.all(css.filter((o) => basename(o.path).startsWith('game-')).map(rules))).flat());
  const lost = (await Promise.all(css.filter((o) => !basename(o.path).startsWith('game-')).map(rules))).flat().filter((r) => !whole.has(r));
  if (lost.length) { console.error(`有 ${lost.length} 條樣式不在主樣式裡，那幾頁會沒有樣子。請在門口檔（像 src/ui/inside-door.tsx）也引用一次：\n${lost.slice(0, 5).join('\n')}`); process.exit(1); }
  const name = (ext: string) => out.outputs.find((o) => o.path.endsWith(ext) && basename(o.path).startsWith('game-'))!.path.split('/').at(-1)!;
  mkdirSync(`${dir}/packs`); licences(dir);
  for (const [id, s] of Object.entries(packs)) writeFileSync(`${dir}/packs/${named[id]!}.json`, s);
  if (web) {
    for (const f of home.keys()) cpSync(f, `${dir}/img/${relative('assets', f)}`);
    writeFileSync(`${dir}/.nojekyll`, '');
    // version.json：開著的頁面看它就知道有沒有換版（src/ui/edition.ts）。release.json：這一版自己的程式、字型與內容，下一次出版時多留一版（publish-web.sh）
    writeFileSync(`${dir}/version.json`, JSON.stringify({ version, build }));
    const own = [...new Bun.Glob('{game,part}-*.{js,css}').scanSync(dir), ...new Bun.Glob('img/*.{woff2,ttf}').scanSync(dir), ...Object.values(named).map((n) => `packs/${n}.json`)].sort();
    if (git('rev-parse', 'HEAD') !== source) throw Error('打包途中換了提交，請重新打包');
    writeFileSync(`${dir}/release.json`, `${JSON.stringify({ version, commit: source, dirty: dirty || changed(), files: own }, null, 1)}\n`);
  } else for (const [name, files] of Object.entries(art)) writeFileSync(`${dir}/packs/${name}.json`, JSON.stringify(Object.fromEntries(files.map((f) => [basename(f), readFileSync(f).toString('base64')]))));
  writeFileSync(`${dir}/index.html`, `${HEAD}</head>\n<body style="margin:0;background:#2a1d12">${bootBody({ css: name('.css'), js: name('.js'), stamp: `版本 ${version}（${build}）` })}</body></html>\n`);
  const weight = weigh(dir, name('.js'), name('.css'), out.metafile);
  if (web) writeFileSync(WEIGHT_FILE, JSON.stringify(weight, null, 1));
  const heavy = (parts: boolean) => out.outputs.filter((o) => /\.(js|css)$/.test(o.path) && (o.kind === 'chunk') === parts).reduce((n, o) => n + o.size, 0);
  return `${dir}/ 程式 ${mb(heavy(false))}，翻開存檔時再載 ${mb(heavy(true))}，另有圖片 ${out.outputs.filter((o) => o.path.endsWith('.webp')).length} 張、圖包與聲音包 ${Object.keys(art).length} 個\n  ${Object.entries(packs).map(([id, s]) => `${id} ${(Buffer.byteLength(s) / 1024).toFixed(0)} KB`).join('、')}\n  ${weight.lines.join('\n  ')}`;
}
/** 用到的程式、字型、題庫與查證用的辭典，授權全文要跟著一起散布 */
function licences(dir: string) {
  const part = (title: string, file: string) => `${'='.repeat(60)}\n${title}\n${'='.repeat(60)}\n${readFileSync(file, 'utf8').trim()}\n`;
  const code = [['React', 'react/LICENSE'], ['React DOM', 'react-dom/LICENSE'], ['Scheduler', 'scheduler/LICENSE'], ['Phaser', 'phaser/LICENSE.md'], ['EventEmitter3', 'eventemitter3/LICENSE'], ['Zod', 'zod/LICENSE']] as const;
  const fonts = readdirSync('src/ui/fonts/licenses').sort();
  /** 沒有標示授權的兩份題庫（classroom-hub、taiwan-exam-bank）沒有全文可以附，狀態寫在 CREDITS.md */
  const data = [['題庫：congcong-school（三年級數學 121 題）', 'congcong-school'], ['查證用：教育部《國語辭典簡編本》使用說明', 'moe-concised-terms'], ['查證用：教育部《重編國語辭典修訂本》使用說明', 'moe-revised-terms'], ['查證用：教育部《國語小字典》使用說明', 'moe-mini-terms'], ['查證用：教育部《成語典》使用說明', 'moe-idioms-terms'], ['創用 CC 姓名標示－禁止改作 3.0 臺灣版', 'cc-by-nd-3.0-tw']] as const;
  writeFileSync(`${dir}/licenses.txt`, [`《${GAME.name}》用到的程式、字型、題庫與辭典，授權全文如下。其他來源見專案的 CREDITS.md。\n`,
    ...code.map(([n, f]) => part(n, `node_modules/${f}`)), part('字型：芫荽 Iansui', 'src/ui/fonts/OFL.txt'), ...fonts.map((f) => part(`字型：${f.replace('.txt', '')}`, `src/ui/fonts/licenses/${f}`)), ...data.map(([n, f]) => part(n, `data/licenses/${f}.txt`))].join('\n'));
}
async function server() {
  ok(await Bun.build({ entrypoints: ['src/host/server.ts'], target: 'node', outdir: 'dist', naming: 'server.js' }));
  return 'dist/server.js';
}
const what = process.argv[2];
console.log(what === 'web' ? await split(true) : what === 'single' ? await single() : (await Promise.all([split(), server()])).join('\n'));

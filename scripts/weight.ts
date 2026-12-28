/** 打開網頁的第一次下載有多大，最大的幾塊是什麼（docs/packs.md「打開要下載多少」）。打包時量，bun run doctor 比 */
import { readFileSync, statSync } from 'node:fs';

export const WEIGHT_FILE = 'dist/weight.json';
const KB = 1024;
/**
 * 不可再變大的上限：首頁＋主程式＋樣式＋封面用到的小字型，照實際送出去的大小（程式和樣式會壓縮）。封面的圖約 1.2 MB 不算在內。
 * 2026-12-28 封面改用小字型，整套等封面好了才在背後抓：從 3760 KB 降到 2047 KB。
 * 超過時先看最大的幾塊，能走到才下載的就拆出去；真的非變大不可，改這個數字並在提交訊息寫原因。不可以拿圖片畫質來換。
 */
export const CEILING = 2200 * KB;

export interface Weight { /** 首頁＋主程式＋樣式＋封面字型，實際送出去的位元組 */ first: number; parts: Record<string, number>; /** 主程式裡最大的幾塊，壓縮前 */ biggest: [name: string, bytes: number][]; /** 封面出現以後，「繼續」能按以前還要再抓的程式 */ next: number; /** 封面用不到、應該另外一包，卻混進主程式的 */ stray?: string[]; lines: string[] }
/** 檔案歸到哪一塊：套件看名字，內容看檔名，其他看資料夾 */
export const blockOf = (file: string): string => /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(file)?.[1] ?? /(src\/content\/[^/]+)/.exec(file)?.[1] ?? /(src\/ui\/art-list\.ts)/.exec(file)?.[1] ?? /((?:src|assets)\/[^/]+)\//.exec(file)?.[1] ?? file;
interface Meta { outputs: Record<string, { inputs: Record<string, { bytesInOutput: number }>; imports?: { path: string; kind: string }[] }> }
const nameOf = (path: string): string => path.split('/').at(-1)!;
/** 一打開就會跟著載的程式：從入口檔順著直接引用走到底。要用到才載的（dynamic-import）不算。共用的部分搬到別的檔，也逃不掉 */
export function chunksFrom(outputs: Meta['outputs'], start: string): Set<string> {
  const byName = new Map(Object.entries(outputs).map(([f, o]) => [nameOf(f), o])), seen = new Set<string>(), left = [nameOf(start)];
  for (let f = left.pop(); f; f = left.pop()) {
    if (seen.has(f)) continue;
    const o = byName.get(f);
    if (!o) continue;
    seen.add(f);
    for (const i of o.imports ?? []) if (i.kind !== 'dynamic-import') left.push(nameOf(i.path));
  }
  return seen;
}
/** 遊戲世界那一包的入口。封面不等它，可是「繼續」要等（src/ui/world-door.ts） */
const WORLD = 'src/ui/world/index.ts';
/** 不可以出現在主程式裡的：遊戲引擎，和翻開書以後才用得到的畫面。離上限還很遠也要擋，不然會不知不覺長回去 */
const APART = /node_modules\/phaser\/|src\/ui\/(Inside|world\/index)\.tsx?$/;

export function weigh(dir: string, js: string, css: string, meta: unknown): Weight {
  const fonts = [...new Bun.Glob('img/{kai-cover,round-cover,round-fix,blank-game}-*.woff2').scanSync(dir)];
  // Bun 會把較小的 WOFF2 直接寫進樣式。那一份已算在壓縮樣式內，只另計外部檔。
  const zipped = (f: string) => Bun.gzipSync(readFileSync(`${dir}/${f}`)).length, sum = (all: Iterable<string>) => [...all].filter((f) => f.endsWith('.js')).reduce((n, f) => n + zipped(f), 0);
  const { outputs } = (typeof meta === 'string' ? JSON.parse(meta) : meta) as Meta;
  const main = chunksFrom(outputs, js), blocks = new Map<string, number>();
  const parts = { 'index.html': zipped('index.html'), 主程式: sum(main), 樣式: zipped(css), 字型: fonts.reduce((n, f) => n + statSync(`${dir}/${f}`).size, 0) };
  const first = Object.values(parts).reduce((n, b) => n + b, 0);
  for (const [f, o] of Object.entries(outputs)) if (main.has(nameOf(f))) for (const [from, { bytesInOutput }] of Object.entries(o.inputs)) blocks.set(blockOf(from), (blocks.get(blockOf(from)) ?? 0) + bytesInOutput);
  const biggest = [...blocks].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const world = Object.entries(outputs).find(([, o]) => Object.keys(o.inputs).some((f) => f.endsWith(WORLD)))?.[0];
  const next = world ? sum([...chunksFrom(outputs, world)].filter((f) => !main.has(f))) : 0;
  const stray = [...new Set(Object.entries(outputs).filter(([f]) => main.has(nameOf(f))).flatMap(([, o]) => Object.keys(o.inputs).filter((f) => APART.test(f)).map(blockOf)))];
  return { first, parts, biggest, next, stray, lines: said({ first, parts, biggest, next }) };
}
const kb = (n: number) => `${Math.round(n / KB)} KB`;
export const said = ({ first, parts, biggest, next }: Pick<Weight, 'first' | 'parts' | 'biggest'> & { next?: number }): string[] => [
  `打開網頁先下載 ${kb(first)}（上限 ${kb(CEILING)}，不含封面的圖）：${Object.entries(parts).map(([n, b]) => `${n} ${kb(b)}`).join('、')}`,
  ...(next ? [`封面出現以後，「繼續」能按以前還要再抓 ${kb(next)}`] : []),
  `主程式最大的幾塊（壓縮前）：${biggest.map(([n, b]) => `${n} ${kb(b)}`).join('、')}`];

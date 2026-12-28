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

export interface Weight { /** 首頁＋主程式＋樣式＋封面字型，實際送出去的位元組 */ first: number; parts: Record<string, number>; /** 主程式裡最大的幾塊，壓縮前 */ biggest: [name: string, bytes: number][]; lines: string[] }
/** 檔案歸到哪一塊：套件看名字，內容看檔名，其他看資料夾 */
export const blockOf = (file: string): string => /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(file)?.[1] ?? /(src\/content\/[^/]+)/.exec(file)?.[1] ?? /(src\/ui\/art-list\.ts)/.exec(file)?.[1] ?? /((?:src|assets)\/[^/]+)\//.exec(file)?.[1] ?? file;
interface Meta { outputs: Record<string, { inputs: Record<string, { bytesInOutput: number }> }> }

export function weigh(dir: string, js: string, css: string, meta: unknown): Weight {
  const fonts = [...new Bun.Glob('img/{kai-cover,round-cover,round-fix,blank-game}-*.woff2').scanSync(dir)];
  // Bun 會把較小的 WOFF2 直接寫進樣式。那一份已算在壓縮樣式內，只另計外部檔。
  const zipped = (f: string) => Bun.gzipSync(readFileSync(`${dir}/${f}`)).length, parts = { 'index.html': zipped('index.html'), 主程式: zipped(js), 樣式: zipped(css), 字型: fonts.reduce((n, f) => n + statSync(`${dir}/${f}`).size, 0) };
  const first = Object.values(parts).reduce((n, b) => n + b, 0), blocks = new Map<string, number>();
  const { outputs } = (typeof meta === 'string' ? JSON.parse(meta) : meta) as Meta;
  const main = Object.entries(outputs).find(([f]) => f.endsWith(js))?.[1].inputs ?? {};
  for (const [f, { bytesInOutput }] of Object.entries(main)) blocks.set(blockOf(f), (blocks.get(blockOf(f)) ?? 0) + bytesInOutput);
  const biggest = [...blocks].sort((a, b) => b[1] - a[1]).slice(0, 8);
  return { first, parts, biggest, lines: said({ first, parts, biggest }) };
}
const kb = (n: number) => `${Math.round(n / KB)} KB`;
export const said = ({ first, parts, biggest }: Pick<Weight, 'first' | 'parts' | 'biggest'>): string[] => [
  `打開網頁先下載 ${kb(first)}（上限 ${kb(CEILING)}，不含封面的圖）：${Object.entries(parts).map(([n, b]) => `${n} ${kb(b)}`).join('、')}`,
  `主程式最大的幾塊（壓縮前）：${biggest.map(([n, b]) => `${n} ${kb(b)}`).join('、')}`];

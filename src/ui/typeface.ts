/**
 * 兩套常用字型怎麼到（docs/packs.md「先用封面那一份」）。打開時只有封面小字型（fonts/cover.css），整套在封面好了以後才抓。
 * phone：小字型也還沒到；或要翻到小字型不夠用的地方，整套卻太久沒來、抓不到。整頁都用手機自己的字型。
 * wait：小字型到了，整套還在路上。小字型沒有的字照原來的寬度空著，不拿別的字型代替。
 * 沒有記號：整套到了。所以一句話裡不會有兩種字型，也不會一直缺字。順序寫在 game.css 的 :root[data-fonts]。
 */
import { mayFetch } from '../../assets/runtime/media.ts';
import { steady } from '../../assets/runtime/steady.ts';
import kai from './fonts/kai-game.woff2';
import round from './fonts/round-game.woff2';

const WHOLE = [['Kai Game', kai], ['Round Game', round]] as const;
/** 小字型有沒有到，看這幾個字。粉圓的「真」另外放在 round-fix.woff2，兩個檔都要到，不然一句話裡會混著手機的字型 */
const SMALL = [['Kai Game', '書'], ['Round Game', '書真']] as const;
/** 別的都備好以後，最多再等整套字型幾毫秒 */
export const WHOLE_WAIT = 8000;
const rest = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
/** 測試和很舊的瀏覽器沒有字型清單，就照 CSS 的順序顯示 */
const page = () => (typeof document !== 'undefined' && document.fonts && typeof FontFace === 'function' ? document : null);

/** wanted：封面好了或翻開過書，整套抓不到就要自己再試；tired：等不到整套，已經翻到字不夠的地方 */
let job: Promise<boolean> | null = null, here = false, bare = true, tired = false, wanted = false;
let arrive = (): void => undefined;
const arrived = new Promise<void>((ok) => { arrive = ok; });
let dressed = (): void => undefined;
/** 封面小字型的事了結了：到了，或確定抓不到。會佔住畫面的備料等它，封面的字才不會晚換 */
export const smallFonts = new Promise<void>((ok) => { dressed = ok; });
const show = (): void => {
  const root = page()?.documentElement;
  if (!root) return;
  if (here) delete root.dataset.fonts; else root.dataset.fonts = bare || tired ? 'phone' : 'wait';
};
/** 網路回來、分頁又打開時，還沒拿到就再抓。省流量、斷線或切到背景時不抓 */
const resume = (): void => { if (wanted && !here && mayFetch()) void wholeFonts(); };

/** 遊戲畫出來以前叫一次。turn：等它好了才抓小字型，先把網路讓給遊戲世界（world-door.ts）。等的時候整頁用手機的字型 */
export function watchFonts(turn: Promise<void> = Promise.resolve()): void {
  const doc = page();
  if (!doc) return dressed();
  show();
  window.addEventListener('online', resume); doc.addEventListener('visibilitychange', resume);
  void turn.then(() => Promise.all(SMALL.map(async ([name, text]) => { if (!(await doc.fonts.load(`16px '${name}'`, text)).length) throw new Error(`沒有 ${name} 的小字型`); })))
    .then(() => { bare = false; show(); }, (e: unknown) => console.warn('封面的字型沒有到', e)).then(dressed);
}

/** 地圖上等著換字的標籤和貼圖 */
const late = new Set<{ alive: () => boolean; redo: () => void }>();
/** 畫布上的字不會跟著換字型。現在不是整套就記下來，整套到了再叫 redo；回傳 false 是不必記。alive：那張圖還在不在 */
export function redoLater(alive: () => boolean, redo: () => void): boolean {
  if (!page()?.documentElement.dataset.fonts) return false;
  for (const one of late) if (!one.alive()) late.delete(one);
  late.add({ alive, redo });
  return true;
}
/** 一次畫一張，中間讓手機喘口氣，走路才不會卡住 */
async function redoAll(): Promise<void> {
  for (const one of late) { late.delete(one); if (one.alive()) { one.redo(); await rest(0); } }
}

const got = new Map<string, Promise<FontFace>>();
/** 一套一套記：其中一套抓不到，再試的時候不必連另一套也重抓 */
const faceOf = (name: string, url: string): Promise<FontFace> => {
  let face = got.get(name);
  if (!face) got.set(name, (face = steady(url, { priority: 'low' }).then(async (file) => new FontFace(name, await file.arrayBuffer()).load()).catch((e: unknown) => { got.delete(name); throw e; })));
  return face;
};
async function fetchAll(doc: Document): Promise<boolean> {
  try {
    const [faces] = await Promise.all([Promise.all(WHOLE.map(([name, url]) => faceOf(name, url))), doc.fonts.load("16px 'Round Game'", '真').catch(() => undefined)]);
    for (const face of faces) doc.fonts.add(face);
    here = true;
  } catch (e) { console.warn('整套字型沒有到，等一下再試', e); job = null; }
  show();
  if (here) { arrive(); void redoAll(); }
  return here;
}
/** 開始抓整套字型；已經在抓就等同一次，上次沒抓到就重抓。不會丟錯，回傳有沒有拿到 */
export const wholeFonts = (): Promise<boolean> => { const doc = page(); wanted = true; return doc ? (job ??= fetchAll(doc)) : Promise.resolve(true); };
/** 封面好了：在背後抓整套字型。現在不能抓、或抓不到，就等網路回來或分頁又打開時再抓；到了才往下走 */
export const fontsBehind = (): Promise<void> => { wanted = true; resume(); return page() ? arrived : Promise.resolve(); };

/** 要翻到小字型不夠用的地方以前等一下。太久或抓不到就先用手機的字型，整套到了再一起換回來 */
export async function fontsReady(ms = WHOLE_WAIT): Promise<void> {
  if (await Promise.race([wholeFonts(), rest(ms).then(() => here)])) return;
  tired = true; show();
}

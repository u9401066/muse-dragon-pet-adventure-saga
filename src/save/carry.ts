/** 把一本存檔變成一段可以複製的文字，貼到別的裝置或網址就能接著玩 */
import { parseSave } from './schema.ts';
import type { SaveData } from './types.ts';

const HEAD = '歸名物語存檔';
const through = async (bytes: Uint8Array<ArrayBuffer>, stream: GenericTransformStream): Promise<Uint8Array<ArrayBuffer>> =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
const to64 = (b: Uint8Array): string => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const from64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
/** 檢查碼：貼的時候少了一截就看得出來 */
const mark = (s: string): string => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

export async function packSave(save: SaveData): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(save));
  const zip = typeof CompressionStream !== 'undefined', body = to64(zip ? await through(raw, new CompressionStream('gzip')) : raw);
  return `【${HEAD}:${zip ? 'z' : 'p'}:${mark(body)}:${body}】`;
}

/** 前後多了別的字、中間被換行都讀得懂；讀不懂時丟出給孩子看的說明 */
export async function unpackSave(text: string): Promise<SaveData> {
  const flat = text.replace(/\s+/g, ''), m = new RegExp(`${HEAD}:([zp]):([0-9a-z]+):([A-Za-z0-9+/=]+)`).exec(flat);
  if (!m) throw new Error('這段文字不是存檔。請回到原來的地方，再複製一次。');
  if (mark(m[3]!) !== m[2]) throw new Error('存檔少了一截。請再複製一次，要從頭到尾整段一起貼上。');
  if (m[1] === 'z' && typeof DecompressionStream === 'undefined') throw new Error('這個瀏覽器太舊，打不開存檔。請換一個瀏覽器。');
  try {
    const bytes = from64(m[3]!);
    return parseSave(JSON.parse(new TextDecoder().decode(m[1] === 'z' ? await through(bytes, new DecompressionStream('gzip')) : bytes)));
  } catch (e) { console.warn('搬來的存檔讀不出來', e); throw new Error('這份存檔打不開。原來那一本還在，沒有受到影響。'); }
}

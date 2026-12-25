/**
 * 圖包與聲音包：分包版把很多小檔合成一包，用到才下載（docs/packs.md）。
 * 打包時網址會寫成「pack:包名/檔名」；其他版本是普通網址，原樣回傳。
 */
const packs = new Map<string, Promise<Record<string, string>>>(), ready = new Map<string, string>();
const TYPE: Record<string, string> = { webp: 'image/webp', mp3: 'audio/mpeg' };

function open(name: string): Promise<Record<string, string>> {
  let job = packs.get(name);
  // 失敗的不留著，下次可以再試
  if (!job) packs.set(name, (job = fetch(`packs/${name}.json`).then((r) => { if (!r.ok) throw new Error(`下載 ${name} 失敗：${r.status}`); return r.json() as Promise<Record<string, string>>; }).catch((e: unknown) => { packs.delete(name); throw e; })));
  return job;
}
/** 已經拿到、或本來就是普通網址時立刻回傳，聲音才能在點擊當下播放 */
export const urlNow = (src: string): string | undefined => (src.startsWith('pack:') ? ready.get(src) : src);
export async function urlOf(src: string): Promise<string> {
  const now = urlNow(src);
  if (now) return now;
  const [name, file] = src.slice(5).split('/') as [string, string], data = (await open(name))[file];
  if (!data) throw new Error(`${name} 裡沒有 ${file}`);
  const url = `data:${TYPE[file.split('.').at(-1)!]};base64,${data}`;
  ready.set(src, url);
  return url;
}

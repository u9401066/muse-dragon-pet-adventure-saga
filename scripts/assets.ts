/**
 * 素材有沒有接上：只讀檔、不改檔，給 bun run doctor 用（docs/audit-assets.md）。
 * 圖本身的清冊（指紋、尺寸、審查、擺位）由 assets/ref/scene-check071/scan.ts 負責，這裡只看它不管的：
 * 程式真的引用了誰、劇本真的叫了誰、誰的名字和臉對不上。
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, relative, resolve } from 'node:path';
import '../src/ui/packs-all.ts';
import { faceOf, PEOPLE, portraitOf } from '../src/ui/art.ts';
import { PORTRAIT, SCENE } from '../src/ui/art-list.ts';
import { avatarOf } from '../src/ui/avatars.ts';
import { nameOf, scripts } from '../src/ui/content.ts';
import { artPacks } from './art-packs.ts';

export const root = resolve(import.meta.dir, '..');
export const MB = 1024 * 1024;
const rel = (f: string) => relative(root, f);
const kinds = { ts: new Bun.Transpiler({ loader: 'ts' }), tsx: new Bun.Transpiler({ loader: 'tsx' }) };

/** 從網站版入口一路跟著 import 與 CSS 走：引用到哪些素材，哪些寫了卻沒有檔案 */
export function wiring(entry = 'src/ui/main-packs.ts'): { used: Set<string>; broken: { from: string; to: string }[] } {
  const used = new Set<string>(), seen = new Set<string>(), broken: { from: string; to: string }[] = [], todo = [resolve(root, entry)];
  while (todo.length) {
    const file = todo.pop()!, ext = extname(file).slice(1);
    if (seen.has(file)) continue;
    seen.add(file);
    const text = readFileSync(file, 'utf-8');
    const links = ext === 'css'
      ? [...text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:url\(\s*|@import\s+)["']?([^"')\s]+)/g)].map((m) => m[1]!).filter((l) => !/^(data:|#|https?:)/.test(l))
      : kinds[ext as 'ts' | 'tsx'].scanImports(text).map((i) => i.path).filter((p) => p.startsWith('.'));
    for (const link of links) {
      const to = resolve(dirname(file), link.split(/[?#]/)[0]!);
      if (!existsSync(to)) broken.push({ from: rel(file), to: rel(to) });
      else if (/\.(tsx?|css)$/.test(to)) todo.push(to);
      else if (!to.endsWith('.json')) used.add(rel(to));
    }
  }
  return { used, broken };
}

/** assets/ref/scene-check071/scan.ts 算好的清冊：每張圖的指紋、大小、尺寸警示、審查狀態。圖的事都問它，這裡不再算一次。它的門口與站位只看任務前後兩種，check-quests 看得更全，所以不重報 */
export interface Image { file: string; sha: string; bytes: number; state: string; alert: string; note: string }
export interface Scan { images: Image[]; /** 內容一模一樣的檔案 */ same: string[][]; /** 審過、檔案卻不見了 */ lost: string[] }
export function scanned(dir: string): Scan {
  const rows = <T>(name: string): T[] => readFileSync(`${dir}/${name}.jsonl`, 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as T);
  const more = new Map(rows<{ file: string; alert: string; note?: string }>('all').map((r) => [r.file, r]));
  const images = [...readFileSync(`${dir}/images.csv`, 'utf-8').matchAll(/^"([^"]+)","([0-9a-f]{64})","(\d+)","([^"]*)"/gm)].filter((m) => m[1]!.startsWith('assets/'))
    .map(([, file, sha, size, state]) => ({ file: file!, sha: sha!, bytes: Number(size), state: state!, alert: more.get(file!)?.alert ?? '', note: more.get(file!)?.note ?? '' }));
  return { images, same: rows<{ paths: string[] }>('duplicates').map((r) => r.paths), lost: rows<string>('missing') };
}
/** 清冊只看檔頭與尺寸，不看聲音，也看不出圖只傳了一半；這兩件在這裡補 */
export function faultOf(file: string, data: Uint8Array): string | undefined {
  const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  if (!b.length) return '是空的檔案';
  if (file.endsWith('.webp') && b.length > 8 && b.toString('latin1', 0, 4) === 'RIFF' && b.readUInt32LE(4) + 8 > b.length) return '只傳了一半';
  if (file.endsWith('.mp3') && b.toString('latin1', 0, 3) !== 'ID3' && !(b[0] === 0xff && (b[1]! & 0xe0) === 0xe0)) return '不是真的 MP3';
  return undefined;
}

/** MANIFEST.md 的登記：檔名 → 指紋 */
export const registered = (text = readFileSync(`${root}/assets/MANIFEST.md`, 'utf-8')): Map<string, string> =>
  new Map([...text.matchAll(/^\| `([^`]+\.\w+)` \|(.*)$/gm)].map((m) => [`assets/${m[1]!}`, /`([0-9a-f]{64})`/.exec(m[2]!)?.[1] ?? '']));


type Raw = (typeof scripts)[number];
const idOf = (s: Raw): string => ('chapterId' in s ? s.chapterId : 'questId' in s ? s.questId : s.taleId);
const folder = (s: Raw): string => ('chapterId' in s ? 'story' : 'questId' in s ? 'quests' : 'roads');
export interface Said { script: string; file: string; node: string; speaker: string; name: string; code: string; expr?: string | undefined }
/** 全部的臺詞：誰說的、畫面上叫什麼名字、用哪一張臉 */
export const speeches = (): Said[] => scripts.flatMap((s) => Object.entries(s.nodes).flatMap(([node, n]) => (n.type === 'line' || n.type === 'testify'
  ? [{ script: idOf(s), file: `src/content/${folder(s)}/${idOf(s)}.json`, node, speaker: n.speaker, name: nameOf(n.speaker, s.cast), code: faceOf(n.speaker, s.cast), expr: 'expr' in n ? n.expr : undefined }] : [])));

/** 畫面上會印出英文代號的說話者。知道中文名字的，連要補哪一行都寫出來 */
export const unnamed = (said: readonly Said[]): (Said & { want: string | undefined })[] => {
  const byCode = new Map(Object.entries(PEOPLE).reverse().map(([name, code]) => [code, name]));
  return said.filter((l) => !/[\u3400-\u9fff]/.test(l.name)).map((l) => ({ ...l, want: byCode.get(l.speaker) }));
};
/** 同一份劇本裡，兩個名字用了同一張臉 */
export const sharedFaces = (said: readonly Said[]): { script: string; file: string; code: string; names: string[] }[] => {
  const seen = new Map<string, { script: string; file: string; code: string; names: Set<string> }>();
  for (const l of said) if (portraitOf(l.code) ?? avatarOf(l.code)) {
    const key = `${l.script}/${l.code}`, e = seen.get(key) ?? { script: l.script, file: l.file, code: l.code, names: new Set<string>() };
    e.names.add(l.name); seen.set(key, e);
  }
  return [...seen.values()].filter((e) => e.names.size > 1).map((e) => ({ ...e, names: [...e.names] }));
};

export interface Idle { file: string; why: string }
/** 已經登記，遊戲裡卻沒有人叫到的圖 */
export function idle(said: readonly Said[], packs = artPacks()): Idle[] {
  const out: Idle[] = [], asked = new Set<string>(), codes = new Set<string>([...Object.values(PEOPLE), ...said.map((l) => l.code), 'sylvie', 'dragon', 'boy']);
  for (const code of codes) { const art = portraitOf(code); if (art) asked.add(art); }
  for (const l of said) { const art = portraitOf(l.code, l.expr); if (art) asked.add(art); }
  for (const [key, art] of Object.entries(PORTRAIT)) if (!asked.has(art)) {
    out.push({ file: rel(art), why: codes.has(key.replace(/-[^-]+$/, '')) ? '這個人沒有一句臺詞用到這種表情' : '沒有名字對到這張臉' });
  }
  const nodes = new Map(scripts.map((s) => [idOf(s), s.nodes as Record<string, unknown>]));
  for (const [key, art] of Object.entries(SCENE)) { const [id, node] = key.split('--') as [string, string]; if (!nodes.get(id)?.[node]) out.push({ file: rel(art), why: '劇本裡沒有這一格了' }); }
  // 沒有任何地區會用的立牌，分包時會落進 map-rest（scripts/art-packs.ts）。大地圖的聚落與菜圃的備用圖另外有人用；側面、背面跟著正面算
  for (const f of packs['map-rest'] ?? []) if (!/\/maps\/depth\/|\/plot-\d\.|-(side|back)\.webp$/.test(f)) out.push({ file: rel(f), why: /\/npc-/.test(f) ? '畫了立牌，這個人只在對話裡出現，沒有站在地圖上' : '沒有地區用到' });
  return out;
}
/** 還沒有臉、對話時先顯示姓名第一個字的人。沒有代號的，就算圖交來了也接不上 */
export const faceless = (said: readonly Said[]): Map<string, { code: string; script: string }> =>
  new Map(said.filter((l) => !portraitOf(l.code) && !avatarOf(l.code)).map((l) => [l.name, { code: l.code, script: l.script }]));

/**
 * 文字合約的規則（docs/text-contract.md）：把故事切成一格一格、算指紋、查登記的設定。只讀檔，不寫檔。
 * 指令在 scripts/proof.ts。src/ 不可以引用這裡和 data/canon、data/proof，所以遊戲下載不會變大。
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { novel } from './novel.ts';

export const root = resolve(import.meta.dir, '..');
type Json = Record<string, unknown>;
const git = (args: string[], input?: string): string => {
  const r = spawnSync('git', args, { cwd: root, input, encoding: 'utf-8', maxBuffer: 1 << 28 });
  if (r.status) throw new Error(`git ${args[0]}：${r.stderr.trim()}`);
  return r.stdout;
};
export { git };

/** 某一版的檔案。ref 是 null 就讀工作資料夾，空字串就讀準備提交的那一份 */
export interface Tree { ref: string | null; read: (file: string) => string | undefined; list: (dir: string) => string[]; /** 一次讀好多個，比一個一個問 git 快 */ warm: (files: readonly string[]) => void }
export function treeOf(ref: string | null): Tree {
  if (ref === null) return {
    ref, warm: () => {},
    read: (f) => (existsSync(`${root}/${f}`) ? readFileSync(`${root}/${f}`, 'utf-8') : undefined),
    list: (d) => (existsSync(`${root}/${d}`) ? readdirSync(`${root}/${d}`).sort().map((f) => `${d}/${f}`) : []),
  };
  const kept = new Map<string, string | undefined>(), dirs = new Map<string, string[]>();
  const warm = (files: readonly string[]): void => {
    const want = [...new Set(files)].filter((f) => !kept.has(f));
    if (!want.length) return;
    const r = spawnSync('git', ['cat-file', '--batch'], { cwd: root, input: want.map((f) => `${ref}:${f}\n`).join(''), maxBuffer: 1 << 28 }), out = r.stdout;
    let at = 0;
    for (const f of want) {
      const end = out.indexOf(10, at), head = out.toString('utf-8', at, end), size = / blob (\d+)$/.exec(head)?.[1];
      at = end + 1;
      if (size === undefined) { kept.set(f, undefined); continue; }
      kept.set(f, out.toString('utf-8', at, at + Number(size))); at += Number(size) + 1;
    }
  };
  return {
    ref, warm,
    read: (f) => { warm([f]); return kept.get(f); },
    list: (d) => { if (!dirs.has(d)) dirs.set(d, git(ref ? ['ls-tree', '--name-only', '-z', ref, `${d}/`] : ['ls-files', '-z', '--', `${d}/`]).split('\0').filter((f) => f && !f.slice(d.length + 1).includes('/')).sort()); return dirs.get(d)!; },
  };
}

// ── 一節有哪些格 ──────────────────────────────────────────
/** 不是給人讀的欄位：代號、去向、畫面。對質題的 evidence 有兩種：一句話指的是證物代號，一整排才是證物，上面的字孩子讀得到 */
const CODES = new Set(['type', 'id', 'next', 'then', 'else', 'if', 'scene', 'expr', 'hand', 'ink', 'show', 'mark', 'keep', 'foe', 'flag', 'kind', 'level', 'share', 'sprite', 'object', 'at', 'until', 'room', 'when', 'endingId', 'page', 'road', 'speaker', 'cols', 'table', 'effects', 'rewards', 'from', 'trail', 'ending']);
/** 換了也不必重讀的欄位：表情、背景、擺放、字體 */
const LOOKS = new Set(['expr', 'scene', 'hand', 'show', 'sprite', 'at', 'room', 'when', 'object', 'trail', 'page']);
/** 讀者看得到的字：[欄位, 內容] */
export function wordsIn(x: unknown, path = ''): [string, string][] {
  if (typeof x === 'string') return x.trim() ? [[path, x]] : [];
  if (Array.isArray(x)) return x.flatMap((v, i) => wordsIn(v, `${path}${path ? '.' : ''}${i + 1}`));
  if (x && typeof x === 'object') return Object.entries(x).flatMap(([k, v]) => (CODES.has(k) || k === 'evidence' && typeof v === 'string' ? [] : wordsIn(v, path ? `${path}.${k}` : k)));
  return [];
}
/** 固定寫法：欄位排好，拿掉換了也不必重讀的；獎勵只留旗標，因為旗標會決定後面走哪一段 */
function plain(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(plain);
  if (!x || typeof x !== 'object') return x;
  return Object.fromEntries(Object.entries(x).filter(([k]) => !LOOKS.has(k)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, k === 'effects' || k === 'rewards' ? (v as Json[]).filter((e) => e.kind === 'flag').map((e) => e.flag) : plain(v)]));
}
const sha = (s: string, n: number) => createHash('sha256').update(s).digest('hex').slice(0, n);
export const printOf = (value: unknown): string => sha(JSON.stringify(plain(value)), 6);

type Node = Json & { type: string };
/** 一節：一份劇本，加上只跟著它的旁白與線索 */
export interface Section { id: string; title: string; file: string; nodes: Record<string, Node>; /** 格子 → 內容。節點用自己的代號，其他用中文名稱 */ cells: Map<string, unknown>; /** 每一幕從哪一格開始、停在哪一格 */ starts: { at: string; until?: string }[] }
/** 整節的指紋：哪一格變了都會變 */
export const wholeOf = (s: Section): string => sha([...s.cells].map(([k, v]) => `${k}\t${printOf(v)}`).join('\n'), 12);

const parse = <T = Json>(t: Tree, f: string): T | undefined => { const s = t.read(f); if (s === undefined) return undefined; try { return JSON.parse(s) as T; } catch (e) { throw new Error(`${f} 不是正確的 JSON：${(e as Error).message}`); } };
const DIRS = ['story', 'quests', 'roads'] as const;
const GRADES = [3, 4, 5, 6, 7] as const;
interface Thread { id: string; title: string; ask: string; pieces: { from: string; text: string }[]; answer?: { from: string; text: string } }
interface Beat { at: string; until?: string; objective: string; trail?: { others?: { note: string }[] } }
interface Around { turns: Map<string, unknown>; acts: Map<string, Record<string, string>>; clues: Map<string, Json>; beats: Map<string, Beat[]>; /** 地圖代號 → 那裡的主線章 */ zones: Map<string, string> }
const around = new WeakMap<Tree, Around>();
/** 旁白、線索、電子小說的走法，以及每一章在地圖上的幾步 */
function aroundOf(t: Tree): Around {
  const had = around.get(t);
  if (had) return had;
  const maps = t.list('src/content/maps').filter((f) => f.endsWith('.json')), kin = GRADES.flatMap((g) => [`src/content/narration/g${g}.json`, `src/content/clues/g${g}.json`]);
  t.warm([...maps, ...kin, 'src/content/novel.json']);
  const a: Around = { turns: new Map(), acts: new Map(), clues: new Map(), beats: new Map(), zones: new Map() };
  for (const v of parse<{ main: unknown[]; side: unknown[] }[]>(t, 'src/content/novel.json') ?? []) for (const s of [...v.main, ...v.side] as { leaves: { id: string; ending: string; turns: string[] }[] }[]) for (const l of s.leaves) a.turns.set(l.id, [l.ending, ...l.turns]);
  for (const g of GRADES) for (const [id, act] of Object.entries(parse<{ acts: Record<string, Record<string, string>> }>(t, `src/content/narration/g${g}.json`)?.acts ?? {})) a.acts.set(id, act);
  for (const th of threadsOf(t)) {
    const put = (from: string, key: string, text: string) => { const c = a.clues.get(from) ?? {}; c[key] = text; a.clues.set(from, c); };
    th.pieces.forEach((p, i) => put(p.from, th.id, i ? p.text : `${th.title}　${th.ask}　${p.text}`));
    if (th.answer) put(th.answer.from, `${th.id} 的答案`, th.answer.text);
  }
  for (const f of maps) { const z = parse<{ id: string; story?: string; beats?: Beat[] }>(t, f); if (z?.story) { a.beats.set(z.story, z.beats ?? []); a.zones.set(z.id, z.story); } }
  around.set(t, a);
  return a;
}
export const threadsOf = (t: Tree): Thread[] => GRADES.flatMap((g) => parse<{ threads: Thread[] }>(t, `src/content/clues/g${g}.json`)?.threads ?? []);

export function sectionOf(t: Tree, id: string): Section | undefined {
  for (const d of DIRS) { const f = `src/content/${d}/${id}.json`; if (t.read(f) !== undefined) return cut(t, f); }
  return undefined;
}
function cut(t: Tree, file: string): Section | undefined {
  const s = parse(t, file)!, id = (s.chapterId ?? s.questId ?? s.taleId) as string, a = aroundOf(t), nodes = s.nodes as Record<string, Node>;
  if (s.status !== 'published') return undefined;
  const beats = (s.beats ?? a.beats.get(id) ?? []) as Beat[], cells = new Map<string, unknown>();
  const put = (k: string, v: unknown) => { if (v !== undefined) cells.set(k, v); };
  put('篇名', [s.title, s.cast ?? {}]);
  put('委託', s.note && { note: s.note, giver: s.giver });
  put('走法', a.turns.get(id));
  put('旁白', a.acts.get(id));
  put('線索', a.clues.get(id));
  beats.forEach((b, i) => put(`第${i + 1}步`, { goal: b.objective, begin: b.at, stop: b.until ?? '', ...(b.trail?.others?.length ? { tracks: b.trail.others.map((o) => o.note) } : {}) }));
  for (const [k, n] of Object.entries(nodes)) put(k, n);
  for (const o of (s.adds ?? []) as Json[]) put(`擺出:${o.id as string}`, { name: o.name, talk: o.talk, ...(o.later ? { later: o.later } : {}) });
  for (const [i, c] of ((s.changes ?? []) as Json[]).entries()) put(`後來${i + 1}`, { ending: c.ending, talk: c.talk });
  put('想起來的人', s.remembers);
  put('小註', s.remark && { title: (s.remark as Json).title, text: (s.remark as Json).text, sketch: (s.remark as Json).sketch });
  return { id, title: s.title as string, file, nodes, cells, starts: beats };
}
/** 已出版的每一節 */
export function sectionsOf(t: Tree): Map<string, Section> {
  const files = DIRS.flatMap((d) => t.list(`src/content/${d}`).filter((f) => f.endsWith('.json')));
  t.warm(files);
  return new Map(files.flatMap((f) => { const s = cut(t, f); return s ? [[s.id, s] as const] : []; }));
}

// ── 先後 ──────────────────────────────────────────────────
/** 照電子小說的先後；支線排在最早能走到的時候。只算工作資料夾這一版，約 0.4 秒 */
let order: Map<string, { at: number; chapter: string }> | undefined;
export function readingOrder(): Map<string, { at: number; chapter: string }> {
  if (!order) { const o = new Map<string, { at: number; chapter: string }>(); novel((s) => o.set(s.leaf.id, { at: o.size, chapter: s.title + (s.kind === 'main' ? '' : '的支線') })); order = o; }
  return order;
}
export const nextOf = (n: Node): { to: string; by: string }[] => n.type === 'choice' ? (n.options as { text: string; next: string }[]).map((o) => ({ to: o.next, by: `選「${o.text}」` }))
  : n.type === 'branch' ? [{ to: n.then as string, by: `有 ${(n.if as { flag: string }).flag}` }, { to: n.else as string, by: `沒有 ${(n.if as { flag: string }).flag}` }] : n.next ? [{ to: n.next as string, by: '' }] : [];
export function waysInto(s: Section): Map<string, { from: string; by: string }[]> {
  const into = new Map<string, { from: string; by: string }[]>();
  const add = (to: string, from: string, by: string) => { const l = into.get(to) ?? []; l.push({ from, by }); into.set(to, l); };
  for (const [id, n] of Object.entries(s.nodes)) for (const { to, by } of nextOf(n)) add(to, id, by);
  s.starts.forEach((b, i) => { const n = s.starts[i + 1]; if (n && b.until && b.until !== n.at) add(n.at, b.until, ''); });
  return into;
}
/** 還走得到 node 的每一格，都算在它前面 */
function before(s: Section, node: string): Set<string> {
  const into = waysInto(s), seen = new Set<string>(), todo = [node];
  while (todo.length) for (const { from } of into.get(todo.pop()!) ?? []) if (!seen.has(from)) { seen.add(from); todo.push(from); }
  seen.delete(node);
  return seen;
}

// ── 登記的設定 ────────────────────────────────────────────
/** 校閱章裡「這一格 對 那一格」的紀錄，只留代號，本節的格補上劇本名 */
export function sawOf(t: Tree): { a: string; b: string; reader: string; day: string }[] {
  const files = t.list('data/proof').filter((f) => f.endsWith('.tsv') && !f.endsWith('/baseline.tsv'));
  t.warm(files);
  return files.flatMap((f) => { const id = f.slice(f.lastIndexOf('/') + 1, -4), full = (x: string) => (/[/:]/.test(x) ? x : `${id}/${x}`); return (t.read(f) ?? '').split('\n').filter((l) => l.startsWith('# 讀\t')).flatMap((l) => { const [, day, reader, , , saw] = l.split('\t') as string[]; return (saw ?? '').split(/[；;]/).map((p) => p.split('對').map((x) => x.trim())).filter((p) => p.length === 2 && p[0] && p[1]).map(([a, b]) => ({ a: full(a!), b: full(b!), reader: reader!, day: day! })); }); });
}
/** 位置：「劇本/節點」「旁白:幕」「線索:代號」，或檔案路徑 */
export interface Fact {
  id: string; say: string; /** 已經知道、還沒改好的地方：對不上的格子，或要主人決定的事 */ todo?: string; steps?: [at: string, knows: string][]; cites: [at: string, words: string][];
  hide?: { word: string; until: string; but?: [at: string, why: string][] }[];
  /** 這個詞只准印在這一格，例如玩家的名字 */
  only?: [word: string, at: string][];
  /** 最近一次把每一處都對照過的紀錄，由 bun run proof fact <代號> --ok 寫 */
  seen?: { mark: string; day: string; by: string; saw: string };
}
/** 比對時不看標點和空白，改標點不會被擋 */
export const bare = (s: string): string => s.replace(/[\s\p{P}\p{S}]/gu, '');
export const markOf = (f: Fact): string => sha(JSON.stringify([f.say, f.cites]), 8);
export const factsOf = (t: Tree): Fact[] => { const files = t.list('data/canon').filter((f) => f.endsWith('.json')); t.warm(files); return files.map((f) => parse<Fact>(t, f)!); };
export const factText = (f: Fact): string => { const row = (x: unknown) => JSON.stringify(x).replace(/^\["/, '["').replace(/","/g, '", "'), list = (k: string, v: readonly unknown[] | undefined) => (v?.length ? [`  "${k}": [\n${v.map((x) => `    ${row(x)}`).join(',\n')}\n  ]`] : []);
  return `{\n${[`  "id": ${JSON.stringify(f.id)}`, `  "say": ${JSON.stringify(f.say)}`, ...(f.todo ? [`  "todo": ${JSON.stringify(f.todo)}`] : []), ...list('steps', f.steps), ...list('cites', f.cites), ...list('hide', f.hide), ...list('only', f.only), ...(f.seen ? [`  "seen": ${JSON.stringify(f.seen)}`] : [])].join(',\n')}\n}\n`; };

/** 那個位置寫了什麼；找不到回 undefined */
export function textAt(t: Tree, at: string): string | undefined {
  const [kind, id] = at.split(/:(.*)/s) as [string, string?];
  if (id !== undefined && kind === '旁白') { const a = aroundOf(t).acts.get(id); return a && Object.values(a).join('\n'); }
  if (id !== undefined && kind === '線索') { const c = threadsOf(t).find((x) => x.id === id); return c && [c.title, c.ask, ...c.pieces.map((p) => p.text), c.answer?.text ?? ''].join('\n'); }
  if (/\.(md|json|ts|tsx|tsv)$/.test(at)) return t.read(at);
  // 一個檔裡的某一筆：src/content/goods/g7-2.json#last-jar-button
  const [, file] = /^(.+\.json)#/.exec(at) ?? [];
  if (file) { const hit = [...rows(parse<unknown>(t, file), file)].filter((r) => r.at === at); return hit.length ? hit.map((r) => r.text).join('\n') : undefined; }
  const cutAt = at.indexOf('/'), s = sectionOf(t, at.slice(0, cutAt)), cell = s?.cells.get(at.slice(cutAt + 1));
  return cell === undefined ? undefined : wordsIn(cell).map(([, w]) => w).join('\n');
}
/** 登記的位置在哪個檔案 */
const fileOf = (place: string, at = place.replace(/^(.+\.json)#.*/, '$1')): RegExp => at.startsWith('旁白:') ? /^src\/content\/narration\// : at.startsWith('線索:') ? /^src\/content\/clues\// : /\.(md|json|ts|tsx|tsv)$/.test(at) ? new RegExp(`^${at.replace(/[.]/g, '\\.')}$`) : new RegExp(`^src/content/(story|quests|roads)/${at.split('/')[0]!}\\.json$`);

/** 孩子讀到的每一句話，和它的先後。旁白的前情算在那一幕之前，摘要與線索算在走完之後 */
function* spokenIn(t: Tree, sections: ReadonlyMap<string, Section>, notes: boolean): Generator<{ at: string; act: string; node?: string; early: boolean; text: string }> {
  for (const s of sections.values()) for (const [k, v] of s.cells) if (k !== '走法' && k !== '旁白' && k !== '線索') {
    const node = k in s.nodes ? k : undefined;
    yield { at: `${s.id}/${k}`, act: s.id, ...(node ? { node } : {}), early: !node && !k.startsWith('後來') && k !== '小註' && k !== '想起來的人', text: wordsIn(v).map(([, w]) => w).join('\n') };
  }
  if (!notes) return;
  for (const [id, a] of aroundOf(t).acts) { yield { at: `旁白:${id}`, act: id, early: true, text: a.before ?? '' }; yield { at: `旁白:${id}`, act: id, early: false, text: `${a.after}\n${a.still}` }; }
  for (const c of threadsOf(t)) { for (const [i, p] of c.pieces.entries()) yield { at: `線索:${c.id}`, act: p.from, early: false, text: i ? p.text : `${c.title}\n${c.ask}\n${p.text}` }; if (c.answer) yield { at: `線索:${c.id}`, act: c.answer.from, early: false, text: c.answer.text }; }
}
/** 說得太早的詞。sections 給幾節就看幾節；notes：旁白和線索要不要看 */
export function tooEarly(t: Tree, facts: readonly Fact[], sections: ReadonlyMap<string, Section>, notes = true): string[] {
  const rules = facts.flatMap((f) => (f.hide ?? []).map((h) => ({ ...h, id: f.id }))), out: string[] = [], said = [...spokenIn(t, sections, notes)];
  for (const h of rules) {
    const found = said.filter((x) => x.text.includes(h.word));
    if (!found.length) continue;
    const [act, node] = h.until.split('/') as [string, string], when = readingOrder(), limit = when.get(act)?.at;
    if (limit === undefined) continue; // 位置寫錯，由 factFaults 說
    let ahead: Set<string> | undefined;
    for (const x of found) {
      const at = when.get(x.act)?.at;
      if (at === undefined || at > limit || h.but?.some(([b]) => b === x.at)) continue;
      if (at === limit && !(x.node ? (ahead ??= before(sectionOf(t, act)!, node)).has(x.node) : x.early)) continue;
      out.push(`${x.at} 太早說出「${h.word}」，要到 ${h.until} 才可以（設定 ${h.id}）。真的要例外，在 data/canon/${h.id}.json 的 but 寫位置和理由`);
    }
  }
  for (const f of facts) for (const [word, at] of f.only ?? []) for (const x of said) if (x.at !== at && x.text.includes(word)) out.push(`${x.at} 出現「${word}」，這個詞整本書只准印在 ${at}（設定 ${f.id}）`);
  return out;
}

// ── 劇本以外、孩子也讀得到的字 ────────────────────────────
const OTHERS = ['maps', 'folk', 'traces', 'ponder', 'heard', 'readings', 'goods', ''].map((d) => `src/content${d && '/'}${d}`);
/** 自動產生的不看 */
const isOther = (f: string): boolean => f.endsWith('.json') && OTHERS.includes(f.slice(0, f.lastIndexOf('/'))) && !/\/(novel|plan)\.json$/.test(f);
export const othersOf = (t: Tree): string[] => OTHERS.flatMap((d) => t.list(d).filter(isOther));
/** 這一欄自己的字，幾層清單都算；裡面還有欄位的，另外算一筆 */
const strings = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : []);
/** 一個檔裡的每一筆字；有代號的寫代號。up 是包在外面的那幾層，看得出要走到哪裡才讀得到 */
export function* rows(x: unknown, at: string, up: readonly Json[] = []): Generator<{ at: string; own: Json; up: readonly Json[]; text: string }> {
  if (Array.isArray(x)) { for (const v of x) yield* rows(v, at, up); return; }
  if (!x || typeof x !== 'object') return;
  const own = x as Json, here = typeof own.id === 'string' ? `${at.split('#')[0]}#${own.id}` : at, all = [...up, own];
  // from 和 until 多半是代號；〈真的有這種事〉的 from 是來源的名字，天氣核對表的 until 寫到故事的哪裡為止，都有中文字
  const said = Object.entries(own).flatMap(([k, v]) => wordsIn({ [k === 'from' || k === 'until' ? 'source' : k]: strings(v) }).map(([, w]) => w)).filter((w) => /\p{Script=Han}|^["“]?[A-Z].*[a-z]/u.test(w));
  if (said.length) yield { at: here, own, up: all, text: said.join('\n') };
  for (const v of Object.values(own)) if (v && typeof v === 'object') yield* rows(v, here, all);
}
/** 代號上的年級；序章算三年級 */
export const gradeOf = (id: string): number | undefined => { const g = /(?:^|\/|ch-)[a-z]?(\d)(?=[-.]|$)/.exec(id)?.[1]; return g === undefined ? undefined : Number(g) || 3; };
/** 要走到哪裡才讀得到這一筆：地圖的主線章、走完哪一幕、寫明的年級或檔名的年級，取最晚的 */
function openedAt(t: Tree, file: string, up: readonly Json[]): { grade: number | undefined; at: number | undefined } {
  const zones = aroundOf(t).zones, when = readingOrder(), acts: [id: string, done: boolean][] = [];
  let grade = gradeOf(file), gates: string[] | undefined;
  for (const o of up) {
    if (Array.isArray(o.gates)) gates = o.gates as string[];
    if (typeof o.visit === 'number' && gates) acts.push([gates[o.visit]!, true]);
    for (const k of ['from', 'after', 'needs', 'quest', 'at']) for (const v of [o[k]].flat()) if (typeof v === 'string') acts.push([v.replace(/^done:/, '').split(/[:/]/)[0]!, true]);
    for (const v of [o.story, typeof o.zone === 'string' ? zones.get(o.zone) : undefined]) if (typeof v === 'string') acts.push([v, false]);
    for (const v of [o.grade, o.level]) if (typeof v === 'number') grade = Math.max(grade ?? 0, v);
  }
  const known = acts.filter(([id]) => when.has(id));
  for (const [id] of known) grade = Math.max(grade ?? 0, gradeOf(id) ?? 0);
  return { grade, at: known.length ? Math.max(...known.map(([id, done]) => when.get(id)!.at * 2 + (done ? 1 : 0))) : undefined };
}
/** 地圖、問候、遺跡、想一想、閒聊、商品……只照年級粗查：低年級的地方出現高年級才能說的詞要擋，同一個年級的列出來給人看 */
export function tooEarlyOutside(t: Tree, facts: readonly Fact[], files: readonly string[]): { bad: string[]; look: string[] } {
  const bad: string[] = [], look: string[] = [], hides = facts.flatMap((f) => (f.hide ?? []).map((h) => ({ ...h, id: f.id })));
  t.warm(files);
  for (const file of files) for (const r of rows(parse<unknown>(t, file), file.replace('src/content/', ''))) {
    for (const f of facts) for (const [word, at] of f.only ?? []) if (r.text.includes(word)) bad.push(`${r.at} 出現「${word}」，這個詞整本書只准印在 ${at}（設定 ${f.id}）`);
    for (const h of hides) if (r.text.includes(h.word) && !h.but?.some(([b]) => b === file || b === `src/content/${r.at}`)) {
      const act = h.until.split('/')[0]!, limit = readingOrder().get(act)?.at, late = gradeOf(act), here = openedAt(t, file, r.up);
      if (limit === undefined || late === undefined || (here.at === undefined ? here.grade !== undefined && here.grade > late : here.at > limit * 2)) continue;
      if (here.grade !== undefined && here.grade < late) bad.push(`${r.at} 太早說出「${h.word}」，要到 ${h.until} 才可以（設定 ${h.id}）。真的要例外，在 data/canon/${h.id}.json 的 but 寫 ${file} 和理由`);
      else look.push(`${r.at} 有「${h.word}」，要確定孩子讀到時已經過了 ${h.until}（設定 ${h.id}）`);
    }
  }
  return { bad, look };
}
/** 登記檔寫錯，或登記過的原句不在那一格了 */
export function factFaults(t: Tree, facts: readonly Fact[], changed?: ReadonlySet<string>): string[] {
  const out: string[] = [], touched = (at: string) => { if (!changed) return true; const re = fileOf(at); return [...changed].some((f) => re.test(f)); };
  for (const f of facts) {
    const file = `data/canon/${f.id}.json`, own = !changed || changed.has(file), bad = (s: string) => out.push(`${file}：${s}`);
    if (own) {
      if (!f.say?.trim() || !Array.isArray(f.cites) || f.cites.length < 2) { bad('要有 say，cites 至少兩處；只有一處的話，沒有東西可以對照'); continue; }
      if (t.read(file) !== factText(f)) bad(`排法不對，執行 bun run proof fact ${f.id} --tidy`);
      for (const at of [...(f.steps ?? []).map(([a]) => a), ...(f.hide ?? []).flatMap((h) => [h.until, ...(h.but ?? []).map(([a]) => a)]), ...(f.only ?? []).map(([, a]) => a)]) if (textAt(t, at) === undefined) bad(`找不到 ${at}`);
      for (const [at, w] of f.cites) if (bare(w).length < 2 || w.length > 40) bad(`${at} 的原句要 2 到 40 個字：${w}`);
    }
    const lost = f.cites.filter(([at]) => own || touched(at)).filter(([at, w]) => !bare(textAt(t, at) ?? '').includes(bare(w)));
    if (!lost.length) continue;
    const rest = f.cites.filter((c) => !lost.includes(c));
    out.push([`設定「${f.id}」：${f.say}`, ...lost.map(([at, w]) => `     ${at} ${textAt(t, at) === undefined ? '這一格不在了，原本寫' : '找不到'}「${w}」`),
      `   同一件事還寫在這 ${rest.length} 處，一起看過，該改的一起改：`, ...rest.map(([at, w]) => `     ${at}　${w}`),
      `   都對好了，再改 ${file}，最後執行 bun run proof fact ${f.id} --ok`].join('\n'));
  }
  return out;
}
const CONTENT = [...DIRS, 'narration', 'clues'].map((d) => `src/content/${d}/`);
/**
 * 硬檢查。changed 省略就全部看；給了檔名，只看那幾個檔和引用它們的設定，平常不到半秒。
 * t 是要看哪一份：提交時看準備提交的那一份，不是資料夾裡的。
 * bad 要擋，look 給人看一下。回傳 undefined 表示這次沒有改到故事或設定，不必查
 */
export function check(changed?: readonly string[], t: Tree = treeOf(null)): { bad: string[]; look: string[] } | undefined {
  if (changed && !changed.some((f) => /^(src\/content|data\/canon)\/|\.(md|tsx?)$/.test(f))) return undefined;
  const facts = factsOf(t), judge = (sections: ReadonlyMap<string, Section>, files: readonly string[], notes: boolean, only?: ReadonlySet<string>) => { const more = tooEarlyOutside(t, facts, files); return { bad: [...factFaults(t, facts, only), ...tooEarly(t, facts, sections, notes), ...more.bad], look: more.look }; };
  if (!changed) return judge(sectionsOf(t), othersOf(t), true);
  const story = changed.filter((f) => CONTENT.some((d) => f.startsWith(d)) && f.endsWith('.json')), cited = new Set(facts.flatMap((f) => f.cites.map(([at]) => at))), canon = changed.some((f) => f.startsWith('data/canon/')), other = changed.filter((f) => isOther(f) && t.read(f) !== undefined);
  if (!story.length && !canon && !other.length && !changed.some((f) => cited.has(f))) return undefined;
  if (canon) return judge(sectionsOf(t), othersOf(t), true, new Set(changed));
  // 主線章的目標寫在地圖裡，改了地圖也要看用到它的那一章
  const ids = [...story.filter((f) => DIRS.some((d) => f.startsWith(`src/content/${d}/`))).map((f) => f.replace(/^.*\/|\.json$/g, '')), ...other.flatMap((f) => { const id = f.startsWith('src/content/maps/') ? parse<{ story?: string }>(t, f)?.story : undefined; return id ? [id] : []; })];
  t.warm(ids.flatMap((id) => DIRS.map((d) => `src/content/${d}/${id}.json`)));
  const sections = new Map([...new Set(ids)].flatMap((id) => { const s = sectionOf(t, id); return s ? [[id, s] as const] : []; }));
  return judge(sections, other, story.some((f) => /\/(narration|clues)\//.test(f)), new Set(changed));
}

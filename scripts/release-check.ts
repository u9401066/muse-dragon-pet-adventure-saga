#!/usr/bin/env bun
/**
 * 出版前檢查（docs/rollback.md），publish-web.sh 會自動跑。
 *   bun run release-check <已出版的提交>…        少了頁、換了選項順序、少了任務／物品／對手／地點就停；再看這一版能不能整站退回第一個提交
 *   bun run release-check saves <舊的> <現在的>  只看舊的讀檔程式讀不讀得懂現在的存檔；讀不懂時結束代碼是 2
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import type { ZodTypeAny } from 'zod';

const root = resolve(import.meta.dir, '..');
type Loose = Record<string, unknown>;

// ── 內容比對 ─────────────────────────────────────
interface Option { text: string; next: string }
interface Script { beats: number; nodes: Record<string, Option[] | null> }
/** 存檔會記到的東西：讀到哪一頁、選了第幾個、有哪些物品、遇過誰、去過哪裡 */
export interface Shape { scripts: Record<string, Script>; items: string[]; foes: string[]; places: string[] }
export function shapeOf(dir: string): Shape {
  const at = `${dir}/src/content`, json = (f: string) => JSON.parse(readFileSync(`${at}/${f}`, 'utf-8')) as Loose;
  const all = (d: string) => (existsSync(`${at}/${d}`) ? readdirSync(`${at}/${d}`) : []).filter((f) => f.endsWith('.json')).sort().map((f) => json(`${d}/${f}`));
  const ids = (list: unknown) => ((list ?? []) as { id: string }[]).map((e) => e.id);
  const zones = all('maps').filter((z) => typeof z.story === 'string'), scripts: Shape['scripts'] = {};
  const put = (id: string, beats: number, nodes: unknown) => {
    scripts[id] = { beats, nodes: Object.fromEntries(Object.entries(nodes as Record<string, { options?: Option[] }>).map(([n, { options }]) => [n, options?.map(({ text, next }) => ({ text, next })) ?? null])) };
  };
  const live = (list: Loose[]) => list.filter((s) => s.status === 'published');
  for (const s of live(all('story'))) put(s.chapterId as string, (zones.find((z) => z.story === s.chapterId && !z.ward)?.beats as unknown[] | undefined)?.length ?? 0, s.nodes);
  for (const q of live(all('quests'))) put(q.questId as string, (q.beats as unknown[]).length, q.nodes);
  for (const t of live(all('roads'))) put(t.taleId as string, 1, t.nodes);
  return {
    scripts, foes: ids(json('foes.json').foes),
    items: [json('items.json'), json('gear.json'), ...all('goods')].flatMap((f) => ids(f.items)),
    places: [...ids(zones), ...ids(json('maps/kingdom-stations.json').stations)],
  };
}
/** key：寫進例外清單的名字；what：會發生什麼事 */
export interface Break { key: string; what: string }
export function breaks(was: Shape, now: Shape): Break[] {
  const out: Break[] = [], add = (key: string, what: string) => out.push({ key, what });
  for (const [id, s] of Object.entries(was.scripts)) {
    const n = now.scripts[id];
    if (!n) { add(`任務/${id}`, '這份劇本不見了，讀到一半的孩子接不下去'); continue; }
    if (n.beats < s.beats) add(`任務/${id}/段落`, `從 ${s.beats} 段變成 ${n.beats} 段，讀到後面的孩子會按了沒反應`);
    for (const [page, options] of Object.entries(s.nodes)) {
      const to = n.nodes[page];
      if (to === undefined) add(`任務/${id}/${page}`, '這一頁不見了，停在這裡的孩子會卡住');
      else if (options && !kept(options, to)) add(`任務/${id}/${page}/選項`, '選項少了或換了順序，存檔記的是第幾個，會接到別條路');
    }
  }
  for (const [kind, a, b] of [['物品', was.items, now.items], ['對手', was.foes, now.foes], ['地點', was.places, now.places]] as const) {
    const have = new Set(b);
    for (const id of a) if (!have.has(id)) add(`${kind}/${id}`, `這個${kind}不見了，存檔裡還會提到它`);
  }
  return out;
}
/** 改字沒關係，接到別頁也沒關係；不可以變少，原來的那一個不可以換位置 */
function kept(was: readonly Option[], now: readonly Option[] | null): boolean {
  if (!now || now.length < was.length) return false;
  return was.every((o, i) => {
    const here = now[i]!, by = (k: keyof Option) => now.findIndex((e) => e[k] === o[k]);
    if (here.text === o.text) return true;
    if (by('text') >= 0) return false;
    // 字改寫過：看它接去哪裡。原來就有好幾個接到同一頁時分不出來，不擋
    return here.next === o.next || by('next') < 0 || was.filter((e) => e.next === o.next).length > 1;
  });
}
export interface Allowed { key: string; why: string; ok: string }
export function judge(found: readonly Break[], allowed: readonly Allowed[]): { stop: Break[]; idle: string[]; blank: string[] } {
  const keys = new Set(found.map((b) => b.key)), ok = new Set(allowed.filter((a) => a.why?.trim() && a.ok?.trim()).map((a) => a.key));
  return { stop: found.filter((b) => !ok.has(b.key)), idle: allowed.filter((a) => !keys.has(a.key)).map((a) => a.key), blank: allowed.filter((a) => !ok.has(a.key)).map((a) => a.key) };
}

// ── 範例存檔 ─────────────────────────────────────
interface Def { typeName: string; innerType?: ZodTypeAny; schema?: ZodTypeAny; type?: ZodTypeAny; keyType?: ZodTypeAny; valueType?: ZodTypeAny; values?: readonly string[]; value?: unknown; options?: ZodTypeAny[]; items?: ZodTypeAny[]; checks?: { kind: string; value: number }[]; exactLength?: { value: number } | null }
const def = (s: ZodTypeAny) => s._def as unknown as Def;
const WORDS = ['1', '範例', '2026-01-01', '2026-01-01T00:00:00.000Z'];
type Probe = [path: string, value: unknown];
/** 照存檔格式，把每一格能放的值都放一次：每個選項、每個上限。新加的選項和上限會自動算進來 */
export function probes(s: ZodTypeAny, value: unknown): Probe[] {
  const d = def(s), many = (n: number, v: unknown) => Array.from({ length: n }, () => v);
  switch (d.typeName) {
    case 'ZodObject': {
      const shape = (s as unknown as { shape: Record<string, ZodTypeAny> }).shape, base = { ...(value ?? some(s)) as Loose };
      return Object.entries(shape).flatMap(([k, inner]) => probes(inner, base[k]).map(([p, v]): Probe => [p ? `${k}.${p}` : k, { ...base, [k]: v }]));
    }
    case 'ZodDefault': case 'ZodOptional': return probes(d.innerType!, value);
    case 'ZodNullable': return [['', null], ...probes(d.innerType!, value ?? undefined)];
    case 'ZodEffects': return probes(d.schema!, value);
    case 'ZodEnum': return d.values!.map((v) => ['', v]);
    case 'ZodLiteral': return [['', d.value]];
    case 'ZodUnion': return d.options!.flatMap((o) => probes(o, undefined));
    case 'ZodNumber': return [['', some(s)], ...d.checks!.filter((c) => c.kind === 'max' || c.kind === 'min').map((c): Probe => ['', c.value])];
    case 'ZodArray': return probes(d.type!, undefined).map(([p, v]) => [p ? `[].${p}` : '[]', many(d.exactLength?.value ?? 1, v)]);
    case 'ZodRecord': return probes(d.keyType!, undefined).flatMap(([, k]) => probes(d.valueType!, undefined).map(([p, v]): Probe => [p ? `*.${p}` : '*', { [String(k)]: v }]));
    default: return [['', value ?? some(s)]];
  }
}
/** 一個說得過去的值 */
function some(s: ZodTypeAny): unknown {
  const d = def(s);
  switch (d.typeName) {
    case 'ZodObject': return Object.fromEntries(Object.entries((s as unknown as { shape: Record<string, ZodTypeAny> }).shape).map(([k, v]) => [k, some(v)]));
    case 'ZodDefault': return some(d.innerType!);
    case 'ZodOptional': return undefined;
    case 'ZodNullable': return null;
    case 'ZodEffects': return some(d.schema!);
    case 'ZodEnum': return d.values![0];
    case 'ZodLiteral': return d.value;
    case 'ZodUnion': return some(d.options![0]!);
    case 'ZodNumber': return Math.max(1, ...d.checks!.filter((c) => c.kind === 'min').map((c) => c.value), 0) > Math.min(...d.checks!.filter((c) => c.kind === 'max').map((c) => c.value)) ? d.checks!.find((c) => c.kind === 'max')!.value : Math.max(1, ...d.checks!.filter((c) => c.kind === 'min').map((c) => c.value));
    case 'ZodBoolean': return true;
    case 'ZodArray': return d.exactLength ? Array.from({ length: d.exactLength.value }, () => some(d.type!)) : [];
    case 'ZodRecord': return {};
    case 'ZodTuple': return d.items!.map(some);
    default: return WORDS.find((w) => s.safeParse(w).success);
  }
}
type Read = (raw: unknown) => unknown;
/** 現在讀進來有、舊的讀進來沒有的欄位 */
function missing(now: unknown, old: unknown, path: string): string[] {
  if (now === null || typeof now !== 'object') return [];
  if (Array.isArray(now)) {
    if (!Array.isArray(old)) return [path];
    // 報欄位而不印出存檔內容。沿用存檔順序，相同的缺欄交給 readBack 去重。
    const item = path + '[]';
    return now.flatMap((v, i) => i < old.length ? missing(v, old[i], item) : [item]);
  }
  if (old === null || typeof old !== 'object') return [path];
  return Object.entries(now).flatMap(([k, v]) => (v === undefined ? [] : k in old && (old as Loose)[k] !== undefined ? missing(v, (old as Loose)[k], path ? `${path}.${k}` : k) : [path ? `${path}.${k}` : k]));
}
/** unread：舊的讀檔程式讀不了的；lost：讀得了，可是再存一次就不見的 */
export function readBack(samples: readonly Probe[], now: Read, old: Read): { unread: string[]; lost: string[]; /** 現在的程式自己也不收，不算 */ used: number } {
  const unread = new Set<string>(), lost = new Set<string>(); let used = 0;
  for (const [path, raw] of samples) {
    let mine: unknown;
    try { mine = now(structuredClone(raw)); } catch { continue; }
    used++;
    const written = JSON.parse(JSON.stringify(mine)) as unknown;
    try { missing(written, old(structuredClone(written)), '').forEach((p) => lost.add(p)); } catch { unread.add(path); }
  }
  return { unread: [...unread], lost: [...lost], used };
}

// ── 從紀錄裡拿出那一版 ─────────────────────────────────────
const rooms: string[] = [];
process.on('exit', () => { for (const d of rooms) rmSync(d, { recursive: true, force: true }); });
/** 拿出一個提交的內容與程式；沒有給就是現在這份 */
async function checkout(sha: string | undefined): Promise<string> {
  if (!sha) return root;
  const dir = mkdtempSync(`${tmpdir()}/release-`); rooms.push(dir);
  const got = await Bun.$`git -C ${root} archive ${sha} package.json src/content src/engine src/save dev-saves | tar -x -C ${dir}`.quiet().nothrow();
  if (got.exitCode || !existsSync(`${dir}/src/save/schema.ts`)) throw new Error(`找不到已出版的提交 ${sha}，先執行 git fetch origin`);
  symlinkSync(`${root}/node_modules`, `${dir}/node_modules`);
  return dir;
}
async function samples(dir: string): Promise<{ list: Probe[]; read: Read }> {
  const { parseSave, saveSchema } = (await import(`${dir}/src/save/schema.ts`)) as { parseSave: Read; saveSchema: ZodTypeAny };
  const files = readdirSync(`${dir}/dev-saves`).filter((f) => f.endsWith('.json')).map((f): Probe => [`dev-saves/${f}`, JSON.parse(readFileSync(`${dir}/dev-saves/${f}`, 'utf-8'))]);
  const base = parseSave(files.find(([f]) => f.endsWith('/midgame.json'))![1]);
  return { list: [...files, ...probes(saveSchema, base)], read: parseSave };
}
async function goBack(old: string, now?: string): Promise<{ unread: string[]; lost: string[]; used: number }> {
  const [then, here] = [await checkout(old), await checkout(now)], { list, read } = await samples(here);
  return readBack(list, read, ((await import(`${then}/src/save/schema.ts`)) as { parseSave: Read }).parseSave);
}
function tell({ unread, lost, used }: Awaited<ReturnType<typeof goBack>>, old: string): void {
  if (unread.length) console.log(`\n⚠ 這版不能整站退回 ${old}：那一版讀不懂這樣的存檔，孩子會看到「這本書讀不出來」\n${unread.map((p) => `     ${p}`).join('\n')}\n   出問題時，只退有問題的功能，讀檔程式維持最新（docs/rollback.md）`);
  else console.log(`✓ ${used} 份範例存檔，${old} 的讀檔程式都讀得懂，必要時可以整站退`);
  if (lost.length) console.log(`   退回去再存一次，會不見的欄位：${lost.join('、')}`);
}

if (import.meta.main) {
  const [first, ...rest] = process.argv.slice(2);
  if (first === 'saves') {
    const back = await goBack(rest[0]!, rest[1]); tell(back, rest[0]!);
    if (back.unread.length) process.exitCode = 2;
  } else if (!first) { console.log('要和哪一個已出版的提交比？bun run release-check <提交>'); process.exitCode = 1; }
  else {
    const now = shapeOf(root), found = new Map<string, Break>();
    for (const sha of new Set([first, ...rest])) for (const b of breaks(shapeOf(await checkout(sha)), now)) found.set(b.key, b);
    const { allowed } = JSON.parse(readFileSync(`${import.meta.dir}/release-allowed.json`, 'utf-8')) as { allowed: Allowed[] }, { stop, idle, blank } = judge([...found.values()], allowed);
    if (blank.length) console.log(`例外清單有幾筆沒寫原因或主人哪天同意，不算數：${blank.join('、')}`);
    if (idle.length) console.log(`例外清單有幾筆已經用不到，可以拿掉：${idle.join('、')}`);
    if (stop.length) {
      console.log(`\n✗ 和已出版的 ${[first, ...rest].join('、')} 比，有 ${stop.length} 處會讓孩子的進度接不上\n${stop.map((b) => `     ${b.key}：${b.what}`).join('\n')}\n   怎麼修：把它補回來。真的要改，先問主人，同意了再寫進 scripts/release-allowed.json`);
      process.exitCode = 1;
    } else console.log(`✓ 已出版的頁面、選項、任務、物品、對手與地點都還在${found.size ? `（主人同意的例外 ${found.size} 處）` : ''}`);
    tell(await goBack(first), first);
  }
}

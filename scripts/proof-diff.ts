/** 牽動清單（docs/text-contract.md）：改了哪幾句，還要看哪裡。bun run proof diff 用 */
import { bare, factsOf, git, nextOf, othersOf, readingOrder, rows, sawOf, sectionOf, sectionsOf, printOf, treeOf, waysInto, wordsIn, type Fact, type Section, type Tree } from './proof-core.ts';

export interface Changed { cell: string; was: unknown; now: unknown }
export interface Touched { id: string; was: Section | undefined; now: Section | undefined; cells: Changed[] }
export const changedCells = (was: Section | undefined, now: Section | undefined): Changed[] =>
  [...new Set([...(was?.cells.keys() ?? []), ...(now?.cells.keys() ?? [])])].map((cell) => ({ cell, was: was?.cells.get(cell), now: now?.cells.get(cell) }))
    .filter((c) => (c.was === undefined) !== (c.now === undefined) || printOf(c.was) !== printOf(c.now));
const flat = (v: unknown): string => wordsIn(v).map(([, w]) => w).join('\n');
const sentences = (s: string): string[] => s.split(/(?<=[。！？…：][」』）]*)(?![」』）。！？…])|(?<=[a-z][.!?]) |\n+/).map((x) => x.trim()).filter(Boolean);
/** 這一格拿掉和寫上了哪幾句 */
function turned(was: string, now: string): { off: string[]; on: string[] } {
  const a = sentences(was), b = sentences(now), A = new Set(a), B = new Set(b);
  return { off: a.filter((x) => !B.has(x)), on: b.filter((x) => !A.has(x)) };
}
/** 接在一起的句子印成一行 */
const runs = (all: string, some: readonly string[]): string[] => some.reduce<string[]>((out, s) => { const last = out.at(-1); if (last !== undefined && all.includes(last + s)) out[out.length - 1] = last + s; else out.push(s); return out; }, []);
/** 改很多才要整節連讀：三格以內、沒動長文、沒動走法，看前後就好 */
export function needsWhole(cells: readonly Changed[]): string {
  if (cells.length > 3) return `改了 ${cells.length} 格`;
  for (const c of cells) {
    const n = (c.now ?? c.was) as { type?: string };
    if (c.now === undefined || c.was === undefined) return c.was === undefined ? `${c.cell} 是新的一格` : `${c.cell} 拿掉了`;
    if (n.type === 'passage' || n.type === 'tale') return `${c.cell} 是長文`;
    if (c.cell === '走法') return '走的路變了';
    if (/^第\d+步$/.test(c.cell)) { const [a, b] = [c.was, c.now] as { begin: string; stop: string }[]; if (a!.begin !== b!.begin || a!.stop !== b!.stop) return '走的路變了'; }
    if (n.type && JSON.stringify(nextOf(c.was as never).map((x) => x.to)) !== JSON.stringify(nextOf(c.now as never).map((x) => x.to))) return `${c.cell} 接到別的地方`;
  }
  return '';
}

/** 一句一筆，拿來找抄在別處的原句，和說法不同的同一件事 */
class Corpus {
  readonly lines: { at: string; text: string; bare: string }[] = [];
  private pairs = new Map<string, number[]>();
  add(at: string, text: string): void {
    for (const s of sentences(text)) {
      const b = bare(s); if (b.length < 4) continue;
      const n = this.lines.push({ at, text: s, bare: b }) - 1;
      for (const g of grams(b)) { const l = this.pairs.get(g); if (l) l.push(n); else this.pairs.set(g, [n]); }
    }
  }
  /** 照抄的地方 */
  copies(clause: string): string[] { const gs = [...grams(clause)].map((g) => this.pairs.get(g) ?? []).sort((a, b) => a.length - b.length)[0] ?? []; return [...new Set(gs.filter((n) => this.lines[n]!.bare.includes(clause)).map((n) => this.lines[n]!.at))]; }
  private said: Map<string, string[]> | undefined;
  /** 每個數目寫在哪些地方 */
  numbers(): Map<string, string[]> { if (!this.said) { this.said = new Map(); for (const l of this.lines) for (const n of numbersIn(l.text)) { const at = this.said.get(n) ?? []; if (at.at(-1) !== l.at) at.push(l.at); this.said.set(n, at); } } return this.said; }
  /** 用字最像的幾句。少見的詞相同，分數才高 */
  alike(text: string, skip: ReadonlySet<string>): { at: string; text: string }[] {
    const score = new Map<number, number>(), all = this.lines.length, gs = [...grams(bare(text))];
    let full = 0;
    for (const g of gs) { const l = this.pairs.get(g) ?? [], w = Math.log(all / (1 + l.length)); full += w; if (l.length < 1500) for (const n of l) score.set(n, (score.get(n) ?? 0) + w); }
    const best = new Map<string, { n: number; s: number }>();
    for (const [n, s] of score) { const l = this.lines[n]!, v = s / Math.sqrt(8 + l.bare.length); if (s > Math.max(28, full * 0.36) && !skip.has(l.at) && !skip.has(l.at.split('#')[0]!) && v > (best.get(l.at)?.s ?? 0)) best.set(l.at, { n, s: v }); }
    return [...best.values()].sort((a, b) => b.s - a.s).slice(0, 5).map(({ n }) => this.lines[n]!);
  }
}
const grams = (s: string): Set<string> => { const out = new Set<string>(); for (let i = 0; i + 1 < s.length; i++) if (/\p{Script=Han}{2}/u.test(s.slice(i, i + 2))) out.add(s.slice(i, i + 2)); return out; };

/** 設定集 */
const papers = (t: Tree): string[] => ['WORLD.md', ...t.list('docs').filter((f) => f.endsWith('.md') && !/\/(README|stats|codex|muse|art-|audit|release|stations|roadmap|scene|portrait|production|quest-progress|text-contract)/.test(f))];
// ── 數目 ──────────────────────────────────────────────────
const TIME = '年天日歲步袋戶人里月號車成倍';
/** 說得很準的數目：兩個字以上、阿拉伯數字，或數字後面接日子、人數、倍數 */
const EXACT = new RegExp(`第?[零〇一二兩三四五六七八九十百千萬]{2,}(?:個)?\\p{Script=Han}|(?<![零〇一二兩三四五六七八九十百千萬])[一二兩三四五六七八九十](?:[${TIME}]|個月)|(?<!\\d)(?:\\d[\\d,，.]*\\d\\s*\\p{Script=Han}|\\d\\s*(?:[${TIME}公]|個月))`, 'gu');
/** 「七個」「三張」到處都有，只對照同一節。「一個」「一張」多半不是在數東西，不收 */
const FEW = /(?<![零〇一二兩三四五六七八九十百千萬\d])(?:第?[二兩三四五六七八九十]|\d\s*)(?:個(?!月)|[張粒盞顆隻條塊枚把本封頁件根片杯碗桶瓢勺匹艘位次道座間排群句行遍格圈瓶箱捆層份筆刀輛棟扇雙對頭朵棵株臺])/gu;
/** 這段字裡的數目。中間的空白和逗號不算 */
export const numbersIn = (s: string, few = false): Set<string> => new Set((s.match(few ? FEW : EXACT) ?? []).map((x) => x.replace(/[\s,，]/g, '')));
/** 差了幾個字；超過兩個就不必再算 */
function apart(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next.push(Math.min(next[j - 1]! + 1, row[j]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))); row = next; }
  return row[b.length]!;
}
const alikeNumbers = (a: string, b: string): boolean => [false, true].every((few) => [...numbersIn(a, few)].join() === [...numbersIn(b, few)].join());
/** 一句話只差一兩個字，又不是改數目：意思幾乎一樣，猜了也只會猜到不相干的 */
export const nudged = (s: string, other: readonly string[]): boolean => other.some((o) => apart(bare(s), bare(o)) <= 2 && alikeNumbers(s, o));
/** 同一節裡寫著同樣「數字加量詞」的格子，最多六格，連那一句一起印 */
export function sameFew(s: Section, cell: string, before: string, after: string): string[] {
  const a = numbersIn(before, true), b = numbersIn(after, true), odd = [...[...a].filter((n) => !b.has(n)), ...[...b].filter((n) => !a.has(n))], out: string[] = [];
  for (const n of odd) for (const [k, v] of s.cells) { if (out.length === 6) return out; const said = k === cell ? undefined : sentences(flat(v)).find((x) => numbersIn(x, true).has(n)); if (said) out.push(`     同一節也有「${n}」${b.has(n) ? '' : '（這一格不再寫）'}：${k}　${cut(said, 50)}`); }
  return out;
}
/** 對質題的證物照抄長文裡的一句。改了一邊，列出另一邊 */
export function quotedIn(s: Section, cell: string, was: unknown, now: unknown): string[] {
  const quotes = (n: unknown): string[] => ((n as { type?: string; evidence?: { quote: string }[] } | undefined)?.type === 'testify' ? (n as { evidence: { quote: string }[] }).evidence.map((e) => e.quote) : []), before = bare(flat(was)), after = bare(flat(now)), out: string[] = [];
  for (const [k, v] of s.cells) if (k !== cell) {
    for (const q of quotes(v)) if (before.includes(bare(q)) && !after.includes(bare(q))) out.push(`     證物照抄了這一句，要一起改：${k}　${q}`);
    const said = bare(flat(v));
    for (const q of quotes(was)) if (!quotes(now).includes(q) && said.includes(bare(q))) out.push(`     證物是從這裡抄的，要對得上：${k}　${q}`);
  }
  return out;
}

/** 看哪一段改動。沒寫：還沒提交的；「a..b」：兩版之間；「a」：從那一版到現在 */
export function span(range?: string): { was: Tree; now: Tree; files: string[] } {
  const [a, b] = !range ? ['HEAD', null] : range.includes('...') ? (() => { const [x, y] = range.split('...') as [string, string]; return [git(['merge-base', x, y || 'HEAD']).trim(), y || 'HEAD']; })() : range.includes('..') ? (() => { const [x, y] = range.split('..') as [string, string]; return [x, y || 'HEAD']; })() : [range, null];
  const names = git(['diff', '--name-only', '--no-renames', '-z', a!, ...(b ? [b] : []), '--', 'src/content', 'docs', 'WORLD.md', 'data/canon']).split('\0');
  if (!b) names.push(...git(['ls-files', '-o', '--exclude-standard', '-z', '--', 'src/content', 'docs', 'data/canon']).split('\0'));
  return { was: treeOf(a!), now: treeOf(b), files: [...new Set(names.filter(Boolean))].sort() };
}
/** 這段改動碰到的每一節，照書的先後 */
export function touchedIn(was: Tree, now: Tree, files: readonly string[]): Touched[] {
  const around = files.some((f) => /^src\/content\/((narration|clues|maps)\/|novel\.json)/.test(f));
  const A = around ? sectionsOf(was) : undefined, B = around ? sectionsOf(now) : undefined;
  const ids = around ? new Set([...A!.keys(), ...B!.keys()]) : new Set(files.flatMap((f) => /^src\/content\/(?:story|quests|roads)\/(.+)\.json$/.exec(f)?.[1] ?? []));
  const at = readingOrder(), spot = (id: string) => at.get(id)?.at ?? 1e9;
  return [...ids].map((id) => { const a = A ? A.get(id) : sectionOf(was, id), b = B ? B.get(id) : sectionOf(now, id); return { id, was: a, now: b, cells: changedCells(a, b) }; }).filter((x) => x.cells.length).sort((x, y) => spot(x.id) - spot(y.id));
}

const cut = (s: string, n = 60): string => { const x = s.replace(/\s+/g, ' ').trim(); return x.length > n ? `${x.slice(0, n)}…` : x; };
export async function impact(was: Tree, now: Tree, list: readonly Touched[], files: readonly string[]): Promise<string> {
  const { nameOf } = await import('../src/ui/content.ts'), facts = factsOf(treeOf(null)), all = sectionsOf(now), when = readingOrder(), corpus = new Corpus(), hooks = new Map<string, string[]>(), saws = sawOf(now), out: string[] = [];
  for (const s of all.values()) for (const [k, v] of s.cells) corpus.add(`${s.id}/${k}`, flat(v));
  now.warm([...othersOf(now), ...papers(now)]);
  for (const f of othersOf(now)) for (const r of rows(JSON.parse(now.read(f) ?? 'null'), f.replace('src/content/', ''))) {
    corpus.add(r.at, r.text);
    for (const v of Object.values(r.own).flat()) if (typeof v === 'string' && /^(done:)?[a-z0-9]+-[a-z0-9-]+(\/\w+)?/.test(v)) { const key = v.replace(/^done:/, '').replace(/:.*$/, ''), l = hooks.get(key) ?? []; l.push(`${r.at}　${cut(r.text)}`); hooks.set(key, l); }
  }
  for (const f of papers(now)) corpus.add(f, now.read(f) ?? '');

  /** 一格（或一份文件）改了以後，別處要看什麼 */
  const elsewhere = (here: string, before: string, after: string): string[] => {
    const { off, on } = turned(before, after), lines: string[] = [], still = bare(after);
    // 文件和線索只算登記過的那一行真的改到
    const kept = new Set(after.split('\n')), hit = (w: string): boolean => !/\.(md|ts)$|\/線索$/.test(here) || before.split('\n').some((l) => !kept.has(l) && bare(l).includes(bare(w)));
    const cited = facts.filter((f) => f.cites.some(([at, w]) => hit(w) && (at.startsWith('線索:') ? here.endsWith('/線索') : here === at.replace(/^旁白:(.*)$/, '$1/旁白'))) || (f.steps ?? []).some(([at]) => at === here));
    for (const f of cited) lines.push(`     同一條設定「${f.id}」：${f.say}`, ...f.cites.filter(([at]) => at !== here).map(([at, w]) => `        ${at}　${w}`));
    const clauses = [...new Set(off.flatMap((s) => s.split(/[，。！？；：、「」『』\n]/)).map(bare))].filter((c) => c.length >= 8 && !still.includes(c)), seen = new Set([here]);
    for (const c of clauses) { const at = corpus.copies(c).filter((x) => !seen.has(x)); if (at.length > 5) lines.push(`     舊句「${cut(c, 20)}」還有 ${at.length} 處照抄`); else for (const x of at) { seen.add(x); lines.push(`     舊句還留在 ${x}：${c}`); } }
    const a = numbersIn(off.join('\n')), b = numbersIn(on.join('\n')), odd = [...new Set([...[...a].filter((n) => !b.has(n)), ...[...b].filter((n) => !a.has(n))])];
    for (const n of odd) {
      const at = [...new Set((corpus.numbers().get(n) ?? []).filter((x) => x !== here))], home = at.filter((x) => near(here, x)), away = at.filter((x) => !near(here, x));
      // 「一年」「兩人」這種到處都有的，只說同一節裡的
      const show = [...home, ...(away.length > 10 ? [] : away)];
      if (show.length) lines.push(`     「${n}」${b.has(n) ? '' : '（這一格不再寫）'}也出現在 ${show.join('、')}`);
    }
    const skip = new Set([...seen, ...cited.flatMap((f) => f.cites.map(([at]) => at))]), like: { at: string; text: string }[] = [];
    for (const s of [...on.filter((x) => !nudged(x, off)), ...off.filter((x) => !nudged(x, on))].filter((x) => bare(x).length >= 8)) for (const l of corpus.alike(s, skip).slice(0, 2)) if (like.length < 8) { skip.add(l.at); like.push(l); }
    if (like.length) lines.push('     可能在說同一件事（照用字挑的，不一定是）：', ...like.map((l) => `        ${l.at}　${cut(l.text, 80)}`));
    return lines;
  };
  const near = (a: string, b: string): boolean => !/\.(md|json)/.test(a) && a.split('/')[0] === b.split('/')[0];

  let chapter = '';
  for (const { id, was: a, now: b, cells } of list) {
    const s = (b ?? a)!, name = when.get(id)?.chapter ?? '（拿掉的故事）', whole = needsWhole(cells);
    if (name !== chapter) out.push(`\n════ ${chapter = name}`);
    out.push(`\n■ ${s.title}（${id}）　${b === undefined ? '整節拿掉了' : a === undefined ? '新的一節，要整節連讀' : whole ? `要整節連讀：${whole}` : '看前後就好'}`);
    if (!b) { out.push(...facts.filter((f) => f.cites.some(([at]) => at.startsWith(`${id}/`))).map((f) => `     設定「${f.id}」登記過這一節`)); continue; }
    if (!a) { out.push(`     共 ${b.cells.size} 格`); }
    const into = waysInto(b), says = (k: string): string => { const n = b.nodes[k]; return n ? `${n.speaker ? `${nameOf(n.speaker as string, (b.cells.get('篇名') as [string, Record<string, string>])[1])}：` : ''}${cut(wordsIn(n).filter(([p]) => p !== 'en').map(([, w]) => w).join(' '), 70)}` : ''; };
    for (const c of a ? cells : []) {
      const x = flat(c.was), y = flat(c.now), { off, on } = turned(x, y), n = b.nodes[c.cell];
      out.push(`\n  ◆ ${c.cell}${n?.speaker ? `　${says(c.cell).split('：')[0]}` : ''}`);
      out.push(...runs(x, off).map((t) => `     － ${t}`), ...runs(y, on).map((t) => `     ＋ ${t}`));
      if (!off.length && !on.length) out.push(c.cell === '走法' ? '     電子小說走的岔路變了' : `     字沒有改，${n ? '接到的格子、條件或旗標改了' : '其他欄位改了'}`);
      if (n) {
        const back: string[] = [], ahead: string[] = [];
        for (let k: string | undefined = c.cell, i = 0; i < 3 && (k = into.get(k!)?.[0]?.from); i++) back.unshift(k);
        for (let k: string | undefined = c.cell, i = 0; i < 3 && b.nodes[k!] && (k = nextOf(b.nodes[k!]!)[0]?.to); i++) ahead.push(k);
        out.push(...back.map((k) => `     前 ${k}　${says(k)}`), ...ahead.map((k) => `     後 ${k}　${says(k)}`));
        for (const w of (into.get(c.cell) ?? []).slice(1)) out.push(`     別條路也走到這裡：${w.from}${w.by ? `，${w.by}` : ''}　${says(w.from)}`);
        const p = c.was as { en?: string; text?: string } | undefined, q = n as { en?: string; text?: string; questions?: { prompt: string; choices: string[]; answer: number }[] };
        if (q.en && p?.en === q.en && p.text !== q.text) out.push(`     英文沒有跟著改：${q.en}`);
        if (q.questions && p?.text !== q.text) out.push(...q.questions.map((k) => `     題目要重看：${k.prompt} → ${k.choices[k.answer]!}`));
      }
      out.push(...(hooks.get(`${id}/${c.cell}`) ?? []).map((h) => `     掛在這一格：${h}`), ...quotedIn(b, c.cell, c.was, c.now), ...sameFew(b, c.cell, x, y), ...elsewhere(`${id}/${c.cell}`, x, y));
      const full = `${id}/${c.cell}`, met = [...new Set(saws.flatMap((w) => (w.a === full ? [`${w.b}（${w.reader}，${w.day}）`] : w.b === full ? [`${w.a}（${w.reader}，${w.day}）`] : [])))];
      if (met.length) out.push(`     以前校閱時對照過：${met.slice(0, 6).join('、')}`);
    }
    const hung = [...new Set(hooks.get(id) ?? [])];
    if (b.cells.has('旁白') || b.cells.has('線索') || hung.length) out.push('\n  掛在這一節的：', ...['旁白', '線索'].flatMap((k) => (b.cells.has(k) && !cells.some((c) => c.cell === k) ? wordsIn(b.cells.get(k)).map(([p, w]) => `     ${k} ${p}　${cut(w, 90)}`) : [])), ...hung.slice(0, 8).map((h) => `     ${h}`), ...(hung.length > 8 ? [`     ……還有 ${hung.length - 8} 筆`] : []));
  }
  const loose = files.filter((f) => othersOf(now).includes(f) || papers(now).includes(f));
  now.warm(loose); was.warm(loose);
  for (const f of loose) {
    const text = (t: Tree) => { const s = t.read(f); return s === undefined ? '' : f.endsWith('.json') ? [...rows(JSON.parse(s), f)].map((r) => r.text).join('\n') : s.replace(/ *\| *|(?<=；)/g, '\n'); }, x = text(was), y = text(now), { off, on } = turned(x, y);
    if (!off.length && !on.length) continue;
    out.push(`\n■ ${f}`, ...off.slice(0, 12).map((s) => `     － ${cut(s, 160)}`), ...on.slice(0, 12).map((s) => `     ＋ ${cut(s, 160)}`), ...(Math.max(off.length, on.length) > 12 ? ['     ……太長，其他的看 git diff'] : []), ...(on.length + off.length <= 24 ? elsewhere(f.replace('src/content/', ''), x, y) : []));
  }
  const old = new Map(factsOf(was).map((f) => [f.id, f])), moved = facts.filter((f: Fact) => files.includes(`data/canon/${f.id}.json`) && old.has(f.id) && old.get(f.id)!.say !== f.say);
  for (const f of moved) out.push(`\n■ 設定「${f.id}」改了說法`, `     － ${old.get(f.id)!.say}`, `     ＋ ${f.say}`, ...f.cites.map(([at, w]) => `     要看 ${at}　${w}`));
  return out.join('\n').trim();
}

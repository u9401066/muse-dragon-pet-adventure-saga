#!/usr/bin/env bun
/**
 * 文字合約：bun run proof（docs/text-contract.md）。改了故事的字，列出要校閱的地方；沒校閱完不能出版。
 * 規則在 proof-core.ts，牽動清單在 proof-diff.ts。這裡是指令，和校閱章的讀寫。
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { check, factText, factsOf, git, gradeOf, markOf, othersOf, rows, printOf, readingOrder, root, sectionOf, sectionsOf, textAt, treeOf, wholeOf, wordsIn, type Fact, type Section, type Tree } from './proof-core.ts';
import { changedCells, impact, needsWhole, span, touchedIn, type Changed } from './proof-diff.ts';

const BASE = 'data/proof/baseline.tsv';
/** 校閱章：data/proof/<劇本>.tsv。reads 是誰讀的、對照了哪幾格；prints 是蓋章時每一格的指紋 */
export interface Stamp { reads: { day: string; reader: string; writer: string; whole: boolean; saw: string }[]; notes: string[]; whole: string; prints: Map<string, string> }
export function readStamp(text: string): Stamp {
  const s: Stamp = { reads: [], notes: [], whole: '', prints: new Map() };
  for (const line of text.split('\n').filter(Boolean)) {
    const [k, ...v] = line.split('\t') as [string, ...string[]];
    if (k === '# 讀') s.reads.push({ day: v[0]!, reader: v[1]!, writer: v[2]!, whole: v[3] === '整節連讀', saw: v[4] ?? '' });
    else if (k.startsWith('#')) s.notes.push(line);
    else if (k === '全節') s.whole = v[0]!; else s.prints.set(k, v[0] ?? '');
  }
  return s;
}
export const stampText = (s: Section, reads: Stamp['reads'], notes: readonly string[] = []): string =>
  [...reads.map((r) => ['# 讀', r.day, r.reader, r.writer, r.whole ? '整節連讀' : '讀過前後', r.saw].join('\t')), ...notes, `全節\t${wholeOf(s)}`, ...[...s.cells].map(([k, v]) => `${k}\t${printOf(v)}`), ''].join('\n');

const at = (id: string) => `${root}/data/proof/${id}.tsv`;
const stampOf = (id: string): Stamp | undefined => (existsSync(at(id)) ? readStamp(readFileSync(at(id), 'utf-8')) : undefined);
const baseline = (): Map<string, string> => new Map((existsSync(`${root}/${BASE}`) ? readFileSync(`${root}/${BASE}`, 'utf-8') : '').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t') as [string, string]));
const baseText = (rows: ReadonlyMap<string, string>, notes: readonly string[]): string => [...notes, ...[...rows].sort(([a], [b]) => (a < b ? -1 : 1)).map((r) => r.join('\t')), ''].join('\n');
const baseNotes = (): string[] => readFileSync(`${root}/${BASE}`, 'utf-8').split('\n').filter((l) => l.startsWith('#'));

/** 校過：讀過，之後沒有改；前後：只讀過改到的地方；待校閱：改了或新寫的，還沒讀；舊文字：合約以前就有，沒有照合約讀過 */
export type State = '校過' | '前後' | '待校閱' | '舊文字';
export const stateOf = (now: string, stamp: Stamp | undefined, base: string | undefined): State =>
  stamp ? (stamp.whole !== now ? '待校閱' : stamp.reads.some((r) => r.whole) ? '校過' : '前後') : base === now ? '舊文字' : '待校閱';
export interface Standing { section: Section; state: State; /** 說得出改了哪幾格時才有 */ cells?: string[]; fresh: boolean; own: boolean }
export function standings(): Standing[] {
  const base = baseline(), order = readingOrder();
  return [...sectionsOf(treeOf(null)).values()].sort((a, b) => order.get(a.id)!.at - order.get(b.id)!.at).map((section) => {
    const stamp = stampOf(section.id), state = stateOf(wholeOf(section), stamp, base.get(section.id)), last = stamp?.reads.at(-1);
    const cells = state === '待校閱' && stamp ? [...new Set([...stamp.prints.keys(), ...section.cells.keys()])].filter((k) => stamp.prints.get(k) !== (section.cells.has(k) ? printOf(section.cells.get(k)) : undefined)) : undefined;
    return { section, state, ...(cells ? { cells } : {}), fresh: !stamp && !base.has(section.id), own: !!last && last.reader === last.writer };
  });
}
/** 登記改過、還沒重新對照的設定 */
export const unseen = (): Fact[] => factsOf(treeOf(null)).filter((f) => f.seen?.mark !== markOf(f));

/** 上次讀的時候那一版：在紀錄裡找指紋相同的。不記版號，合併或重做提交以後照樣找得到 */
export function lastRead(id: string): Section | undefined {
  const want = stampOf(id)?.whole ?? baseline().get(id), now = sectionOf(treeOf(null), id);
  if (!want || !now) return undefined;
  if (wholeOf(now) === want) return now;
  const g = gradeOf(id);
  for (const ref of git(['log', '--format=%H', '-n', '60', '--', now.file, `src/content/narration/g${g}.json`, `src/content/clues/g${g}.json`, 'src/content/novel.json']).split('\n').filter(Boolean)) {
    const s = sectionOf(treeOf(ref), id);
    if (s && wholeOf(s) === want) return s;
  }
  return undefined;
}
/** 「d01 對 p01；c06c 對 別的劇本/c04」：每一格都要真的存在 */
export function sawFaults(id: string, saw: string, cells: readonly Changed[], whole: boolean): string[] {
  const pairs = saw.split(/[；;]/).map((p) => p.split('對').map((x) => x.trim())), t = treeOf(null), full = (x: string) => (sectionOf(t, id)!.cells.has(x) ? `${id}/${x}` : x), out: string[] = [];
  for (const p of pairs) { if (p.length !== 2 || !p[0] || !p[1] || p[0] === p[1]) { out.push(`「${p.join('對')}」要寫成「這一格 對 那一格」`); continue; } for (const x of p) if (textAt(t, full(x)) === undefined) out.push(`找不到 ${x}`); }
  const named = new Set(pairs.flat()), must = cells.map((c) => c.cell).filter((c) => sectionOf(t, id)!.cells.has(c)), missed = must.filter((c) => !named.has(c) && !named.has(`${id}/${c}`));
  if (!whole && missed.length) out.push(`改過的 ${missed.join('、')} 沒有寫到`);
  if (whole && new Set(pairs.map((p) => p.join())).size < 3) out.push('整節連讀，至少寫三組對照過的格子');
  if (whole && must.length && missed.length === must.length) out.push(`改過的格子一格也沒有寫到：${must.slice(0, 6).join('、')}`);
  return out;
}
/** 換字只給改名、統一用字用。整句話、數目、「不」和「沒」會改掉意思，要重讀 */
export const plainSwap = ([a, b]: readonly [string, string]): boolean => a !== b && [a, b].every((x) => !!x && (/^[A-Za-z' -]{1,20}$/.test(x) ? !/\b(not?|never)\b|n't/i.test(x) : /^\p{Script=Han}{1,4}$/u.test(x) && !/[零〇一二兩三四五六七八九十百千萬半不沒無未]/.test(x)));
/** 舊字還留在哪裡。統一用字要全書換完才算；還有別的地方在用，就是只改了這幾句的意思 */
export function leftOver(t: Tree, [old, now]: readonly [string, string]): string[] {
  const word = /^[A-Za-z]/.test(old) ? new RegExp(`(?<![A-Za-z])${old}(?![A-Za-z])`) : undefined, has = (s: string) => { const x = s.replaceAll(now, ''); return word ? word.test(x) : x.includes(old); }, files = othersOf(t);
  t.warm(files);
  return [...[...sectionsOf(t).values()].flatMap((s) => [...s.cells].filter(([, v]) => wordsIn(v).some(([, w]) => has(w))).map(([k]) => `${s.id}/${k}`)),
    ...new Set(files.flatMap((f) => [...rows(JSON.parse(t.read(f)!), f.replace('src/content/', ''))].filter((r) => has(r.text)).map((r) => r.at)))];
}
/** 換字的紀錄，寫在起點檔：日期、換了什麼、誰換的、哪幾節 */
export const swapNote = (day: string, pairs: readonly string[], by: string, ids: readonly string[]): string => ['# 換字', day, pairs.join(' '), by, ids.join('、')].join('\t');
/** 最近兩版換過的字。版號提交以後才跑 doctor，所以要從上一次改版號算起 */
export function swapsLately(notes: readonly string[]): string[] {
  const since = git(['log', '-G"version":', '-2', '--format=%cs', '--', 'package.json']).trim().split('\n')[1] ?? '';
  return notes.filter((l) => l.startsWith('# 換字\t')).map((l) => l.split('\t')).filter(([, day]) => day! >= since).map(([, day, pairs, by, ids]) => `${pairs}（${by}，${day}）：${ids}`);
}
/** 只換一組字，沒有動別的：章照樣算數 */
export function swapped(was: Section, now: Section, pairs: readonly [string, string][]): boolean {
  const put = (x: unknown): unknown => (typeof x === 'string' ? pairs.reduce((s, [a, b]) => s.replaceAll(a, b), x) : Array.isArray(x) ? x.map(put) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, put(v)])) : x);
  return was.cells.size === now.cells.size && [...was.cells].every(([k, v]) => now.cells.has(k) && printOf(put(v)) === printOf(now.cells.get(k)));
}

/**
 * 給 bun run doctor：欠讀的節、對不上的設定都要先處理好，才能出版。
 * 趕著修當機的時候可以寫 PROOF_LATER="理由" 先出版，欠讀的照樣列出來
 */
export function owed(): { must: boolean; what: string; at: string[]; fix: string }[] {
  const out: ReturnType<typeof owed> = [], later = process.env.PROOF_LATER?.trim(), all = standings(), due = all.filter((s) => s.state === '待校閱'), n = (k: State) => all.filter((s) => s.state === k).length;
  const add = (must: boolean, what: string, at: string[], fix: string) => { if (at.length) out.push({ must, what, at, fix }); };
  const { bad, look } = check()!;
  add(true, '故事前後對不上，或太早說破', bad, '照上面列的格子一處一處看，改好再執行 bun run proof check');
  add(!later, `改過的故事還沒有人重讀${later ? `（這次先出版：${later}）` : ''}`, due.map((s) => `${s.section.title}（${s.section.id}）`), '執行 bun run proof diff <劇本>，讀完再蓋章（docs/text-contract.md）');
  add(!later, `設定改過登記，還沒有每一處對照${later ? `（這次先出版：${later}）` : ''}`, unseen().map((f) => `${f.id}：${f.say}`), '執行 bun run proof fact <代號>，每一處看過再加 --ok');
  add(false, '改的人自己讀的，最好換一個人再看一次', all.filter((s) => s.own && s.state !== '待校閱').map((s) => `${s.section.title}（${s.section.id}）`), '請另一個人讀完，重新蓋章');
  add(false, '只換過一組字、沒有重讀的節', swapsLately(baseNotes()), '看一眼換得對不對；意思變了就重讀、重新蓋章');
  add(false, '地圖、問候這些地方有後來才說破的詞', look, '確定孩子讀到時已經說破了；太早的話改掉');
  add(false, '合併時的文字檢查還沒有裝上，合併不會查', existsSync(resolve(root, git(['rev-parse', '--git-path', 'hooks/pre-merge-commit']).trim())) ? [] : ['git 的 hooks 裡沒有 pre-merge-commit'], '在主要的資料夾執行一次 bun install');
  add(false, '已經知道前後不一，還沒有改', factsOf(treeOf(null)).flatMap((f) => (f.todo ? [`${f.id}：${f.todo}`] : [])), '改好以後拿掉那條設定的 todo');
  add(false, '校閱章對不到故事', readdirSync(`${root}/data/proof`).filter((f) => f.endsWith('.tsv') && f !== 'baseline.tsv' && !all.some((s) => `${s.section.id}.tsv` === f)), '故事改名或拿掉了，刪掉這個章');
  add(false, `還沒有人照合約讀過的舊文字有 ${n('舊文字')} 節`, n('舊文字') ? [`校過 ${n('校過')} 節，只讀過前後 ${n('前後')} 節`] : [], '不擋出版；讀完一節就蓋一節的章');
  return out;
}

const today = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10), stop = (s: string): never => { console.error(s); process.exit(1); };
const USE = `bun run proof                       還有哪些沒校閱
bun run proof diff [範圍或劇本]     改了哪幾句，還要看哪裡。範圍照 git 寫法，例如 main..HEAD；不寫就看還沒提交的
bun run proof fact [代號]           一條設定寫在哪些格；不寫代號就列出全部
bun run proof fact <代號> --ok --by 誰 --saw "看了什麼"   改過登記以後，每一處都對過了
bun run proof ok <劇本> --by 讀的人 --wrote 改的人 --saw "d01 對 p01；c06c 對 c04"   讀完一節，蓋章
bun run proof swap 舊=新 [舊=新…] --by 誰   全書統一改一個字詞以後，只換了這組字的節不必重讀
bun run proof adopt <分支>          合約以前就分出去的分支，合併以後補記成舊文字
bun run proof check                 登記過的原句還在不在、有沒有太早說破`;

if (import.meta.main) {
  const [cmd, ...rest] = process.argv.slice(2), flags = new Map<string, string>(), args: string[] = [];
  for (let i = 0; i < rest.length; i++) { const a = rest[i]!; if (!a.startsWith('--')) args.push(a); else flags.set(a.slice(2), rest[i + 1] && !rest[i + 1]!.startsWith('--') && !['ok', 'tidy'].includes(a.slice(2)) ? rest[++i]! : ''); }
  const need = (k: string): string => flags.get(k)?.trim() || stop(`要寫 --${k}\n\n${USE}`), safe = (s: string) => s.replace(/[\t\n]+/g, ' ');
  const clean = () => { const { bad } = check()!; if (bad.length) stop(`先修好這些，才能蓋章：\n${bad.join('\n')}`); };
  if (!cmd) {
    const all = standings(), due = all.filter((s) => s.state === '待校閱'), n = (k: State) => all.filter((s) => s.state === k).length, order = readingOrder();
    let chapter = '';
    for (const s of due) { const c = order.get(s.section.id)!.chapter; if (c !== chapter) console.log(`\n${chapter = c}`); console.log(`  ${s.section.title}（${s.section.id}）　${s.fresh ? '新的一節' : s.cells ? `改了 ${s.cells.slice(0, 6).join('、')}${s.cells.length > 6 ? `……共 ${s.cells.length} 格` : ''}` : '合約以後改過'}`); }
    for (const f of unseen()) console.log(`\n設定「${f.id}」改過登記，還沒有每一處對照：bun run proof fact ${f.id}`);
    console.log(`\n待校閱 ${due.length} 節；校過 ${n('校過')} 節，只讀過前後 ${n('前後')} 節，還沒有照合約讀過的舊文字 ${n('舊文字')} 節`);
  } else if (cmd === 'check') {
    const { bad, look } = check()!;
    if (look.length) console.log(`要看一下，不擋：\n${look.map((l) => `  ${l}`).join('\n')}`);
    if (bad.length) stop(bad.join('\n'));
    console.log(`✓ ${factsOf(treeOf(null)).length} 條設定都對得上；劇本、旁白、線索沒有太早說破，地圖、問候、閒聊、商品照年級粗查過`);
  } else if (cmd === 'diff') {
    const one = args[0] ? sectionOf(treeOf(null), args[0]) : undefined;
    if (one) {
      const was = lastRead(one.id), t = treeOf(null);
      if (!was) stop('找不到上次讀的那一版，請整節連讀');
      const cells = changedCells(was, one);
      console.log(cells.length ? await impact(t, t, [{ id: one.id, was, now: one, cells }], []) : '這一節和上次讀的時候一樣');
    } else {
      const { was, now, files } = span(args[0]), list = touchedIn(was, now, files), text = await impact(was, now, list, files), whole = list.filter((x) => x.now && (!x.was || needsWhole(x.cells)));
      if (!text) stop('沒有改到故事的字');
      console.log(text);
      console.log(`\n────\n改到 ${list.length} 節 ${list.reduce((n, x) => n + x.cells.length, 0)} 格；要整節連讀 ${whole.length} 節，其他看前後就好`);
      const story = files.some((f) => /src\/content\/(story|quests|roads)\//.test(f));
      console.log(`記得跑：${['bun run content', ...(story && list.some((x) => x.cells.some((c) => JSON.stringify(c.now ?? '').includes('"en"') || JSON.stringify(c.was ?? '').includes('"en"'))) ? ['bun run voice'] : []), ...(files.some((f) => /content\/(maps|quests)\//.test(f)) ? ['bun run objects'] : []), 'bun run stats', 'python3 scripts/fonts/subset.py（有新的字時）'].join('、')}`);
      console.log('讀完一節就蓋章：bun run proof ok <劇本> --by 讀的人 --wrote 改的人 --saw "改過的格 對 對照的格"');
    }
  } else if (cmd === 'fact') {
    const facts = factsOf(treeOf(null)), f = facts.find((x) => x.id === args[0]), t = treeOf(null);
    if (!args[0]) for (const x of facts) console.log(`${x.id}　${x.say}（${x.cites.length} 處）${x.todo ? '　※ 還有沒對好的' : ''}`);
    else if (!f) stop(`沒有「${args[0]}」這條設定`);
    else if (flags.has('tidy')) writeFileSync(`${root}/data/canon/${f!.id}.json`, factText(f!));
    else if (flags.has('ok')) {
      clean();
      writeFileSync(`${root}/data/canon/${f!.id}.json`, factText({ ...f!, seen: { mark: markOf(f!), day: today(), by: safe(need('by')), saw: safe(need('saw')) } }));
      console.log(`✓ ${f!.id}：${f!.cites.length} 處都對照過了`);
    } else {
      console.log(f!.say);
      if (f!.todo) console.log(`  還沒對好：${f!.todo}`);
      for (const [a, k] of f!.steps ?? []) console.log(`  從 ${a} 起知道：${k}`);
      for (const h of f!.hide ?? []) console.log(`  「${h.word}」到 ${h.until} 才可以說${(h.but ?? []).map(([a, w]) => `；例外 ${a}（${w}）`).join('')}`);
      for (const [w, a] of f!.only ?? []) console.log(`  「${w}」只准印在 ${a}`);
      for (const [a, w] of f!.cites) { const all = textAt(t, a) ?? ''; console.log(`\n${a}　${w}\n  ${/\.(md|json)$/.test(a) ? all.split('\n').find((l) => l.includes(w))?.slice(0, 300) ?? '' : all.replace(/\n+/g, '\n  ')}`); }
    }
  } else if (cmd === 'ok') {
    const id = args[0] ?? stop(USE), now = sectionOf(treeOf(null), id) ?? stop(`沒有「${id}」這一節`), saw = safe(need('saw')), reader = safe(need('by')), writer = safe(need('wrote'));
    clean();
    const had = stampOf(id), was = lastRead(id), cells = changedCells(was, now), why = !was ? '沒有上次讀的那一版可以比' : !cells.length && !had?.reads.some((r) => r.whole) ? '還沒有人整節讀過' : needsWhole(cells), whole = flags.has('whole');
    if (why && !whole) stop(`${id} 要整節連讀（${why}）。從頭到尾讀完，再加上 --whole`);
    const bad = sawFaults(id, saw, cells, whole);
    if (bad.length) stop(bad.join('\n'));
    const read = { day: today(), reader, writer, whole, saw };
    writeFileSync(at(id), stampText(now, whole ? [read] : [...(had?.reads ?? []), read], whole ? [] : had?.notes));
    console.log(`✓ ${now.title}（${id}）${whole ? '整節連讀' : '讀過前後'}${reader === writer ? '。改的人自己讀的，doctor 會標出來；能換一個人再看一次更好' : ''}`);
  } else if (cmd === 'swap') {
    const pairs = args.map((a) => a.split('=') as [string, string]), base = baseline(), done: string[] = [], day = today();
    if (!pairs.length || pairs.some((p) => p.length !== 2)) stop(USE);
    if (!pairs.every(plainSwap)) stop('換字只給改名和統一用字用：四個字以內，不能是數目，也不能有「不、沒」。其他的要重讀');
    const by = safe(need('by')), left = pairs.map((p) => ({ p, at: leftOver(treeOf(null), p) })).filter((x) => x.at.length);
    if (left.length) stop(left.map(({ p, at: spots }) => `「${p[0]}」還有 ${spots.length} 個地方在用：${spots.slice(0, 12).join('、')}${spots.length > 12 ? '……' : ''}`).join('\n') + '\n全書都換完才算統一用字。要是只想改這幾句，請重讀、蓋章');
    for (const { section: s, state } of standings()) if (state === '待校閱') {
      const was = lastRead(s.id), had = stampOf(s.id);
      if (!was || !swapped(was, s, pairs)) continue;
      if (had) writeFileSync(at(s.id), stampText(s, had.reads, [...had.notes, swapNote(day, args, by, [s.id])])); else base.set(s.id, wholeOf(s));
      done.push(s.id);
    }
    if (done.length) writeFileSync(`${root}/${BASE}`, baseText(base, [...baseNotes(), swapNote(day, args, by, done)]));
    console.log(done.length ? `✓ ${done.length} 節只換了這組字，不必重讀，doctor 會列出來給人看一眼：${done.join('、')}` : '沒有哪一節只差這組字');
  } else if (cmd === 'adopt') {
    const ref = args[0] ?? stop(USE), t = treeOf(git(['rev-parse', ref]).trim()), base = baseline(), theirs = sectionsOf(t), done: string[] = [];
    if (t.read(BASE) !== undefined) stop(`${ref} 分出去的時候已經有合約了，改過的節要照規定讀過`);
    for (const { section: s, state } of standings()) { const x = theirs.get(s.id); if (state === '待校閱' && !stampOf(s.id) && x && wholeOf(x) === wholeOf(s)) { base.set(s.id, wholeOf(s)); done.push(s.id); } }
    if (done.length) writeFileSync(`${root}/${BASE}`, baseText(base, [...baseNotes(), `# 補記\t${today()}\t${git(['rev-parse', '--short=8', ref]).trim()}\t${done.length} 節`]));
    console.log(done.length ? `✓ 補記 ${done.length} 節舊文字：${done.join('、')}\n提交訊息請寫明補記了哪個分支` : '沒有要補記的');
  } else if (cmd === 'start') {
    if (existsSync(`${root}/${BASE}`)) stop('起點已經有了，只產生一次');
    const all = sectionsOf(treeOf(null));
    writeFileSync(`${root}/${BASE}`, baseText(new Map([...all.values()].map((s) => [s.id, wholeOf(s)])), [`# 合約開始那天每一節的指紋。只代表那天長這樣，不代表有人讀過\t${today()}\t${git(['rev-parse', '--short=8', 'HEAD']).trim()}`]));
    console.log(`✓ 起點：${all.size} 節`);
  } else console.log(USE);
}

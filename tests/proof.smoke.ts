/** 文字合約：改掉登記過的句子會擋、太早說破會擋、改了沒重讀看得出來，也不會多擋 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import { check, factFaults, factsOf, git, othersOf, printOf, root, rows, sectionOf, sectionsOf, textAt, tooEarly, tooEarlyOutside, treeOf, wholeOf, wordsIn, type Fact, type Section, type Tree } from '../scripts/proof-core.ts';
import { changedCells, impact, needsWhole, nudged, numbersIn, quotedIn, sameFew } from '../scripts/proof-diff.ts';
import { leftOver, plainSwap, readStamp, sawFaults, stampText, stateOf, swapNote, swapped, swapsLately } from '../scripts/proof.ts';

const real = treeOf(null), facts = factsOf(real), fact = (id: string) => facts.find((f) => f.id === id)!;
/** 換掉一個檔裡的字，不寫回硬碟 */
const edited = (file: string, was: string, now: string): Tree => { const old = real.read(file)!; expect(old.includes(was), `${file} 要有「${was}」`).toBe(true); return { ...treeOf(null), read: (f) => (f === file ? old.replaceAll(was, now) : real.read(f)) }; };
const only = (t: Tree, ...ids: string[]) => new Map(ids.map((id) => [id, sectionOf(t, id)!] as const));
const quest = (id: string) => `src/content/quests/${id}.json`, story = (id: string) => `src/content/story/${id}.json`;

// 改過登記還沒對照，只擋出版（doctor），不在這裡擋：不然一個人沒對照完，別人也不能提交
test('現在登記的設定，每一處原句都在，沒有太早說破', () => {
  expect(check()!.bad).toEqual([]);
  expect(facts.length).toBeGreaterThanOrEqual(20);
}, 20_000);
test('劇本裡孩子讀得到的字，每一句都算進某一格；以後加新欄位也不會漏', () => {
  const lost: string[] = [], han = /\p{Script=Han}/u;
  for (const s of sectionsOf(real).values()) {
    const have = new Set([...s.cells.values()].flatMap((v) => wordsIn(v).map(([, w]) => w)));
    const look = (x: unknown, at: string): void => { if (typeof x === 'string') { if (han.test(x) && !have.has(x)) lost.push(`${s.id}${at}：${x}`); } else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (at || k !== 'curriculum') if (!/\.remark$/.test(at) || k !== 'sources') look(v, `${at}.${k}`); }; // 課綱代號和出處網址，孩子看不到
    look(JSON.parse(real.read(s.file)!), '');
  }
  expect(lost.slice(0, 5)).toEqual([]);
}, 20_000);
test('證物、想起來的人太早說破，也會擋；改證物不會說成字沒有改', () => {
  const rule = [fact('ferry-name')], file = story('ch-g3-never-out'), t = edited(file, '"quote": "天剛黑，有個女人披著灰斗篷，從大門走出去', '"quote": "天剛黑，有個女人披著灰斗篷，從灰渡走出去');
  expect(tooEarly(t, rule, only(t, 'ch-g3-never-out'), false).join()).toContain('ch-g3-never-out/b08 太早說出「灰渡」');
  const c = changedCells(sectionOf(real, 'ch-g3-never-out'), sectionOf(t, 'ch-g3-never-out'));
  expect(c.map((x) => x.cell)).toEqual(['b08']);
  expect(wordsIn(c[0]!.now).some(([, w]) => w.includes('灰渡'))).toBe(true);
  const goose = JSON.parse(real.read(quest('q3-ferry-goose'))!) as { remembers: { note: string } }, g = edited(quest('q3-ferry-goose'), goose.remembers.note, '她在灰渡長大。');
  expect(tooEarly(g, rule, only(g, 'q3-ferry-goose'), false).join()).toContain('q3-ferry-goose/想起來的人 太早說出');
});
test('改長文一句，列出照抄這一句的證物；改證物，列出它是從哪裡抄的', () => {
  const s = sectionOf(real, 'ch-g3-never-out')!, p = s.cells.get('p01') as { text: string }, b = s.cells.get('b08') as { evidence: { quote: string }[] };
  expect(quotedIn(s, 'p01', p, { ...p, text: p.text.replace('從大門走出去，往北走', '從側門溜出去了') }).join()).toContain('b08　天剛黑');
  expect(quotedIn(s, 'p01', p, { ...p, text: `${p.text}天亮了。` })).toEqual([]);
  expect(quotedIn(s, 'b08', b, { ...b, evidence: b.evidence.map((e) => ({ ...e, quote: '換掉了' })) }).join()).toContain('p01　天剛黑');
});
test('地圖、問候、遺跡、想一想、閒聊、商品：低年級出現後來才能說的詞會擋，同一個年級的只提醒', () => {
  const C = 'src/content/', put = (file: string, was: string, word: string) => { const t = edited(C + file, was, word), { bad, look } = tooEarlyOutside(t, facts, [C + file]); return { bad: bad.join('\n'), look: look.join('\n') }; };
  expect(put('maps/millstone.json', '"name": "糧倉"', '"name": "灰渡的糧倉"').bad).toContain('maps/millstone.json#granary 太早說出「灰渡」');
  expect(put('folk/book-tower.json', '今天抄的第三張', '艾薇抄的第三張').look).toContain('艾薇'); // 六年級的地方，六年級才說破
  expect(put('folk/millstone.json', '"text": "', '"text": "艾薇').bad).toContain('太早說出「艾薇」');
  expect(put('traces/millstone.json', '鎮上好安靜', '灰渡好安靜').bad).toContain('灰渡');
  expect(put('ponder/g3.json', '艾妲小時候拉渡船', '艾妲小時候在灰渡').bad).toContain('灰渡');
  expect(put('overheard.json', '你的鞋帶鬆', '灰渡的鞋帶鬆').bad).toContain('灰渡');
  expect(put('goods/g3-1.json', '"text": "', '"text": "灰渡').bad).toContain('灰渡');
  expect(put('goods/g3-1.json', '"text": "', '"text": "{name}').bad).toContain('只准印在 m7-last-shift/d25');
  expect(put('maps/greyford.json', '"name"', '"name"')).toEqual({ bad: '', look: '' }); // 走到灰渡以後
}, 20_000);
test('劇本以外的內容檔，有中文的字也都查得到', () => {
  const lost = new Set<string>();
  for (const f of othersOf(real)) {
    const x = JSON.parse(real.read(f)!) as unknown, seen = new Set([...rows(x, f)].flatMap((r) => r.text.split('\n')));
    const look = (v: unknown, k: string): void => { if (typeof v === 'string') { if (/\p{Script=Han}/u.test(v) && !v.split('\n').every((l) => seen.has(l))) lost.add(`${f} ${k}`); } else if (v && typeof v === 'object') for (const [j, w] of Object.entries(v)) look(w, Array.isArray(v) ? k : j); };
    look(x, '');
  }
  expect([...lost]).toEqual([]);
}, 20_000);
test('提交時看的是準備提交的那一份：資料夾裡改回來了也會擋；改地圖會連主線那一章的目標一起查', () => {
  const dir = mkdtempSync(`${tmpdir()}/proof-`), had = { ...process.env }, objects = git(['rev-parse', '--path-format=absolute', '--git-path', 'objects']).trim();
  const run = (args: string[], input?: string) => { const r = spawnSync('git', args, { cwd: root, input, env: process.env, encoding: 'utf-8' }); expect(r.status, r.stderr).toBe(0); return r.stdout.trim(); };
  try {
    Object.assign(process.env, { GIT_INDEX_FILE: `${dir}/index`, GIT_OBJECT_DIRECTORY: `${dir}/objects`, GIT_ALTERNATE_OBJECT_DIRECTORIES: objects });
    mkdirSync(`${dir}/objects`); run(['read-tree', 'HEAD']); run(['add', '--', 'data/canon']); // 登記檔用現在的，合約剛併進來、還沒提交時也查得到
    const stage = (file: string, was: string, now: string) => { const text = real.read(file)!; expect(text).toContain(was); run(['update-index', '--add', '--cacheinfo', `100644,${run(['hash-object', '-w', '--stdin'], text.replace(was, now))},${file}`]); return check([file], treeOf(''))!.bad.join('\n'); };
    expect(stage(quest('m3-rope-count'), '我們七個人去量', '我們去灰渡量')).toContain('m3-rope-count/a10 太早說出「灰渡」');
    const goal = (JSON.parse(real.read('src/content/maps/millstone.json')!) as { beats: { objective: string }[] }).beats[0]!.objective;
    expect(stage('src/content/maps/millstone.json', goal, '去灰渡看看')).toContain('ch-g3-millstone-wall/第1步 太早說出「灰渡」');
    expect(check([quest('m3-rope-count')])!.bad).toEqual([]);
  } finally {
    for (const k of ['GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES']) if (had[k] === undefined) delete process.env[k]; else process.env[k] = had[k];
    rmSync(dir, { recursive: true, force: true });
  }
}, 20_000);
test('改掉登記過的七十六天，會擋，而且列出同一件事的其他格子', () => {
  const file = story('ch-g3-millstone-wall'), t = edited(file, '原來答案是七十六天', '原來答案是七十五天'), out = factFaults(t, facts, new Set([file])).join('\n');
  expect(out).toContain('ch-g3-millstone-wall/n12 找不到');
  for (const at of ['m3-line-46/a04', 'm3-rider-north/p02b', '線索:cl-winter-grain']) expect(out).toContain(at);
  expect(factFaults(edited(file, '全鎮每天吃三袋，可以', '全鎮每天吃三袋　可以'), facts, new Set([file]))).toEqual([]); // 只改標點不擋
});
test('只改設定集也會擋', () => {
  expect(factFaults(edited('WORLD.md', '沒有意志，也不是怪物', '會咬人'), facts, new Set(['WORLD.md'])).join('\n')).toContain('ch-g4-eighth-well/a05');
});
test('太早說出「灰渡」會擋；唯一的例外、到期以後的、國一才看得到的線索答案不擋', () => {
  const rule = [fact('ferry-name')], bad = (t: Tree, notes: boolean, ...ids: string[]) => tooEarly(t, rule, only(t, ...ids), notes);
  expect(bad(edited(quest('m3-rider-north'), '別的地方也有東西不見了', '灰渡不見了'), false, 'm3-rider-north').join()).toContain('m3-rider-north/f12 太早說出「灰渡」');
  expect(bad(edited(story('ch-g5-silent-granary'), '不是我一個人裁的', '不是灰渡裁的'), false, 'ch-g5-silent-granary').join()).toContain('/n08'); // 念過一次以後還是不能說
  expect(bad(real, false, 'ch-g5-silent-granary', 'm6-i-do-not-agree', 'm7-beds-and-boats')).toEqual([]);
  const sylvie = 'src/content/clues/g3.json';
  expect(textAt(real, '線索:cl-sylvie')).toContain('灰渡'); // 放在三年級的檔，國一才翻得開
  expect(bad(real, true)).toEqual([]);
  expect(bad(edited(sylvie, '再走三天就到了', '再走三天就到灰渡了'), true).join()).toContain('線索:cl-blank');
});
test('孩子的名字只能印在一格', () => {
  const t = edited(quest('m3-rider-north'), '別的地方也有東西不見了', '{name}也不見了');
  expect(tooEarly(t, [fact('player-name')], only(t, 'm3-rider-north'), false).join()).toContain('只准印在 m7-last-shift/d25');
});
test('登記檔寫錯會擋：位置不存在、只有一處', () => {
  const f = fact('mill-grain'), wrong = (x: Partial<Fact>) => factFaults(real, [{ ...f, ...x }]).join('\n');
  expect(wrong({ steps: [['m3-line-46/zzz', '假的']] })).toContain('找不到 m3-line-46/zzz');
  expect(wrong({ cites: f.cites.slice(0, 1) })).toContain('至少兩處');
});

const ID = 'm3-rider-north', now = sectionOf(real, ID)!, read = (whole: boolean) => ({ day: '2026-12-27', reader: '甲', writer: '乙', whole, saw: '' });
const change = (s: Section, cell: string, put: (n: Record<string, unknown>) => Record<string, unknown>): Section => ({ ...s, cells: new Map([...s.cells].map(([k, v]) => [k, k === cell ? put(structuredClone(v) as Record<string, unknown>) : v])) });
test('改一句沒有登記的台詞就待校閱，讀完蓋章才算數；只讀前後不會說成整節讀過', () => {
  const after = change(now, 'f12', (n) => ({ ...n, text: '換了一句' })), base = wholeOf(now), stamp = (s: Section, w: boolean) => readStamp(stampText(s, [read(w)]));
  expect(stateOf(base, undefined, base)).toBe('舊文字');
  expect(stateOf(wholeOf(after), undefined, base)).toBe('待校閱');
  expect(stateOf(wholeOf(after), stamp(after, false), base)).toBe('前後');
  expect(stateOf(wholeOf(after), stamp(after, true), base)).toBe('校過');
  expect(stateOf(wholeOf(now), undefined, undefined)).toBe('待校閱'); // 新的一節
  expect(changedCells(now, after).map((c) => c.cell)).toEqual(['f12']);
  expect(needsWhole(changedCells(now, after))).toBe('');
});
test('改表情、獎勵多少，不必重讀；改旗標、改去向，要重讀', () => {
  const same = (put: (n: Record<string, unknown>) => Record<string, unknown>) => wholeOf(change(now, 'f12', put)) === wholeOf(now);
  expect(same((n) => ({ ...n, expr: 'smile' }))).toBe(true);
  const pay = (kind: string, x: object) => printOf({ type: 'line', effects: [{ kind, ...x }] });
  expect(pay('coins', { amount: 5 })).toBe(pay('coins', { amount: 9 }));
  expect(pay('flag', { flag: 'a' })).not.toBe(pay('flag', { flag: 'b' }));
  expect(same((n) => ({ ...n, next: 'f01' }))).toBe(false);
  expect(needsWhole(changedCells(now, change(now, 'f12', (n) => ({ ...n, next: 'f01' }))))).toContain('接到別的地方');
});
test('兩個人各改一格、各自蓋章，就算合併時沒有衝突，也不會變成校過', () => {
  const a = change(now, 'f12', (n) => ({ ...n, text: '甲改的' })), b = change(now, 'a03y', (n) => ({ ...n, text: '乙改的' })), both = change(a, 'a03y', (n) => ({ ...n, text: '乙改的' }));
  const B = stampText(b, [read(true)]).split('\n'), base = stampText(now, [read(true)]).split('\n');
  const merged = stampText(a, [read(true)]).split('\n').map((l, i) => (l === base[i] ? B[i]! : l)).join('\n'); // 每一行都收下有改的那一邊
  expect([...readStamp(merged).prints].every(([k, v]) => printOf(both.cells.get(k)) === v)).toBe(true); // 一格一格看都對
  expect(stateOf(wholeOf(both), readStamp(merged), undefined)).toBe('待校閱');
});
test('蓋章要寫出真的對照過的格子', () => {
  const cells = changedCells(now, change(now, 'f12', (n) => ({ ...n, text: '換了一句' }))), bad = (saw: string, whole = false) => sawFaults(ID, saw, cells, whole).join('；');
  expect(bad('整節讀完沒有問題了')).not.toBe('');
  expect(bad('f12 對 zz99')).toContain('找不到 zz99');
  expect(bad('a03y 對 p02b')).toContain('f12 沒有寫到');
  expect(bad('f12 對 ch-g4-eighth-well/a05')).toBe('');
  expect(bad('f12 對 a03y', true)).toContain('至少寫三組');
});
test('整節只換了一組字，不必重讀；多改一個字就不算', () => {
  const put = (a: string, b: string) => { const t = edited(quest(ID), a, b); return sectionOf(t, ID)!; };
  expect(swapped(now, put('白蝕', '白化'), [['白蝕', '白化']])).toBe(true);
  expect(swapped(now, change(put('白蝕', '白化'), 'a03y', (n) => ({ ...n, text: '多改的' })), [['白蝕', '白化']])).toBe(false);
  for (const p of [['席恩', 'Sean'], ['扣子', '釦子'], ['Shawn', 'Sean']] as const) expect(plainSwap(p), p[0]).toBe(true);
  for (const p of [['七十六', '七十五'], ['不會', '會'], ['也有東西', '也有好多東西'], ['can', "can't"], ['白蝕', '']] as const) expect(plainSwap(p), p[0]).toBe(false);
});
test('全書都換完才算統一用字；只改這幾句的意思，要重讀。換過的字留下是誰換的', () => {
  expect(leftOver(real, ['去年', '明年']).length).toBeGreaterThan(0);
  expect(leftOver(real, ['歡呼', '難過']).length).toBeGreaterThan(0);
  expect(leftOver(real, ['從來沒有寫過的詞', '新的詞'])).toEqual([]);
  expect(leftOver(edited(quest(ID), '小布', '小布布'), ['小布', '小布布']).some((x) => x.startsWith(`${ID}/`))).toBe(false); // 新字包含舊字，也看得出換完了
  const note = swapNote('2999-01-01', ['波頓=波登'], '甲', ['q3-x', 'm3-y']);
  expect(swapsLately(['# 別的', note])).toEqual(['波頓=波登（甲，2999-01-01）：q3-x、m3-y']);
});
test('七個人改成八個人，列出同一節寫著七個的那一句；阿拉伯數字也認得', () => {
  const s = sectionOf(real, 'm3-rope-count')!, out = sameFew(s, 'a10', '我們七個人去量！', '我們八個人去量！');
  expect(out.join('\n')).toContain('b10　七個孩子各算各的');
  expect(out.length).toBeLessThanOrEqual(6);
  expect([...numbersIn('1 月 22 日，來了 3,200 人')]).toEqual(['1月', '22日', '3200人']);
  expect([...numbersIn('第七個孩子和一個大人，住了三個月、十七個房間', true)]).toEqual(['第七個']);
});
test('只差一兩個字、不是改數目，就不猜哪裡在說同一件事', () => {
  expect(nudged('他們往南，搭車半日就到了', ['他們往南半日就到了'])).toBe(true);
  expect(nudged('倉裡有三袋麥子', ['倉裡有四袋麥子'])).toBe(false);
  expect(nudged('整句話都換過了', ['原來寫的是別的事情'])).toBe(false);
});
test('改到以前校閱時對照過的格子，會提醒是哪一節', async () => {
  const id = 'ch-g4-eighth-well', was = sectionOf(real, id)!, after = change(was, 'a05', (n) => ({ ...n, text: '換了一句' })), now: Tree = { ...treeOf(null), list: (d) => (d === 'data/proof' ? ['data/proof/m3-rider-north.tsv'] : real.list(d)), read: (f) => (f === 'data/proof/m3-rider-north.tsv' ? '# 讀\t2026-12-27\t甲\t乙\t讀過前後\tf12 對 ch-g4-eighth-well/a05\n' : real.read(f)) };
  expect(await impact(real, now, [{ id, was, now: after, cells: changedCells(was, after) }], [])).toContain('以前校閱時對照過：m3-rider-north/f12（甲，2026-12-27）');
}, 20_000);
test('提交和合併都會自動查：package.json 的兩個掛鉤都在', async () => {
  const hooks = (await Bun.file(`${root}/package.json`).json())['simple-git-hooks'];
  expect(hooks['pre-commit']).toContain('scripts/precommit-test.ts');
  expect(hooks['pre-merge-commit']).toContain('scripts/proof.ts check');
});
test('遊戲沒有帶到合約的資料，下載不會變大', async () => {
  for await (const f of new Glob('src/**/*.{ts,tsx,css,html,json}').scan(root)) expect(/data\/(canon|proof)|scripts\/proof|proof-(core|diff)/.test(await Bun.file(`${root}/${f}`).text()), f).toBe(false);
});

/** Smoke：蛋裡聽見的名字、孩子替龍取的名字、沿途的稱呼、牠認定的真名（issue #33 第十、十一題 C） */
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { voiceLines } from '../scripts/list-voice.ts';
import { silent, type StoryNode } from '../src/content/schema.ts';
import { TABLE } from '../src/engine/closing.ts';
import { ASKED, askName } from '../src/engine/crest.ts';
import { called, callOf, named, NAME_MAX, orDragon, petName, tidy, UNNAMED } from '../src/engine/names.ts';
import { has } from '../src/engine/quest.ts';
import { retell, turnOf } from '../src/engine/retell.ts';
import { statsOf } from '../src/engine/stats.ts';
import { apply, type GameAction } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { adoptPet, batchSchema, dragonIn, settleBatch } from '../src/save/server.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { PEOPLE } from '../src/ui/art.ts';
import { content, folkName, lookup, overheard, plateOf, quests, scriptOf, zones } from '../src/ui/content.ts';
import { memory } from '../src/ui/knight.ts';
import { shotsOf } from '../src/ui/shots.ts';
import '../src/ui/packs-all.ts';

const NOW = new Date('2026-12-26T03:00:00Z'), GO = 'ch-g0-last-line', TEN = 'm3-ten-steps', SHIFT = 'm7-last-shift';
const run = (save: SaveData, ...actions: GameAction[]) => actions.reduce((s, a) => apply(s, a, NOW, content).save, save);
const names = (s: SaveData) => [s.player.name, s.dragon.name];
const texts = (n: StoryNode) => ('text' in n ? n.text : '');
const all = [...new Set(zones.filter((z) => z.id !== 'x').map((z) => z.story)), ...quests.map((q) => q.questId)].map((id) => scriptOf(id));
/** 照進度從 at 一路往下走，選擇走 pick */
const walk = (id: string, at: string, p: SaveData['progress'], pick = 0, stop?: string): string[] => {
  const { nodes } = scriptOf(id), out: string[] = [];
  for (let k: string | undefined = at; k && k !== stop && !out.includes(k);) {
    out.push(k);
    const n: StoryNode = nodes[k]!;
    k = n.type === 'choice' ? n.options[pick]!.next : n.type === 'branch' ? (has(p, n.if.flag) ? n.then : n.else) : 'next' in n ? n.next : undefined;
  }
  return out;
};
const done = (...ids: string[]) => { const s = defaultSave(); for (const id of ids) s.progress.story[id] = { beat: 9, at: null, ending: 'z', turns: [] }; return s; };
const TITLES = [['m3-growing-granary', '圈圈', 'n07', 'thomas'], ['m3-lamps-by-turns', '三條魚', 'n09', 'tilly'], ['m5-count-together', '小小聲', 'n11', 'glenn']] as const;

test('新檔：先小聲告訴蛋裡的聲音，再替龍取名字；兩條路都會經過，不會一次填兩格', () => {
  const first = walk(GO, 'a06', defaultSave().progress, 0, 'b00');
  for (const pick of [0, 1, 2]) expect(walk(GO, 'a06', defaultSave().progress, pick, 'b00').slice(-5)).toEqual(['a08', 'a08b', 'a08c', 'a08d', 'a09', 'a10'].slice(-5));
  expect(first).not.toContain('b11e');
  for (const pick of [0, 1]) expect(walk(GO, 'b10', defaultSave().progress, pick, 'b13').slice(2)).toEqual(['b11c', 'b11d', 'b11e', 'b11f', 'b11g', 'b11h', 'b12']);
  expect(walk(GO, 'b03', defaultSave().progress, 0, 'b05')).toEqual(['b03', 'b03b', 'b04']);
  const { nodes } = scriptOf(GO);
  expect([nodes.a08c, nodes.b11e]).toMatchObject([{ keep: 'name', first: true }, { keep: 'dragon' }]);
  const s = run(defaultSave(), { type: 'sign', name: ' 小魚 ', first: true }, { type: 'callDragon', name: ' 栗子' });
  expect(names(s)).toEqual(['小魚', '栗子']);
  expect(names(parseSave(JSON.parse(JSON.stringify(s))))).toEqual(['小魚', '栗子']);
});
test('先叫小龍也走得下去；空白、太長、預設的名字都不會蓋掉自己取的', () => {
  expect(petName(defaultSave().dragon)).toBe('');
  const s = run(defaultSave(), { type: 'callDragon', name: '栗子' });
  expect(run(s, { type: 'callDragon', name: '   ' }).dragon.name).toBe('栗子');
  expect(run(s, { type: 'callDragon', name: '一二三四五六七八九十一二三四' }).dragon.name).toHaveLength(NAME_MAX);
  expect(tidy('一二三四五六七八九十一🐉')).toBe('一二三四五六七八九十一');
  // 第一次報名字只收一次；改稱呼要到輪值表親手簽
  const told = run(defaultSave(), { type: 'sign', name: '小魚', first: true });
  expect(run(told, { type: 'sign', name: '阿光', first: true }).player.name).toBe('小魚');
  const signed = run(told, { type: 'sign', name: '林小魚' });
  expect(signed.player.name).toBe('林小魚');
  // 不留歷次的稱呼
  expect(JSON.stringify(signed).replaceAll('林小魚', '')).not.toContain('小魚');
});
test('真的替牠取名「小傢伙」，照樣印出來；還沒取的照舊叫小龍', () => {
  const s = run(defaultSave(), { type: 'callDragon', name: ' 小傢伙 ' }), again = parseSave(JSON.parse(JSON.stringify(s)));
  for (const { dragon } of [s, again]) expect([dragon.name, dragon.named, petName(dragon), callOf(dragon)]).toEqual(['小傢伙', true, '小傢伙', '小傢伙']);
  expect([defaultSave().dragon.named, callOf(run(defaultSave(), { type: 'callDragon', name: '  ' }).dragon)]).toEqual([false, '小龍']);
  // 前後端一起送的那一條路也記得住
  const sent = settleBatch(defaultSave(), { id: '1', actions: [{ type: 'callDragon', name: '小傢伙' }] }, NOW, content).save;
  expect(callOf(parseSave(JSON.parse(JSON.stringify(sent))).dragon)).toBe('小傢伙');
  // 畫面拿名字一律走 petName 或 callOf，不直接印 dragon.name；mishaps 要遮掉名字，才讀原來那一格
  const raw = ['src/ui', 'assets/battle'].flatMap((d) => [...new Bun.Glob(`${d}/**/*.{ts,tsx}`).scanSync('.')]).filter((f) => /\bdragon\??\.name\b/.test(readFileSync(f, 'utf8')));
  expect(raw).toEqual(['src/ui/mishaps.ts']);
});
test('沒有「取過名字」那一格的舊存檔：名字不是預設的就算取過，其他都照舊', () => {
  for (const [name, want] of [['栗子', true], ['小龍', true], [UNNAMED.dragon, false]] as const) {
    const old = JSON.parse(JSON.stringify(defaultSave())); old.dragon.name = name; delete old.dragon.named;
    expect(parseSave(old).dragon).toEqual({ ...old.dragon, named: want });
  }
  const files = ['v1-midgame', 'v2-midgame', 'v3-first-install', '0.4.0', '0.5.0', '0.6.0', '0.6.9', '0.6.17', '0.6.18'];
  for (const f of files) { const old = JSON.parse(readFileSync(`dev-saves/legacy/${f}.json`, 'utf8')), s = parseSave(old); expect([f, s.dragon.name, s.dragon.named]).toEqual([f, old.dragon.name, old.dragon.name !== UNNAMED.dragon]); }
});
test('認名以前還沒取名字，只問一次；取過的、讀到一半的、走完的都不打斷', () => {
  const fresh = defaultSave(), ask = TABLE.quest;
  expect([askName(fresh, ask), askName(fresh, GO), askName(fresh, SHIFT)]).toEqual([true, false, false]);
  for (const name of ['栗子', '小傢伙']) expect(askName(run(fresh, { type: 'callDragon', name }), ask)).toBe(false);
  // 先不要：記下來，關掉再打開也不問
  const later = parseSave(JSON.parse(JSON.stringify(run(fresh, { type: 'flag', flag: ASKED }))));
  expect([askName(later, ask), callOf(later.dragon)]).toEqual([false, '小龍']);
  // 舊存檔停在這一幕的任何一格，都直接接著讀
  for (const at of [null, 'a01', 'n05', 'n16', 'z01']) for (const beat of [0, 1]) {
    const half = JSON.parse(JSON.stringify(fresh)); delete half.dragon.named; half.progress.story[ask] = { beat, at, ending: null, turns: [] };
    expect(askName(parseSave(half), ask)).toBe(false);
  }
  const over = defaultSave(); over.progress.story[ask] = { beat: 9, at: null, ending: 'z', turns: [] };
  expect(askName(over, ask)).toBe(false);
});
test('伺服器：驗證長度，不收空的；同一批重送不會再改', () => {
  const send = (raw: unknown, id: string, ...actions: unknown[]) => settleBatch(raw, { id, actions }, NOW, content).save;
  const a = send(defaultSave(), '1', { type: 'sign', name: '小魚', first: true }, { type: 'callDragon', name: '栗子' });
  expect(names(a)).toEqual(['小魚', '栗子']);
  expect(names(send(a, '1', { type: 'callDragon', name: '別的' }))).toEqual(['小魚', '栗子']);
  for (const name of ['', '一'.repeat(NAME_MAX + 1), 3]) expect(batchSchema.safeParse({ id: 'x', actions: [{ type: 'callDragon', name }] }).success).toBe(false);
});
test('{name}、{dragon} 只換一遍，名字裡有怪字也照原樣印', () => {
  expect(named('「{dragon}！」{name}喊。', { name: '$&', dragon: '{name}' })).toBe('「{name}！」$&喊。');
});
test('孩子的名字全書只印在尾聲那一格，龍的名字不念出聲；語音清單、手札、提示都沒有', () => {
  const at = (key: string) => all.flatMap((s) => Object.entries(s.nodes).filter(([, n]) => JSON.stringify(n).includes(key)).map(([id]) => `${s.id}/${id}`));
  expect(at('{name}')).toEqual([`${SHIFT}/d25`]);
  // 用名字叫牠的句子，每一句都在 docs/dragon-name.md 說過為什麼
  const doc = readFileSync(`${import.meta.dir}/../docs/dragon-name.md`, 'utf8'), node = (key: string) => { const [id, n] = key.split('/') as [string, string]; return scriptOf(id).nodes[n]!; };
  const listed = doc.split('## 3.')[0]!.split('\n').flatMap((l) => { let id = ''; return [...l.matchAll(/`((?:ch-g|m|q)[0-9][a-z0-9-]*)`|\b([a-z]\d\d[a-z]?)\b/g)].flatMap((m) => (m[1] ? (id = m[1], []) : id ? [`${id}/${m[2]}`] : [])); });
  for (const key of at('{dragon}')) if (![`${GO}/b11f`, `${TABLE.quest}/n16`].includes(key)) expect(listed).toContain(key);
  // 英文寫了名字才不念。只有中文換名字的句子，配音照舊
  const inEn = at('{dragon}').filter((key) => JSON.stringify((node(key) as { en?: string }).en ?? '').includes('{dragon}'));
  expect(inEn.sort()).toEqual([`${GO}/b11f`, `${TABLE.quest}/n16`]);
  for (const key of [...at('{name}'), ...inEn]) expect(silent(undefined, node(key))).toBe(true);
  for (const key of at('{dragon}').filter((k) => !inEn.includes(k))) expect([key, silent(scriptOf(key.split('/')[0]!).quest?.hush, node(key))]).toEqual([key, false]);
  expect(voiceLines()).not.toMatch(/\{(name|dragon)\}/);
  // 除了劇本，畫面只有 desk 和電子小說拿得到孩子的名字；小說只拿來換劇本裡那一格的 {name}
  const ui = [...new Bun.Glob('src/{ui,host,engine}/**/*.{ts,tsx}').scanSync(`${import.meta.dir}/..`)].filter((f) => readFileSync(`${import.meta.dir}/../${f}`, 'utf8').includes('player.name'));
  // 檢查面板和出錯頁的「複製回報」要知道名字，才能從回報裡遮掉；遮不遮得乾淨由 doctor.smoke.ts 檢查
  expect(ui.sort()).toEqual(['src/ui/App.tsx', 'src/ui/book/Reader.tsx', 'src/ui/mishaps.ts']);
  expect(readFileSync(`${import.meta.dir}/../src/ui/mishaps.ts`, 'utf8').split('\n').filter((l) => l.includes('player.name')).map((l) => l.slice(0, 22))).toEqual(['export const namesIn =']);
  expect(readFileSync(`${import.meta.dir}/../src/ui/book/Reader.tsx`, 'utf8').match(/player\.name|names\.name/g)).toEqual(['player.name']);
  // 小龍叫對名字那一格：不印，也不說有幾個字
  expect(texts(scriptOf(GO).nodes.b03b!)).not.toMatch(/[一二兩三四五六七八九十]個字|\{/);
});
test('名牌：取了名字就用名字，還沒取寫「小龍」；取名以前那幾格照舊，尾聲的「龍」不變', () => {
  for (const none of ['', ' ']) expect(orDragon(none)).toBe('小龍');
  expect(callOf(defaultSave().dragon)).toBe('小龍');
  const go = scriptOf(GO), before = Object.entries(go.nodes).filter(([, n]) => n.type === 'line' && n.speaker === 'dragon').map(([id]) => id);
  for (const name of ['光', '一二三四五六七八九十一二', '$&{name}', '蜘蛛']) {
    for (const id of before) expect([id, plateOf('dragon', go, id, name)]).toEqual([id, id < 'b11d' ? '小龍' : name]);
    expect(plateOf('dragon', scriptOf(SHIFT), 'd17', name)).toBe(name);
    // 有的劇本 cast 寫了「小龍」，一樣要用名字
    expect(plateOf('dragon', scriptOf('q7-robbie-age'), 'a01', name)).toBe(name);
    expect(plateOf('dragon', scriptOf('m7-pick-up-the-pen'), 'a01', name)).toBe('龍');
    expect(called('{dragon}，你去坐那邊。', name)).toBe(`${name}，你去坐那邊。`);
    // 沒有劇本的地方（路上聽見、想一想）看這本書
    memory.dragon = name; expect(plateOf('dragon')).toBe(name); memory.dragon = '';
  }
  expect(before.filter((id) => id < 'b11d').length).toBeGreaterThan(0);
  expect([plateOf('dragon'), plateOf('sylvie')]).toEqual(['小龍', '希爾薇']);
  // 旁白不替名牌說破什麼：全書用名字的只有名牌、第 2 節的句子和 n16
  expect(JSON.stringify(scriptOf('m7-pick-up-the-pen').nodes)).not.toContain('{dragon}');
});
test('牠躺在晚梨村休息時，名牌和按鈕也用名字；別的東西照原樣', () => {
  const lying = quests.flatMap((q) => q.adds ?? []).filter((o) => o.kind === 'npc' && PEOPLE[o.name] === 'dragon');
  expect(lying.map((o) => o.id)).toEqual(['dragon-resting']);
  for (const name of ['', '光', '一二三四五六七八九十一二']) {
    memory.dragon = name;
    expect(lying.map((o) => folkName(o.name))).toEqual([name || '小龍']);
    expect(folkName('小龍的鼓')).toBe('小龍的鼓');
  }
  memory.dragon = '';
  // 地圖上的人名都要走 folkName，不直接印物件的 name
  for (const f of ['Telling', 'Nearby', 'Guide', 'TownMap']) expect([f, readFileSync(`src/ui/${f}.tsx`, 'utf-8').includes('folkName(')]).toEqual([f, true]);
});
test('聽寫、前情提要、插圖回顧都不會印出 {dragon}', () => {
  memory.dragon = '光';
  for (const key of ['q5-water-looks-back/a04', 'q6-pot-in-the-air/b02']) expect(lookup(`listen:${key}`)!.explanation).toContain('光，');
  expect(shotsOf(quests.map((q) => q.questId), {}).map((s) => s.words).join('')).not.toContain('{');
  memory.dragon = '';
});
test('重讀序章只是翻書：不會再問，存檔不變；舊存檔已經走過的，不會被拉回去', () => {
  const { nodes, beats } = scriptOf(GO), turns = beats.flatMap((b) => walk(GO, b.at, defaultSave().progress, 0, b.until)).flatMap((k) => { const n = nodes[k]!; return n.type === 'choice' ? [turnOf(n.options[0]!.next, 0)] : n.type === 'branch' ? [n.else] : []; });
  const old = defaultSave(); old.progress.story[GO] = { beat: beats.length, at: null, ending: 'x', turns };
  const raw = JSON.parse(JSON.stringify(old)); delete raw.pet;
  const s = parseSave(raw), told = retell(scriptOf(GO), s.progress.story[GO]).map((t) => t.id);
  expect(s.progress.story[GO]).toEqual(old.progress.story[GO]!);
  expect(names(s)).toEqual([UNNAMED.player, UNNAMED.dragon]);
  expect(told).toEqual(expect.arrayContaining(['a08c', 'b11e', 'b12', 'b13']));
  // 停在序章半路的舊存檔，照原來那一格接下去
  const half = parseSave({ ...raw, progress: { ...raw.progress, story: { [GO]: { beat: 1, at: 'b12', ending: null, turns: ['a08/2', 'b11b/1'] } } } });
  expect(half.progress.story[GO]!.at).toBe('b12');
  expect(walk(GO, 'b12', half.progress, 0, 'b13')).toEqual(['b12']);
});
test('切換書本：三本各叫各的', () => {
  const books = [['小魚', '栗子'], ['阿光', '閃電']].map(([a, b]) => run(defaultSave(), { type: 'sign', name: a!, first: true }, { type: 'callDragon', name: b! }));
  expect([...books, defaultSave()].map(names)).toEqual([['小魚', '栗子'], ['阿光', '閃電'], [UNNAMED.player, UNNAMED.dragon]]);
});
test('龍巢那一隻的名字分開放；舊存檔的兩邊都照舊', () => {
  const raw = JSON.parse(JSON.stringify(run(defaultSave(), { type: 'callDragon', name: '栗子' }))); delete raw.pet;
  const old = parseSave(raw);
  expect([old.dragon.name, old.pet.name]).toEqual(['栗子', '栗子']);
  const fresh = run(defaultSave(), { type: 'callDragon', name: '栗子' }), room = fresh.dragon.location, seen = (s: SaveData) => { const d = dragonIn(s, room); return d.here && d.name; };
  expect([fresh.pet.name, seen(fresh)]).toEqual(['', UNNAMED.dragon]);
  const nest = adoptPet(fresh, { name: '米米', hunger: 41 });
  expect([nest.dragon.name, nest.pet.name, seen(nest)]).toEqual(['栗子', '米米', '米米']);
  expect(parseSave(JSON.parse(JSON.stringify(nest))).pet.name).toBe('米米');
});
test('沿途的稱呼：做過那件事才有，路上的話和認名那一段用同一個條件', () => {
  const nodes = scriptOf(TABLE.quest).nodes;
  for (const [quest, title, node, person] of TITLES) {
    const talk = overheard.overheard.flatMap((e) => e.talks).filter((t) => t.lines.some((l) => l.text.includes(title)));
    expect(talk.map((t) => t.needs)).toEqual([[`done:${quest}`]]);
    expect(texts(nodes[node]!)).toContain(title);
    const gate = Object.values(nodes).find((n) => n.type === 'branch' && n.then === node);
    expect(gate).toMatchObject({ if: { flag: `done:${quest}` }, late: true });
    const said = quests.flatMap((q) => (q.changes ?? []).filter((c) => JSON.stringify(c.talk).includes(`「${title}」`)).map((c) => [q.questId, c.object]));
    expect(said).toEqual([[quest, person]]);
  }
});
test('認定真名：九點以前，三條結局都會經過；有沒有稱呼都讀得通', () => {
  const said = (s: SaveData) => walk(TABLE.quest, 'a01', s.progress, 0, TABLE.at);
  const none = said(defaultSave()), full = said(done(TEN, ...TITLES.map((t) => t[0])));
  expect(none.filter((k) => ['n07', 'n09', 'n11', 'n16', 'n18', 'n19'].includes(k))).toEqual(['n16', 'n19']);
  expect(full.filter((k) => ['n07', 'n09', 'n11', 'n16', 'n18', 'n19'].includes(k))).toEqual(['n07', 'n09', 'n11', 'n16', 'n18']);
  // 三條路都從桌邊出去，認名在桌子前面
  for (const road of Object.values(TABLE.roads)) expect(walk(TABLE.quest, road.pick, defaultSave().progress)).not.toContain('n16');
  // 回到桌邊重選，不會再認一次
  expect(Object.values(scriptOf(TABLE.quest).nodes).filter((n) => 'next' in n && n.next === 'n01')).toHaveLength(1);
  // 舊存檔沒有記這幾個岔路，往回看也不會斷
  const told = retell(scriptOf(TABLE.quest), { beat: 1, at: 'z01', ending: null, turns: [] }).map((t) => t.id);
  expect(told).toContain('n16');
});
test('認名、稱呼都不說破尾聲與龍巢', () => {
  const nodes = scriptOf(TABLE.quest).nodes, told = Object.entries(nodes).filter(([k]) => /^n\d/.test(k)).map(([, n]) => JSON.stringify(n)).join('');
  expect(told).not.toMatch(/後代|祖先|龍巢|念書|一百年|灰渡|尾聲/);
});
test('名字不影響力氣、進化與進度', () => {
  const a = defaultSave(undefined, 3, NOW), b = run(a, { type: 'sign', name: '小魚', first: true }, { type: 'callDragon', name: '栗子' });
  const stats = (s: SaveData) => statsOf(s, { slash: 0, breath: 0 });
  expect(stats(b)).toEqual(stats(a));
  expect({ ...b.dragon, name: '', named: false }).toEqual({ ...a.dragon, name: '' });
  expect([b.progress, b.inventory]).toEqual([a.progress, a.inventory]);
});
test('三暑喊名字和國一簽名照舊', () => {
  expect(texts(scriptOf(TEN).nodes.t02!)).toContain('那是你的名字。');
  const { nodes } = scriptOf(SHIFT);
  expect(nodes.a44).toMatchObject({ type: 'write', keep: 'name' });
  expect(nodes.a44).not.toHaveProperty('first');
  expect([texts(nodes.d25!), texts(nodes.d26!)]).toEqual(['{name}。', '你說：「在。」']);
  expect(texts(scriptOf('m7-close-from-outside').nodes.a16!)).toContain('小龍的名字呢？');
});

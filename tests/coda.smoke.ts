import { expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { silent, storyChapterSchema } from '../src/content/schema.ts';
import { apply } from '../src/save/actions.ts';
import { defaultSave } from '../src/save/types.ts';
import { content, foeById, scriptOf, zoneById } from '../src/ui/content.ts';
import { named } from '../src/engine/names.ts';
import { retell } from '../src/engine/retell.ts';
import { rival, type Fight } from '../src/ui/flow.ts';
import '../src/ui/packs-all.ts';
import { objectsOf } from '../src/engine/map.ts';
import { viewOf } from '../src/ui/aims.ts';
import { Retelling } from '../src/ui/Retelling.tsx';
import { StoryPanel } from '../src/ui/StoryPanel.tsx';
import { BACK, BLANK, forgottenIn, her, memory, SHUT, veil } from '../src/ui/knight.ts';

const end = { type: 'ending', endingId: 'e1', title: '完', entry: '字'.repeat(50) };
const parse = (node: object) => storyChapterSchema.safeParse({ chapterId: 'x', title: 'x', status: 'draft', gradeBand: [7, 7], unlock: { type: 'always' }, startNode: 'a', nodes: { a: { ...node, next: 'z' }, z: end } });
const recall = { type: 'recall', prompt: '把名字填回去', answer: '希爾薇', tiles: ['艾', '薇', '希', '爾', '塔'], miss: '再看看緞帶。', explanation: '門開了。' };

test('填回名字：字卡一定湊得出答案', () => {
  expect(parse(recall).success).toBe(true);
  expect(parse({ ...recall, almost: [{ text: '艾薇', reply: '她應了一聲。' }] }).success).toBe(true);
  expect(parse({ ...recall, tiles: ['艾', '薇', '希', '塔'] }).success).toBe(false);
  expect(parse({ ...recall, almost: [{ text: '羅德', reply: '？' }] }).success).toBe(false);
});
test('簽名只印在旁白和台詞裡', () => {
  expect(parse({ type: 'narration', text: '牠叫了一聲：「{name}。」' }).success).toBe(true);
  expect(parse({ type: 'order', prompt: '{name}先做什麼？', items: ['一', '二', '三'], explanation: '好' }).success).toBe(false);
  expect(named('牠叫了一聲：「{name}。」', { name: '小魚', dragon: '' })).toBe('牠叫了一聲：「小魚。」');
  const { save } = apply(defaultSave(), { type: 'sign', name: '  小魚 ' }, new Date(), content);
  expect(save.player.name).toBe('小魚');
  expect(apply(save, { type: 'sign', name: '  ' }, new Date(), content).save.player.name).toBe('小魚');
});
test('只改這一場的對手：年級、長短與要喊的字；打贏過也不會變長', () => {
  const save = defaultSave(), foe = foeById('hollow-armor'), f: Fight = { foe: foe.id, object: null, next: null, script: null, tune: { level: 6, share: 0.35, verse: '東門守夜風雪不退' } };
  const was = rival({ ...f, tune: undefined } as unknown as Fight, save), now = rival(f, save);
  expect([now.level, now.inscription]).toEqual([6, '東門守夜風雪不退']);
  expect(now.hp).toBeLessThan(was.hp / 2);
  save.progress.restored.push(foe.id);
  expect(rival(f, save).hp).toBe(now.hp);
});
test('關門以後，選單與鎮上都找不到希爾薇；第十幕讀完才回來', () => {
  const save = defaultSave(), done = (id: string) => { save.progress.story[id] = { beat: 9, at: null, ending: 'z', turns: [] }; };
  const at = (id: string) => objectsOf(viewOf(zoneById(id), save.progress)).some((o) => o.name === '希爾薇');
  done('ch-g0-last-line'); done('ch-g7-pear-pass');
  expect([forgottenIn(save.progress), at('late-pear')]).toEqual([false, true]);
  done(SHUT);
  expect([forgottenIn(save.progress), at('late-pear')]).toEqual([true, false]);
  done(BACK);
  expect([forgottenIn(save.progress), at('late-pear')]).toEqual([false, true]);
  try { memory.gone = true; expect([her(), veil('希爾薇會陪你')]).toEqual([BLANK, `${BLANK}會陪你`]); } finally { memory.gone = false; }
});
test('關門那一幕的旁白，和印著名字的那一句，都不念出聲', () => {
  const door = scriptOf(SHUT), hush = door.quest?.hush, nodes = Object.values(door.nodes);
  expect(hush).toBe(true);
  for (const n of nodes) if (n.type === 'narration') expect(silent(hush, n)).toBe(true); else if (n.type === 'line') expect(silent(hush, n)).toBe(false);
  const own = Object.values(scriptOf('m7-last-shift').nodes).filter((n) => 'en' in n && n.en?.includes('{name}'));
  expect(own).toHaveLength(1);
  expect(silent(undefined, own[0]!)).toBe(true);
});
test('尾聲重念的第一句，和序章的第一頁一字不差', () => {
  const first = scriptOf('ch-g0-last-line').nodes.t00, again = scriptOf(BACK).nodes.d31;
  expect(JSON.stringify(first)).toContain((again as { text: string }).text);
});
test('望海鏡：先喚名才看得見塔；舊存檔停在哪一格，都走得到第一根燈柱', () => {
  const { nodes } = scriptOf('m3-ship-that-waits');
  const after = (id: string): string | undefined => { const n = nodes[id]!; return 'next' in n ? n.next : 'options' in n ? n.options[0]!.next : undefined; };
  const on = (id: string) => { const seen = [id]; while (seen.at(-1) !== 'd26' && seen.length < 20) seen.push(after(seen.at(-1)!)!); return seen; };
  for (const id of ['d18', 'd19', 'd20', 'd21', 'd22', 'd23a', 'd23b', 'd24', 'd25']) expect([id, on(id).at(-1)]).toEqual([id, 'd26']);
  const walk = on('d18'), call = nodes.d18b!;
  expect([call.type, 'show' in call && call.show, 'answer' in call && call.answer]).toEqual(['recall', 'lookout', '望海鏡']);
  expect(walk.indexOf('d18b')).toBeLessThan(walk.indexOf('d19'));
});
test('望海鏡：走到喚名那一格，先看見起霧的鏡片，還看不到名字', () => {
  const story = scriptOf('m3-ship-that-waits'), none = () => undefined;
  const page = renderToStaticMarkup(h(StoryPanel, { story, at: 'd18b', hear: false, finder: '', holds: () => false, told: () => [{ id: 'd18a' }] as never, onLeave: none, onAt: none, onAnswer: none, onBattle: none, onFlag: none, onGrade: none, onStop: none, onShut: none, onEnding: none }));
  expect(page).toContain('小山丘上的大鏡筒');
  expect(page.match(/>喚名</g)).toHaveLength(1);
  expect(page).not.toContain('望海鏡');
});
test('名字還沒填完，往回看不會先印出答案；填完以後照樣看得到', () => {
  const story = scriptOf('m3-ship-that-waits');
  const seen = (at: string | null, beat = 3) => renderToStaticMarkup(h(Retelling, { story, told: retell(story, { beat, at, ending: null, turns: ['d16a/0', 'd23a/0'].slice(0, at === 'd18b' || at === 'd19' ? 1 : 2) }), done: '接著讀', onClose: () => undefined }));
  expect(seen('d18b')).toContain('這支大鏡筒的名字是什麼');
  expect(seen('d18b')).not.toContain('望海鏡');
  expect(seen('d19')).toContain('望海鏡');
  expect(seen(null, 4)).toContain('望海鏡');
});

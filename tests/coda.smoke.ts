import { expect, test } from 'bun:test';
import { storyChapterSchema } from '../src/content/schema.ts';
import { apply } from '../src/save/actions.ts';
import { defaultSave } from '../src/save/types.ts';
import { content, foeById } from '../src/ui/content.ts';
import { named } from '../src/ui/desk.ts';
import { rival, type Fight } from '../src/ui/flow.ts';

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
  expect(named('牠叫了一聲：「{name}。」', '小魚')).toBe('牠叫了一聲：「小魚。」');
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

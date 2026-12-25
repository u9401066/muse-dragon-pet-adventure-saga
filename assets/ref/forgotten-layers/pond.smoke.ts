import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { roadTaleSchema, roadTraceFileSchema } from '../../../src/content/schema.ts';
import { activeTraces, artOf } from '../../../src/engine/trace.ts';
import draft from './s5-rains-supper.json';
import record from './pond-traces.json';

const tale = roadTaleSchema.parse(draft);
const marks = roadTraceFileSchema.parse(record);
test('百塘田回訪草稿的八條路徑都看過兩處，讀完舊帳，分到兩個結局', () => {
  const reached = new Set<string>();
  const ends: string[] = [];
  const visit = (key: string, path: string[]): void => {
    if (path.includes(key)) throw new Error('繞回 ' + key);
    reached.add(key);
    const node = tale.nodes[key]!;
    const seen = [...path, key];
    if (node.type === 'ending') {
      expect(path.includes('rain1') || path.includes('afterleaf1')).toBe(true);
      expect(path.includes('leaf1') || path.includes('afterrain1')).toBe(true);
      expect(path).toContain('p01');
      ends.push(node.endingId);
    } else if (node.type === 'choice') {
      for (const option of node.options) visit(option.next, seen);
    } else if ('next' in node) visit(node.next, seen);
    else throw new Error('未知節點 ' + key);
  };
  visit(tale.startNode, []);
  expect(reached.size).toBe(Object.keys(tale.nodes).length);
  expect(ends.sort()).toEqual([...Array(4).fill('bring-a-bowl'), ...Array(4).fill('draw-the-ditch')]);
  const page = tale.nodes.p01;
  if (page?.type !== 'passage') throw new Error('找不到留飯簿');
  expect(page.questions.map(q => q.answer)).toEqual([2, 0, 3, 1]);
});

test('百塘田兩種回訪只顯示玩家選的那一件，舊存檔完成前篇不提前顯示', () => {
  const old = { 's5-what-a-coincidence': { beat: 1, at: null, ending: 'the-pot-was-passing-by', turns: [] } };
  expect(activeTraces(marks, { flags: [], story: old }, 0)).toHaveLength(0);
  for (const [ending, art] of [['bring-a-bowl', 'pond-bowls'], ['draw-the-ditch', 'pond-map']] as const) {
    const story = { ...old, [tale.taleId]: { beat: 1, at: null, ending, turns: [] } };
    const left = activeTraces(marks, { flags: [], story }, 0);
    expect(left).toHaveLength(1);
    expect(artOf(left[0]!).split('|')[0]).toBe('trace-' + art);
    expect(existsSync(import.meta.dir + '/' + art + '.webp')).toBe(true);
  }
});

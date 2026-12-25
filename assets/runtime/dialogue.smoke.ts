import { expect, test } from 'bun:test';
import chapter from '../../src/content/story/ch-g3-millstone-wall.json';
import { DialogueImages, upcoming } from './dialogue.ts';
import { canWarm, MediaCache } from './media.ts';

test('石磨鎮預備下一張插圖與立繪，遇到選擇、分支或段落終點就停', () => {
  const story = { id: chapter.chapterId, cast: {}, nodes: chapter.nodes } as unknown as Parameters<typeof upcoming>[0];
  expect(upcoming(story, 'n01')).toHaveLength(2);
  expect(upcoming(story, 'n01', 'n02')).toEqual([]);
  expect(upcoming(story, 'n01', 'n03')).toHaveLength(1);
  for (const type of ['choice', 'branch', 'battle', 'ending']) {
    const nodes = { ...story.nodes, n02: { type, next: 'n03' } } as typeof story.nodes;
    expect(upcoming({ ...story, nodes }, 'n01')).toEqual([]);
  }
});

test('省流量、慢速與離線時不預取，取消後也不解碼', async () => {
  const done: string[] = [];
  const image = () => ({ src: '', async decode() { done.push(this.src); } } as unknown as HTMLImageElement);
  for (const state of [{ connection: { saveData: true } }, { connection: { downlink: 1 } }, { onLine: false }]) {
    new DialogueImages(new MediaCache(), () => canWarm(state), image).schedule(['a'], 0);
  }
  new DialogueImages(new MediaCache(), () => true, image).schedule(['b'], 0)();
  await Bun.sleep(20);
  expect(done).toEqual([]);
});

test('重複圖片只解一次。小容量只取一張，預讀失敗可再試', async () => {
  const done: string[] = [];
  const image = () => ({ src: '', async decode() { done.push(this.src); if (done.length === 1) throw Error(); } } as unknown as HTMLImageElement);
  const cache = new DialogueImages(new MediaCache(), () => true, image, 1);
  for (let i = 0; i < 3; i++) { cache.schedule(['a', 'b'], 0); await Bun.sleep(15); }
  expect(done).toEqual(['a', 'a']);
});

test('切換劇情會撤掉舊排程，不同時下載兩個圖包', async () => {
  const cache = new MediaCache(), calls: string[] = [];
  let finish!: () => void;
  const pause = new Promise<void>(resolve => { finish = resolve; });
  cache.warm = async key => { calls.push(key); await pause; };
  const q = new DialogueImages(cache, () => true);
  q.schedule(['pack:a/1', 'pack:a/2'], 0);
  await Bun.sleep(15);
  q.schedule(['pack:b/3'], 0);
  await Bun.sleep(15);
  expect(calls).toEqual(['pack:a/1']);
  finish();
  await Bun.sleep(15);
  expect(calls).toEqual(['pack:a/1', 'pack:b/3']);
});

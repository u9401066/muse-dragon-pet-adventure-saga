import { afterEach, expect, test } from 'bun:test';
import { EventEmitter } from 'node:events';
import { giveBack, lend } from '../../tests/kit/borrow.ts';
import { traceFrames, trail } from '../../src/ui/world/frame-trail.ts';

afterEach(giveBack);

test('長幀只計前景，分開更新、繪製與幀間等待，清除或銷毀後不留下舊紀錄', () => {
  const events = new EventEmitter();
  const game = { events } as unknown as Parameters<typeof traceFrames>[0];
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const target = { location: { search: '' } } as {
    location: { search: string };
    museFrameTrail?: (reset?: boolean) => { count: number; slow: unknown[]; spans: unknown[] };
  };
  let now = 1, held = false;
  lend('performance', { now: () => now });
  lend('document', doc);
  lend('window', target);
  const step = (gap: number) => {
    now += gap;
    events.emit('prestep');
    now += 4;
    events.emit('poststep');
    now += 6;
    events.emit('postrender');
  };
  traceFrames(game, () => held);
  expect(events.listenerCount('prestep')).toBe(0);
  expect(target.museFrameTrail).toBeUndefined();
  target.location.search = '?frameStats=1';
  traceFrames(game, () => held);
  try {
    const read = target.museFrameTrail!;
    step(1);
    step(40);
    step(60);
    expect(read().slow).toEqual([{at:132, ms:70, gap:60, update:4, render:6}]);
    held = true;
    step(200);
    held = false;
    step(300);
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    trail!.note('mount', now);
    doc.hidden = false;
    step(400);
    expect(read(true)).toEqual({count:1, slow:[{at:132, ms:70, gap:60, update:4, render:6}], spans:[]});
    for (let i=0; i<125; i++) {
      step(60);
      trail!.note('stream', now-1);
    }
    const snapshot = read(true);
    expect(snapshot.count).toBe(124);
    expect(snapshot.slow).toHaveLength(40);
    expect(snapshot.spans).toHaveLength(120);
    trail!.note('fetch', now-1);
    expect(read()).toEqual({count:0, slow:[], spans:[]});
  } finally {
    events.emit('destroy');
  }
  expect(events.listenerCount('prestep')).toBe(0);
  expect(target.museFrameTrail).toBeUndefined();
  expect(trail).toBeUndefined();
});

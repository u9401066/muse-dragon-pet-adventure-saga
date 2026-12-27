import { expect, test } from 'bun:test';
import { canopy, sweep } from '../../maps/turns/window.ts';
import { EdgeWork, fixedCanvas } from './edge.ts';

test('地磚直接沿用原畫布，保留四周各兩像素的接縫，不再建立可編輯的副本', () => {
  const canvas = { width: 516, height: 516 } as HTMLCanvasElement;
  const frames: unknown[][] = [];
  const manager = {
    create(key: string, image: HTMLCanvasElement) {
      expect(key).toBe('soil-3/5');
      expect(image).toBe(canvas);
      return { add: (...args: unknown[]) => frames.push(args) };
    },
  };
  fixedCanvas(manager, 'soil-3/5', canvas);
  expect(frames).toEqual([['__BASE', 0, 0, 0, 516, 516]]);
});

test('樹冠優先，外圈一次只補一格，轉身或關場景時捨棄舊工作', () => {
  const queue = new EdgeWork(), done: string[] = [];
  const step = () => queue.step(k => done.push('樹' + k), k => done.push('地' + k));
  queue.plan(['南'], ['東', '西']);
  step();
  step();
  expect(done).toEqual(['樹南']);
  step();
  queue.plan(['北'], ['北']);
  step();
  step();
  queue.plan([], []);
  step();
  step();
  expect(done).toEqual(['樹南', '地東', '樹北']);
});

test('沿大道每 150 毫秒更新一次視野，轉彎前一整排樹冠已分幀備好', () => {
  for (const [w,h] of [[320,568],[390,844],[760,390]] as const) {
    const queue = new EdgeWork(), loaded = new Set<string>();
    let urgent = 0, peak = 0;
    for (let frame = 0; frame < 1500; frame++) {
      // 每秒 40 幀、120 像素，比平地步行快。先靜止一秒，依序往東、北、南。
      const x = Math.max(0, Math.min(frame - 40, 500)) * 3;
      const y = Math.min(0, Math.abs(frame - 1020) - 480) * 3;
      if (frame % 6 === 0) {
        const box = sweep(x, y, w, h);
        const now = canopy(box, 260, 512).filter(k => !loaded.has(k));
        if (frame > 0) urgent += now.length;
        now.forEach(k => loaded.add(k));
        const keep = new Set(canopy(box, 260, 512, 256));
        for (const key of loaded) if (!keep.has(key)) loaded.delete(key);
        queue.plan(canopy(box, 260, 512, 96).filter(k => !loaded.has(k)), []);
      }
      let jobs = 0;
      queue.step(key => { loaded.add(key); jobs++; }, () => {});
      peak = Math.max(peak, jobs);
    }
    expect(urgent).toBe(0);
    expect(peak).toBe(1);
  }
});

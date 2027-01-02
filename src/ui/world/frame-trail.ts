import type Phaser from 'phaser';

// 只記前景的時間與資源類別，不保留場景、貼圖、角色名稱或存檔內容。
type Work = 'fetch' | 'decode' | 'mount' | 'release' | 'soil' | 'stream';
type Span = { work: Work; start: number; end: number };
type Slow = { at: number; ms: number; update: number; render: number; gap: number };
export let trail: { note: (work: Work, start: number) => void } | undefined;

/** 與 museFrameStats 並用。Phaser 的完成間隔包括瀏覽器排程；工作區間可能重疊。 */
export function traceFrames(game: Phaser.Game, covered: () => boolean) {
  if (!new URLSearchParams(window.location.search).has('frameStats')) return;
  const slow: Slow[] = [], spans: Span[] = [];
  let last = 0, start = 0, painted = 0, epoch = performance.now(), count = 0;
  const clear = () => { last = start = painted = 0; };
  const pre = () => {
    if (document.hidden || covered()) { clear(); return; }
    start = performance.now();
  };
  const step = () => { if (start) painted = performance.now(); };
  const end = () => {
    if (!start || !painted) return;
    const now = performance.now();
    if (last && now - last > 50.5) {
      count++;
      if (slow.length === 40) slow.shift();
      slow.push({ at: now, ms: now-last, update: painted-start, render: now-painted, gap: start-last });
    }
    last = now;
    start = painted = 0;
  };
  const tracker: NonNullable<typeof trail> = { note(work, since) {
    if (since < epoch || document.hidden || covered()) return;
    if (spans.length === 120) spans.shift();
    spans.push({work, start: since, end: performance.now()});
  } };
  const snapshot = (reset = false) => {
    const result = { count, slow: slow.map(f => ({ ...f })), spans: spans.map(s => ({ ...s })) };
    if (reset) { clear(); epoch = performance.now(); count = slow.length = spans.length = 0; }
    return result;
  };
  const target = window as Window & { museFrameTrail?: typeof snapshot };
  target.museFrameTrail = snapshot;
  trail = tracker;
  const bus = game.events;
  document.addEventListener('visibilitychange', clear);
  bus.on('prestep', pre);
  bus.on('poststep', step);
  bus.on('postrender', end);
  bus.once('destroy', () => {
    if (trail === tracker) trail = undefined;
    if (target.museFrameTrail === snapshot) delete target.museFrameTrail;
    document.removeEventListener('visibilitychange', clear);
    bus.off('prestep', pre);
    bus.off('poststep', step);
    bus.off('postrender', end);
  });
}

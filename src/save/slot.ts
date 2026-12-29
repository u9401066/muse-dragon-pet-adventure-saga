/** 沒有跨分頁比對介面的本機儲存。不同底層若指向同一本書，也要依序讀寫。
 * 新書還沒有共用代號，依儲存位置分組，別讓故障的儲存位置卡住另一本。 */
const queues = new Map<object | string, Map<number, Promise<void>>>();
export async function inSlot<T>(owner: object | string, slot: number, run: () => Promise<T>): Promise<T> {
  const turns = queues.get(owner) ?? new Map<number, Promise<void>>();
  queues.set(owner, turns);
  const before = turns.get(slot);
  let release!: () => void;
  const next = new Promise<void>(ok => { release = ok; });
  turns.set(slot, next);
  try {
    if (before) await before;
    return await run();
  } finally {
    if (turns.get(slot) === next) turns.delete(slot);
    if (!turns.size) queues.delete(owner);
    release();
  }
}

/** 大地圖的地標離開畫面後給折返留一小段緩衝。以實際尺寸估算 RGBA 位元組，
 * 只清理本次進場建立的貼圖。同行者、城鎮及其他場景的資源不在這裡登記。 */
type Entry = { bytes: number; users: number; drop: () => void };
export class MapTextures {
  private owned = new Map<string, Entry>();
  private idle = new Map<string, Entry>();
  private bytes = 0;
  constructor(private limit = 6 * 1024 * 1024) {}

  /** 沒有傳入尺寸的是整段旅程共用的樹石與橋梁，等離開大地圖才釋放。 */
  add(id: string, drop: () => void, bytes = 0) {
    this.owned.set(id, { drop, bytes, users: 0 });
  }

  use(id: string) {
    const entry = this.owned.get(id);
    if (!entry?.bytes) return;
    if (this.idle.delete(id)) this.bytes -= entry.bytes;
    entry.users++;
    return () => {
      if (this.owned.get(id) !== entry || --entry.users > 0) return;
      this.idle.set(id, entry);
      this.bytes += entry.bytes;
      for (const [key, old] of this.idle) {
        if (this.bytes <= this.limit) break;
        this.bytes -= old.bytes;
        this.idle.delete(key);
        this.owned.delete(key);
        old.drop();
      }
    };
  }

  clear() {
    for (const entry of this.owned.values()) entry.drop();
    this.owned.clear();
    this.idle.clear();
    this.bytes = 0;
  }
}

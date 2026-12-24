/** 一本打開的存檔：立刻套用動作、排隊寫入、偵測別台裝置的新進度（SPEC §2.17） */
import { apply, type Content, type GameAction, type Result } from './actions.ts';
import { parseSave } from './schema.ts';
import type { SaveData } from './types.ts';

/** 儲存位置。試玩頁用帳號資料庫或本機；Muse space 改接 server action 即可 */
export interface Backend {
  where: 'cloud' | 'device' | 'none';
  read(slot: number): Promise<unknown>;
  write(slot: number, save: SaveData): Promise<void>;
  remove(slot: number): Promise<void>;
}
export type BookState = 'saved' | 'saving' | 'failed' | 'conflict';

export class Book {
  state: BookState = 'saved';
  /** 別台裝置存下的版本，等玩家選擇 */
  other: SaveData | null = null;
  private rev: number;
  private dirty = false;
  private busy: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** 最後一次送出的時間戳；用來認出「回報失敗、其實寫進去了」的自己 */
  private sent = '';

  constructor(private backend: Backend, readonly slot: number, public save: SaveData, private content: Content,
    private changed: () => void, private clock: () => Date = () => new Date(), private wait = 500) {
    this.rev = save.sync.rev;
  }

  act(action: GameAction): Result {
    const r = apply(this.save, action, this.clock(), this.content);
    if (!r.refused) { this.save = r.save; this.dirty = true; this.later(this.wait); this.changed(); }
    return r;
  }
  private later(ms: number): void { clearTimeout(this.timer); this.timer = setTimeout(() => void this.flush(), ms); }
  private set(state: BookState): void { if (this.state !== state) { this.state = state; this.changed(); } }

  /** 同一時間只寫一次；寫入期間的新動作合併到下一次 */
  async flush(): Promise<void> {
    clearTimeout(this.timer);
    if (this.busy) { await this.busy; }
    if (!this.dirty || this.state === 'conflict' || this.busy) return;
    this.busy = this.push();
    try { await this.busy; } finally { this.busy = null; }
    const after = this.state as BookState; // push() 會改變狀態
    if (this.dirty && after !== 'conflict') this.later(after === 'failed' ? 8000 : this.wait);
  }
  private async push(): Promise<void> {
    this.set('saving');
    try {
      const raw = await this.backend.read(this.slot);
      if (raw) {
        const stored = parseSave(raw);
        if (stored.sync.rev > this.rev) {
          if (stored.sync.updatedAt === this.sent) this.rev = stored.sync.rev;
          else { this.other = stored; this.set('conflict'); return; }
        }
      }
      this.dirty = false;
      this.sent = this.clock().toISOString();
      const next = { ...this.save, sync: { ...this.save.sync, rev: this.rev + 1, updatedAt: this.sent } };
      await this.backend.write(this.slot, next);
      this.rev++;
      this.set('saved');
    } catch (e) {
      console.warn('存檔失敗，稍後重試', e);
      this.dirty = true;
      this.set('failed');
    }
  }
  /** 衝突時選擇保留這台裝置的進度，蓋過另一份 */
  async keepMine(): Promise<void> {
    if (!this.other) return;
    this.rev = this.other.sync.rev; this.other = null; this.dirty = true; this.state = 'saving';
    await this.flush();
  }
  close(): void { clearTimeout(this.timer); }
}

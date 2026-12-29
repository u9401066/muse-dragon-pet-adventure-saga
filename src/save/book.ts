/** 一本打開的存檔：立刻套用動作、排隊寫入、偵測別台裝置的新進度（SPEC §2.17） */
import { apply, type Content, type GameAction, type Result } from './actions.ts';
import { codeOf, newCode } from './code.ts';
import { EDITION, newer } from './edition.ts';
import { flawsOf, parseSave, tagOf } from './schema.ts';
import { inSlot } from './slot.ts';
import type { Batch } from './server.ts';
import type { SaveData } from './types.ts';

/** 儲存位置。試玩頁用帳號資料庫或本機，整份寫入；Muse space 提供 send，改成只送動作、由伺服器結算 */
export interface Backend {
  where: 'cloud' | 'device' | 'none';
  read(slot: number): Promise<unknown>;
  write(slot: number, save: SaveData): Promise<void>;
  remove(slot: number): Promise<void>;
  /** 本機分頁共用。只在原文仍和讀到的一樣時寫入或刪除。 */
  commit?(slot: number, expected: unknown, next: SaveData | null): Promise<boolean>;
  /** 要蓋過讀不懂或較新的原文以前，先把它另外收好；收不好要丟出錯誤，就不會蓋過去。沒有地方收的要明白寫 null */
  aside: ((slot: number, raw: unknown) => Promise<void>) | null;
  /** 有這個方法時就不用 write：送出一批動作，回傳伺服器結算後的存檔（settleBatch） */
  send?(slot: number, batch: Batch): Promise<unknown>;
}
/** newer：存著的那一份是更新的遊戲寫的，這一頁先不寫 */
export type BookState = 'saved' | 'saving' | 'failed' | 'conflict' | 'newer';
/** 連續幾次存不進去，就要讓孩子知道 */
const STUCK = 3;

export class Book {
  state: BookState = 'saved';
  /** 上一次真的寫進去的時間 */
  savedAt: string;
  /** 別台裝置存下的版本，等玩家選擇 */
  other: SaveData | null = null;
  /** 選過「用這裡的」，還沒寫進去，另一份又往後翻了：要請孩子再選一次 */
  again = false;
  /** 孩子答應蓋過的那一份，是哪一本書；寫成功就清掉 */
  private over: string | null = null;
  /** 手上這一份有哪幾格不合格；不合格就不寫，存著的還是上一次好的那份 */
  flaws: string[] = [];
  /** 連續幾次沒存進去 */
  private missed = 0;
  /** 這次打開以後寫成功過：存著的那份就是我們寫的，不必整份再讀一遍 */
  private wrote: string | null = null;
  /** 孩子說要用這一版接著寫 */
  private insist = false;
  private rev: number;
  private dirty = false;
  private busy: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** 最後一次送出的內容；用來認出「回報失敗、其實寫進去了」的自己 */
  private sent: SaveData | null = null;
  /** 還沒送出的動作，與正在送的那一批（失敗時原封不動重送） */
  private queue: GameAction[] = [];
  private batch: Batch | null = null;

  constructor(private backend: Backend, readonly slot: number, public save: SaveData, private content: Content,
    private changed: () => void, private clock: () => Date = () => new Date(), private wait = 500) {
    this.rev = save.sync.rev; this.savedAt = save.sync.updatedAt;
    if (!backend.send && newer(save.sync.app)) this.state = 'newer';
    // 還沒存過的新書拿新的代號，以前的存檔補上算得出來的那一個。由伺服器結算的存檔，代號也由伺服器給（server.ts）
    if (!save.sync.book && !backend.send) this.save = { ...save, sync: { ...save.sync, book: save.sync.rev ? codeOf(slot, save) : newCode() } };
  }

  act(action: GameAction): Result {
    const r = apply(this.save, action, this.clock(), this.content);
    if (!r.refused) { this.save = r.save; this.dirty = true; if (this.backend.send) this.queue.push(action); this.later(this.wait); this.changed(); }
    return r;
  }
  private later(ms: number): void { clearTimeout(this.timer); this.timer = setTimeout(() => void this.flush(), ms); }
  private set(state: BookState): void { if (this.state !== state) { this.state = state; this.changed(); } }

  get where(): Backend['where'] { return this.backend.where; }
  /** 試了好幾次都存不進去 */
  get stuck(): boolean { return this.missed >= STUCK && this.state !== 'saved' && this.state !== 'newer' && this.state !== 'conflict'; }

  /** 孩子自己按「立即存檔」：就算沒有新動作也再寫一次，讓人看得到結果 */
  async saveNow(): Promise<boolean> {
    if (!this.busy) this.dirty = true;
    await this.flush();
    return this.state === 'saved' && !this.dirty && !this.batch && !this.queue.length;
  }

  /** 手動與自動存檔共用一趟。最後一批確認前，換書和重新載入都不能當成已寫完。 */
  async flush(): Promise<void> {
    clearTimeout(this.timer);
    if (this.busy) return this.busy;
    if (!this.dirty || this.state === 'conflict' || this.state === 'newer') return;
    this.busy = this.drain();
    try { await this.busy; } finally { this.busy = null; }
    if (this.dirty && this.state === 'failed') this.later(8000);
  }
  private async drain(): Promise<void> {
    this.set('saving');
    try {
      do {
        if (this.backend.send) await this.deliver(this.backend.send.bind(this.backend));
        else if (this.backend.where === 'device' && !this.backend.commit) {
          await inSlot(this.rev ? this.save.sync.book : this.backend, this.slot, () => this.write());
        }
        else await this.write();
        if (this.state !== 'saving') return;
        this.missed = 0;
      } while (this.dirty);
      this.set('saved');
    } catch (e) {
      console.warn('存檔失敗，稍後重試', e);
      this.dirty = true; this.missed++;
      this.set('failed');
    }
  }
  private async deliver(send: NonNullable<Backend['send']>): Promise<void> {
    const { name, grade } = this.save.player;
    this.batch ??= { id: crypto.randomUUID(), actions: this.queue.splice(0, 200), ...(this.rev === 0 ? { fresh: { name, grade } } : {}) };
    const stored = parseSave(await send(this.slot, this.batch));
    this.batch = null;
    this.rev = stored.sync.rev; this.savedAt = stored.sync.updatedAt;
    // 以伺服器的結果為準，再補上這段時間新做的動作
    this.save = this.queue.reduce((s, a) => apply(s, a, this.clock(), this.content).save, stored);
    this.dirty = this.queue.length > 0;
    this.changed();
  }
  private async write(): Promise<void> {
    const raw = await this.backend.read(this.slot);
    if (this.backend.commit && raw == null && this.rev > 0) throw Error('另一個分頁已移除這本書');
    if (raw != null && !(await this.review(raw))) return;
    this.dirty = false;
    const sent = this.clock().toISOString(), next = { ...this.save, sync: { ...this.save.sync, rev: this.rev + 1, updatedAt: sent, app: EDITION } };
    this.flaws = flawsOf(next);
    if (this.flaws.length) throw new Error(`這幾格不合格，沒有蓋掉上一次存好的：${this.flaws.join('；')}`);
    this.sent = next;
    if (this.backend.commit) {
      if (!await this.backend.commit(this.slot, raw, next)) {
        this.sent = null;
        this.dirty = true;
        const latest = await this.backend.read(this.slot);
        if (tagOf(latest).later) { this.set('newer'); return; }
        if (!latest) throw Error('另一個分頁已移除這本書');
        this.ask(parseSave(latest));
        return;
      }
    } else await this.backend.write(this.slot, next);
    this.rev++; this.savedAt = sent; this.wrote = next.sync.book; this.over = null; this.sent = null;
  }
  /** 看看現在存著的那一份，能不能放心蓋過去 */
  private async review(raw: unknown): Promise<boolean> {
    const tag = tagOf(raw);
    if (this.wrote && (raw as Partial<SaveData>).sync?.book === this.wrote && tag.rev === this.rev && tag.updatedAt === this.savedAt && !tag.later) return true;
    if (tag.later && !this.insist) { this.set('newer'); return false; }
    let stored: SaveData | null = null;
    try { stored = parseSave(raw); } catch (e) { console.warn('存著的那一份讀不懂，先另外收好', e); }
    if (tag.later || !stored) {
      if (!this.backend.aside) throw new Error('原文沒有地方收，先不蓋過去');
      await this.backend.aside(this.slot, raw);
    }
    if (!stored) this.rev = Math.max(this.rev, tag.rev);
    // 這一格換成另一本書了（在別的分頁刪掉再開新的）：新書的 rev 比較小，光比 rev 會默默蓋掉
    else if (this.replaced(stored) && stored.sync.book !== this.over) return this.ask(stored);
    else if (stored.sync.rev > this.rev) {
      if (this.sent && stored.sync.updatedAt === this.sent.sync.updatedAt && JSON.stringify(raw) === JSON.stringify(this.sent)) this.rev = stored.sync.rev;
      else return this.ask(stored);
    }
    return true;
  }
  /** 存著的那一份是另一本書，不是這一本的別的進度 */
  replaced(stored: SaveData): boolean { return !!stored.sync.book && !!this.save.sync.book && stored.sync.book !== this.save.sync.book; }
  private ask(stored: SaveData): false { this.again = this.over !== null; this.other = stored; this.set('conflict'); return false; }
  /** 重新整理過還是舊版時，孩子可以用這一版接著寫；較新的那一份會先收好 */
  async goOn(): Promise<void> {
    if (this.state !== 'newer') return;
    this.insist = true; this.dirty = true; this.state = 'saving';
    await this.flush();
  }
  /** 衝突時選擇保留這台裝置的進度，蓋過另一份 */
  async keepMine(): Promise<void> {
    if (!this.other) return;
    this.rev = this.other.sync.rev; this.over = this.other.sync.book; this.other = null; this.dirty = true; this.state = 'saving';
    await this.flush();
  }
  close(): void { clearTimeout(this.timer); }
}

/** 對話有確定的下一句才預備圖片。與遊戲共用圖包，不另存一份圖包或語音。 */
import type { Script } from '../../src/ui/content.ts';
import { avatarOf, faceOf, portraitOf, taleArt } from '../../src/ui/art.ts';
import { canWarm, media } from './media.ts';

type Text = Pick<Script, 'id' | 'cast' | 'nodes'>;
export function upcoming(story: Text, at: string, until?: string): string[] {
  let key = at;
  const urls = new Set<string>();
  const seen = new Set<string>();
  for (let depth = 0; depth <= 3 && key !== until && !seen.has(key); depth++) {
    seen.add(key);
    const node = story.nodes[key];
    if (!node || !(node.type === 'line' || node.type === 'narration' || node.type === 'tale' || node.type === 'passage')) break;
    if (depth) {
      const plate = taleArt(story.id, key);
      if (plate) urls.add(plate);
      if (node.type === 'line') {
        const code = faceOf(node.speaker, story.cast);
        const portrait = portraitOf(code, node.expr) ?? avatarOf(code);
        if (portrait) urls.add(portrait);
      }
      if (urls.size >= 2) break;
    }
    key = node.next;
  }
  return [...urls].slice(0, 2);
}

type Load = Pick<typeof media, 'urlNow' | 'warm' | 'snapshot'>;
const makeImage = () => new Image();
const small = () => typeof navigator !== 'undefined' && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4;

/** 只保留下一兩張已解碼圖片。視窗替換時清掉待辦，不中止別處也在等的下載。 */
export class DialogueImages {
  private readonly kept = new Map<string, HTMLImageElement>();
  private todo: string[] = [];
  private running = false;
  private revision = 0;
  constructor(private load: Load = media, private allowed = canWarm, private make = makeImage, private limit = small() ? 1 : 2) {}
  schedule(urls: string[], delay = 60) {
    const rev = ++this.revision;
    this.todo = [];
    const timer = setTimeout(() => {
      if (rev !== this.revision || !this.allowed()) return;
      this.todo = [...new Set(urls)].slice(0, this.limit);
      void this.run();
    }, delay);
    return () => {
      clearTimeout(timer);
      if (rev === this.revision) {
        this.revision++;
        this.todo = [];
      }
    };
  }
  private async run() {
    if (this.running) return;
    this.running = true;
    try {
      while (this.todo.length && this.allowed()) {
        const key = this.todo.shift()!;
        const rev = this.revision;
        try {
          // 正圖或語音優先。等一小段讓正在下載的圖包完成，不輪詢整場對話。
          for (let i = 0; i < 3 && !this.load.urlNow(key) && this.load.snapshot().pending; i++) {
            await new Promise(resolve => setTimeout(resolve, 140));
            if (rev !== this.revision || !this.allowed()) break;
          }
          if (rev !== this.revision || !this.allowed()) continue;
          if (!this.load.urlNow(key)) await this.load.warm(key);
          if (rev !== this.revision || !this.allowed()) continue;
          const url = this.load.urlNow(key);
          if (!url || this.kept.has(key)) continue;
          const img = this.make();
          if (typeof img.decode !== 'function') continue;
          img.decoding = 'async';
          img.fetchPriority = 'low';
          img.src = url;
          await img.decode();
          if (rev !== this.revision || !this.allowed()) continue;
          this.kept.set(key, img);
          if (this.kept.size > this.limit) this.kept.delete(this.kept.keys().next().value!);
        } catch { /* 預備失敗，翻頁仍由 Plate 和 Face 正常載入。 */ }
      }
    } finally { this.running = false; }
  }
}

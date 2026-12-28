/** 圖包與語音分開保留，快取只管分包內容，不接管瀏覽器正在播放或已解碼的資源。 */
import { steadyJson } from './steady.ts';

const MiB = 1024 * 1024;
export const limits = { image: 24 * MiB, smallImage: 12 * MiB, voice: 4 * MiB };
type Archive = { bytes: number; files: Map<string, string> };
type Network = { saveData?: boolean; effectiveType?: string; downlink?: number };
type Device = { deviceMemory?: number; connection?: Network; onLine?: boolean };
const device = (): Device => typeof navigator === 'undefined' ? {} : navigator as Device;
const ticker = () => performance.now();

/** 一定會用到的東西，網路慢也先抓；只有省流量、斷線和切到背景時不抓。 */
export const mayFetch = (d: Device = device()): boolean =>
  d.onLine !== false && !d.connection?.saveData && (typeof document === 'undefined' || !document.hidden);

/** 只預取實際走進去的岔路，避免省流量模式、背景分頁和網路不佳時搶走頻寬。 */
export function canWarm(d: Device = device()) {
  const c = d.connection;
  return mayFetch(d) && !['slow-2g', '2g', '3g'].includes(c?.effectiveType ?? '')
    && (c?.downlink ?? Infinity) >= 2;
}

class Shelf {
  private readonly kept = new Map<string, Archive>();
  private used = 0;
  private evicted = 0;
  constructor(readonly limit: number) {}
  read(name: string): Archive | undefined {
    const a = this.kept.get(name);
    if (a) {
      this.kept.delete(name);
      this.kept.set(name, a);
    }
    return a;
  }
  store(name: string, a: Archive) {
    // 拒收不符建置上限的包，讓上層走缺圖／重試流程，避免配音反覆請求無法保留的同一包。
    if (a.bytes > this.limit) throw new Error(`資源包過大：${name}`);
    for (const [key, old] of this.kept) {
      if (this.used + a.bytes <= this.limit) break;
      this.used -= old.bytes;
      this.kept.delete(key);
      this.evicted++;
    }
    this.used += a.bytes;
    this.kept.set(name, a);
  }
  stats() { return { limit: this.limit, bytes: this.used, archives: this.kept.size, evicted: this.evicted }; }
}

const type: Record<string, string> = { webp: 'image/webp', mp3: 'audio/mpeg' };
/** 僅計入持有的 ASCII data URL 長度。下載中、瞬時解析與圖像解碼記憶體另計。 */
function decode(raw: unknown, name: string): Archive {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error(`資源包格式錯誤：${name}`);
  const files = new Map<string, string>();
  let bytes = 0;
  for (const [file, data] of Object.entries(raw)) {
    const mime = type[file.split('.').at(-1)!];
    if (typeof data !== 'string' || !data || !mime) continue;
    const src = `data:${mime};base64,${data}`;
    files.set(file, src);
    bytes += src.length;
  }
  if (!files.size) throw new Error(`資源包是空的：${name}`);
  return { bytes, files };
}

export class MediaCache {
  private readonly images: Shelf;
  private readonly voices: Shelf;
  private readonly pending = new Map<string, Promise<Archive>>();
  private readonly stats = { downloads: 0, hits: 0, shared: 0, failures: 0, missing: 0, warmed: 0, lastMs: 0, totalMs: 0 };
  constructor(imageLimit = (device().deviceMemory ?? Infinity) <= 4 ? limits.smallImage : limits.image, voiceLimit = limits.voice) {
    this.images = new Shelf(imageLimit);
    this.voices = new Shelf(voiceLimit);
  }
  private shelf(name: string) { return name.startsWith('voice-') ? this.voices : this.images; }

  private async download(name: string) {
    const begin = ticker();
    this.stats.downloads++;
    try {
      const archive = decode(await steadyJson(`packs/${name}.json`), name);
      this.shelf(name).store(name, archive);
      return archive;
    } catch (e) {
      this.stats.failures++;
      throw e;
    } finally {
      this.stats.lastMs = Math.round(ticker() - begin);
      this.stats.totalMs += this.stats.lastMs;
    }
  }

  private open(name: string) {
    const active = this.pending.get(name);
    if (active) { this.stats.shared++; return active; }
    const job = this.download(name).finally(() => this.pending.delete(name));
    this.pending.set(name, job);
    return job;
  }

  /** 原始網址與離線單檔版永遠直接通過。已載入的語音包可在點擊當下立即播。 */
  urlNow(src: string): string | undefined {
    if (!src.startsWith('pack:')) return src;
    const [name, file] = src.slice(5).split('/') as [string, string];
    const url = this.shelf(name).read(name)?.files.get(file);
    if (url) this.stats.hits++;
    return url;
  }

  async urlOf(src: string): Promise<string> {
    const now = this.urlNow(src);
    if (now !== undefined) return now;
    const [name, file] = src.slice(5).split('/') as [string, string];
    const archive = this.shelf(name).read(name) ?? await this.open(name);
    const url = archive.files.get(file);
    if (!url) { this.stats.missing++; throw new Error(`${name} 裡沒有 ${file}`); }
    return url;
  }

  /** 同時最多預取一包。預取失敗由正常載入再次嘗試。 */
  async warm(src: string, d = device()): Promise<void> {
    if (!src.startsWith('pack:') || !canWarm(d) || this.pending.size || this.urlNow(src)) return;
    try { await this.urlOf(src); this.stats.warmed++; } catch { /* 不干擾正在走路的玩家 */ }
  }

  snapshot() {
    return { ...this.stats, pending: this.pending.size, image: this.images.stats(), voice: this.voices.stats() };
  }
}
export const media = new MediaCache();

/**
 * 交響樂團音色庫（docs/music-timbre-plan.md）。
 * 每件樂器一份規格：泛音譜、起音／收音、顫音、動態濾波、噪聲層、座位（立體聲定位）、合奏微失諧。
 * 純資料，不碰 Web Audio；audio.ts 依規格合成，演奏廳 space 之後可共用同一份規格。
 * 合成近似真樂器的方法：PeriodicWave 泛音譜決定音色骨架，噪聲層補弓毛／氣息／簧片，
 * 動態低通讓強音更亮、弱音更暗，顫音延遲進入，座位定位讓聲部在舞台上分開。
 */
export type Family = 'woodwind' | 'brass' | 'strings' | 'harp' | 'percussion';
export type InstrumentName =
  | 'flute' | 'oboe' | 'clarinet' | 'bassoon'
  | 'horn' | 'trumpet' | 'trombone' | 'tuba'
  | 'violin' | 'viola' | 'cello' | 'bass' | 'pizz'
  | 'harp'
  | 'timpani' | 'bassdrum' | 'snare' | 'triangle' | 'cymbal' | 'glockenspiel';

export interface Instrument {
  zh: string; family: Family;
  /** 建議音域（MIDI），編曲時不要超出；超出合成仍會出聲但不像 */
  range: readonly [number, number];
  /** 泛音振幅（第 1 泛音起），PeriodicWave 用 */
  harmonics: readonly number[];
  /** 起音、收音秒數 */
  attack: number; release: number;
  /** 顫音：速率 Hz、深度（相對頻率）、延遲進入秒數；depth 0 為無 */
  vibrato: { rate: number; depth: number; delay: number };
  /** 動態低通：截止頻率 = 基頻 × mult × (0.7 + 力度)，Q 值 */
  filter: { mult: number; q: number };
  /** 噪聲層：相對音量、帶通中心（基頻倍數）；level 0 為無 */
  noise: { level: number; mult: number };
  /** 舞台座位 -1（左）到 1（右），以指揮視角 */
  pan: number;
  /** 相對響度校正 */
  loud: number;
  /** 合奏人數感：微失諧音分陣列，獨奏樂器只有 [0] */
  ensemble: readonly number[];
  /** 演奏法說明 */
  note: string;
}

const solo = [0] as const;
const section = [-6, 0, 5] as const; // 弦樂群三層微失諧
const pair = [-4, 4] as const; // 木管／銅管雙管

export const INSTRUMENTS: Readonly<Record<InstrumentName, Instrument>> = {
  // ── 木管 ──
  flute: { zh: '長笛', family: 'woodwind', range: [60, 96], harmonics: [1, 0.28, 0.14, 0.05, 0.03], attack: 0.06, release: 0.14,
    vibrato: { rate: 5.2, depth: 0.004, delay: 0.25 }, filter: { mult: 6, q: 0.5 }, noise: { level: 0.1, mult: 3 }, pan: -0.25, loud: 0.17, ensemble: pair, note: '氣息噪聲明顯，高音域主旋律與裝飾' },
  oboe: { zh: '雙簧管', family: 'woodwind', range: [58, 91], harmonics: [1, 0.55, 0.7, 0.35, 0.42, 0.2, 0.24, 0.1], attack: 0.045, release: 0.12,
    vibrato: { rate: 5.6, depth: 0.0035, delay: 0.2 }, filter: { mult: 9, q: 1.2 }, noise: { level: 0.04, mult: 5 }, pan: -0.1, loud: 0.13, ensemble: pair, note: '雙簧鼻音、穿透力強，田園獨奏與副旋律' },
  clarinet: { zh: '單簧管', family: 'woodwind', range: [50, 91], harmonics: [1, 0.06, 0.42, 0.04, 0.2, 0.03, 0.1, 0.02], attack: 0.05, release: 0.13,
    vibrato: { rate: 4.6, depth: 0.002, delay: 0.35 }, filter: { mult: 7, q: 0.8 }, noise: { level: 0.03, mult: 4 }, pan: 0.1, loud: 0.14, ensemble: pair, note: '奇次泛音、圓潤，低音區溫暖、高音區明亮' },
  bassoon: { zh: '低音管', family: 'woodwind', range: [46, 79], harmonics: [1, 0.7, 0.5, 0.45, 0.3, 0.28, 0.16, 0.12], attack: 0.06, release: 0.16,
    vibrato: { rate: 4.8, depth: 0.003, delay: 0.3 }, filter: { mult: 8, q: 1 }, noise: { level: 0.05, mult: 4 }, pan: 0.25, loud: 0.13, ensemble: pair, note: '木質低音，低音線與幽默感段落' },
  // ── 銅管 ──
  horn: { zh: '圓號', family: 'brass', range: [41, 84], harmonics: [1, 0.62, 0.38, 0.22, 0.14, 0.08, 0.05], attack: 0.09, release: 0.22,
    vibrato: { rate: 4.4, depth: 0.0015, delay: 0.5 }, filter: { mult: 5, q: 0.7 }, noise: { level: 0.02, mult: 3 }, pan: -0.35, loud: 0.13, ensemble: pair, note: '中聲部和聲填充、遠方號角，起音最慢' },
  trumpet: { zh: '小號', family: 'brass', range: [54, 88], harmonics: [1, 0.78, 0.62, 0.48, 0.36, 0.26, 0.18, 0.12], attack: 0.035, release: 0.16,
    vibrato: { rate: 5, depth: 0.002, delay: 0.4 }, filter: { mult: 12, q: 0.8 }, noise: { level: 0.03, mult: 6 }, pan: 0.3, loud: 0.12, ensemble: pair, note: '只在高點與號令進場，強音泛音全開' },
  trombone: { zh: '長號', family: 'brass', range: [40, 82], harmonics: [1, 0.72, 0.55, 0.4, 0.3, 0.2, 0.14], attack: 0.055, release: 0.2,
    vibrato: { rate: 4.6, depth: 0.002, delay: 0.45 }, filter: { mult: 9, q: 0.7 }, noise: { level: 0.02, mult: 4 }, pan: 0.4, loud: 0.13, ensemble: pair, note: '莊嚴和聲、低音旋律，滑音奏法另行處理' },
  tuba: { zh: '低音號', family: 'brass', range: [29, 70], harmonics: [1, 0.58, 0.34, 0.2, 0.12, 0.07], attack: 0.08, release: 0.24,
    vibrato: { rate: 4.2, depth: 0.001, delay: 0.6 }, filter: { mult: 6, q: 0.6 }, noise: { level: 0.02, mult: 3 }, pan: 0.45, loud: 0.15, ensemble: solo, note: '銅管低音根基，與低音提琴疊根音' },
  // ── 弦樂 ──
  violin: { zh: '小提琴', family: 'strings', range: [55, 100], harmonics: [1, 0.52, 0.36, 0.27, 0.21, 0.16, 0.12, 0.09, 0.07], attack: 0.09, release: 0.22,
    vibrato: { rate: 5.6, depth: 0.005, delay: 0.22 }, filter: { mult: 10, q: 0.6 }, noise: { level: 0.05, mult: 6 }, pan: -0.45, loud: 0.1, ensemble: section, note: '第一／第二小提琴以音高與座位分部，弓毛噪聲' },
  viola: { zh: '中提琴', family: 'strings', range: [48, 91], harmonics: [1, 0.56, 0.34, 0.24, 0.17, 0.12, 0.08], attack: 0.1, release: 0.24,
    vibrato: { rate: 5.2, depth: 0.0045, delay: 0.25 }, filter: { mult: 8, q: 0.6 }, noise: { level: 0.05, mult: 5 }, pan: -0.15, loud: 0.11, ensemble: section, note: '內聲部節奏型與和聲，音色比小提琴暗' },
  cello: { zh: '大提琴', family: 'strings', range: [36, 84], harmonics: [1, 0.6, 0.42, 0.3, 0.22, 0.15, 0.1, 0.07], attack: 0.11, release: 0.26,
    vibrato: { rate: 5, depth: 0.004, delay: 0.25 }, filter: { mult: 9, q: 0.6 }, noise: { level: 0.06, mult: 5 }, pan: 0.35, loud: 0.12, ensemble: section, note: '對位線與低音旋律，弓壓感最明顯' },
  bass: { zh: '低音提琴', family: 'strings', range: [28, 72], harmonics: [1, 0.5, 0.3, 0.18, 0.11, 0.07], attack: 0.13, release: 0.3,
    vibrato: { rate: 4.6, depth: 0.003, delay: 0.4 }, filter: { mult: 7, q: 0.5 }, noise: { level: 0.06, mult: 4 }, pan: 0.5, loud: 0.14, ensemble: section, note: '根音長音，通常低大提琴八度' },
  pizz: { zh: '弦樂撥奏', family: 'strings', range: [28, 96], harmonics: [1, 0.4, 0.18, 0.08], attack: 0.004, release: 0.4,
    vibrato: { rate: 0, depth: 0, delay: 0 }, filter: { mult: 8, q: 0.5 }, noise: { level: 0.08, mult: 5 }, pan: -0.2, loud: 0.5, ensemble: solo, note: '撥弦緩衝合成，輕配器與節奏點綴' },
  // ── 豎琴 ──
  harp: { zh: '豎琴', family: 'harp', range: [28, 103], harmonics: [1, 0.35, 0.16, 0.07], attack: 0.003, release: 1.2,
    vibrato: { rate: 0, depth: 0, delay: 0 }, filter: { mult: 8, q: 0.5 }, noise: { level: 0.02, mult: 6 }, pan: 0.55, loud: 0.5, ensemble: solo, note: '琶音與過門，撥弦緩衝合成（既有）' },
  // ── 打擊 ──
  timpani: { zh: '定音鼓', family: 'percussion', range: [38, 65], harmonics: [1, 0.6, 0.35, 0.18], attack: 0.004, release: 0.9,
    vibrato: { rate: 0, depth: 0, delay: 0 }, filter: { mult: 6, q: 0.7 }, noise: { level: 0.12, mult: 2 }, pan: 0, loud: 0.55, ensemble: solo, note: '有音高，根音／五度節奏型與滾奏' },
  bassdrum: { zh: '大鼓', family: 'percussion', range: [0, 127], harmonics: [1], attack: 0.003, release: 0.7,
    vibrato: { rate: 0, depth: 0, delay: 0 }, filter: { mult: 4, q: 0.5 }, noise: { level: 0.2, mult: 2 }, pan: 0.15, loud: 0.6, ensemble: solo, note: '無音高，段落重拍；pitch 欄位忽略' },
  snare: { zh: '小鼓', family: 'percussion', range: [0, 127], harmonics: [1], attack: 0.002, release: 0.25,
    vibrato: { rate: 0, depth: 0, delay: 0 }, filter: { mult: 10, q: 0.6 }, noise: { level: 0.7, mult: 8 }, pan: -0.2, loud: 0.4, ensemble: solo, note: '噪聲＋鼓身共鳴，行進節奏' },
  triangle: { zh: '三角鐵', family: 'percussion', range: [0, 127], harmonics: [1, 0.5, 0.3], attack: 0.001, release: 1.4,
    vibrato: { rate: 0, depth: 0, delay: 0 }, filter: { mult: 16, q: 1 }, noise: { level: 0.05, mult: 12 }, pan: 0.6, loud: 0.22, ensemble: solo, note: '非諧泛音金屬聲，點綴高點' },
  cymbal: { zh: '鈸', family: 'percussion', range: [0, 127], harmonics: [1], attack: 0.002, release: 2.2,
    vibrato: { rate: 0, depth: 0, delay: 0 }, filter: { mult: 14, q: 0.5 }, noise: { level: 0.8, mult: 10 }, pan: 0.4, loud: 0.35, ensemble: solo, note: '高通噪聲長衰減，全奏高潮' },
  glockenspiel: { zh: '鐘琴', family: 'percussion', range: [72, 108], harmonics: [1, 0.45, 0.22, 0.1], attack: 0.001, release: 1.6,
    vibrato: { rate: 0, depth: 0, delay: 0 }, filter: { mult: 14, q: 0.8 }, noise: { level: 0.03, mult: 10 }, pan: 0.5, loud: 0.26, ensemble: solo, note: '有音高，旋律高八度閃爍' },
};

export const INSTRUMENT_NAMES = Object.keys(INSTRUMENTS) as InstrumentName[];
/** 撥弦／打擊走緩衝合成，其餘走振盪器 */
export const BUFFERED: ReadonlySet<InstrumentName> = new Set(['pizz', 'harp', 'timpani', 'bassdrum', 'snare', 'triangle', 'cymbal', 'glockenspiel']);

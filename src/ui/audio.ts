/**
 * 遊戲的聲音：全部用 Web Audio 即時合成，沒有音檔（docs/audio.md）。
 * 沒有 AudioContext、還沒點過畫面或已靜音時，每個函式都安靜略過，不會丟錯。
 */
import type { GameAction, Result } from '../save/actions.ts';
import { compile, SCORES, songBeats, type Note, type SongName, type Voice } from './audio-songs.ts';
import { BUFFERED, INSTRUMENTS, type InstrumentName } from './audio-instruments.ts';

import type { Call } from '../engine/react.ts';

export type Sfx = 'right' | 'wrong' | 'slash' | 'guard' | 'breath' | 'combo' | 'hurt' | 'naming' | 'chest' | 'coin' | 'page' | 'tap'
  | 'feed' | 'pet' | 'level' | 'evolve' | 'paddy-call' | 'shoal-splash' | 'step-grass' | 'step-stone' | 'step-wood' | 'dig' | 'tear' | 'bell' | 'clang' | Call;

const MUSIC = 0.42, SFX = 0.5;
/** 作答時音樂降到幾成 */
const HUSH = 0.55;
/** 提前排幾秒的音：載入戰鬥大圖時主執行緒會停頓，太短會斷拍 */
const AHEAD = 0.9, TICK = 200, FADE = 1.4;
const KEY = 'dragon-sound';

/** 一個 AudioContext 上的混音臺與音色快取 */
export interface Desk {
  ctx: BaseAudioContext; music: GainNode; sfx: GainNode;
  cache: Map<string, AudioBuffer>; waves: Record<string, PeriodicWave>;
  /** 正在發聲的音源；結束就移除 */
  live: Set<AudioScheduledSourceNode>;
}

const hz = (pitch: number): number => 440 * 2 ** ((pitch - 69) / 12);
const RATE = 24_000;

function sample(d: Desk, key: string, secs: number, fill: (data: Float32Array) => void): AudioBuffer {
  let b = d.cache.get(key);
  if (!b) { b = d.ctx.createBuffer(1, Math.ceil(secs * RATE), RATE); fill(b.getChannelData(0)); d.cache.set(key, b); }
  return b;
}
function normalize(data: Float32Array, peak: number): void {
  let top = 0;
  for (const v of data) top = Math.max(top, Math.abs(v));
  for (let i = 0; i < data.length; i++) data[i]! *= peak / (top || 1);
}
/** 撥弦：逐泛音相加，越高的泛音消失越快。每個音高只算一次 */
function string(d: Desk, voice: 'lute' | 'harp', pitch: number): AudioBuffer {
  const lute = voice === 'lute', secs = lute ? 1.5 : 2.2;
  return sample(d, `${voice}${pitch}`, secs, (data) => {
    const f = hz(pitch), size = Math.sqrt(f / 300);
    // 魯特琴每一弦是兩條一組，微微不準才有那種音色
    for (const detune of lute ? [0.9988, 1.0012] : [1]) for (let n = 1; n <= (lute ? 14 : 8); n++) {
      const w = (2 * Math.PI * f * detune * n) / RATE;
      if (w > 2) break;
      const amp = Math.sin(Math.PI * n * (lute ? 0.14 : 0.37)) / n ** (lute ? 1.35 : 1.7), keep = Math.exp(-((lute ? 2.2 + 0.9 * n : 1.4 + 0.8 * n) * size) / RATE);
      // 遞迴正弦，不必每個取樣都呼叫 Math.sin
      const k = 2 * Math.cos(w);
      const phase = (Math.PI * n * n) / 14; // 各泛音錯開相位，波形才不會每個週期擠出一個尖刺
      let a = Math.sin(phase), b = Math.sin(phase - w), env = amp;
      for (let i = 0; i < data.length; i++) { data[i]! += a * env; const next = k * a - b; b = a; a = next; env *= keep; }
    }
    const tail = RATE * 0.1, rise = RATE * 0.003;
    for (let i = 0; i < data.length; i++) data[i]! *= Math.min(1, i / rise, (data.length - i) / tail);
    normalize(data, 0.8);
  });
}
export const noiseOf = (d: Desk): AudioBuffer => sample(d, 'noise', 1.5, (data) => { for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1; });
const drumOf = (d: Desk): AudioBuffer => sample(d, 'drum', 0.45, (data) => {
  let phase = 0, soft = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / RATE;
    phase += (2 * Math.PI * (112 + 70 * Math.exp(-t * 30))) / RATE;
    soft += (Math.random() * 2 - 1 - soft) * 0.18;
    data[i] = (Math.sin(phase) * Math.exp(-t * 11) + soft * 0.7 * Math.exp(-t * 45)) * Math.min(1, t / 0.003, (0.45 - t) / 0.05);
  }
  normalize(data, 0.8);
});

export function openDesk(ctx: BaseAudioContext): Desk {
  const gain = (v: number, to: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  // 只在好幾個聲音疊在一起時壓住尖峰
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.2;
  limit.connect(ctx.destination);
  const echo = ctx.createConvolver(), room = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 1.3), ctx.sampleRate);
  for (const c of [0, 1]) {
    const data = room.getChannelData(c);
    let soft = 0;
    for (let i = 0; i < data.length; i++) { soft += (Math.random() * 2 - 1 - soft) * 0.35; data[i] = soft * (1 - i / data.length) ** 3; }
  }
  echo.buffer = room;
  echo.connect(gain(0.5, limit));
  const wave = (list: number[]) => ctx.createPeriodicWave(new Float32Array(list.length + 1), new Float32Array([0, ...list]));
  const music = gain(MUSIC, limit), sfx = gain(SFX, limit);
  music.connect(gain(0.34, echo)); sfx.connect(gain(0.25, echo));
  return {
    ctx, music, sfx, cache: new Map(), live: new Set(),
    waves: { flute: wave([1, 0.16, 0.12, 0.03, 0.02]), organ: wave([1, 0.55, 0.3, 0.28, 0.06, 0.12, 0, 0.05]),
      // 舊粗分音色保留（既有曲子用）；新樂器泛音譜來自 audio-instruments.ts
      strings: wave([1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.13, 0.1]), reed: wave([1, 0.1, 0.45, 0.08, 0.25, 0.05, 0.12]), brass: wave([1, 0.7, 0.5, 0.35, 0.2, 0.1]),
      ...Object.fromEntries(Object.entries(INSTRUMENTS).map(([k, v]) => [k, wave([...v.harmonics])])) },
  };
}

/** 開始發聲；結束後把整串節點拆掉，長時間播放才不會累積 */
function run(d: Desk, src: AudioScheduledSourceNode, at: number, until: number, chain: readonly AudioNode[]): void {
  d.live.add(src);
  src.onended = () => { d.live.delete(src); src.disconnect(); for (const n of chain) n.disconnect(); };
  src.start(at); src.stop(until);
}

/** 打擊／撥奏緩衝：逐取樣合成，每個音高只算一次（定音鼓、鐘琴有音高，其餘忽略 pitch） */
function struck(d: Desk, voice: InstrumentName, pitch: number): AudioBuffer {
  const secs = { pizz: 1.1, timpani: 1.6, bassdrum: 0.9, snare: 0.35, triangle: 1.8, cymbal: 2.6, glockenspiel: 2, harp: 2.2 }[voice as 'pizz'] ?? 1;
  return sample(d, `hit${voice}${pitch}`, secs, (data) => {
    const f = hz(pitch);
    for (let i = 0; i < data.length; i++) {
      const t = i / RATE, r = Math.random() * 2 - 1;
      let v = 0;
      if (voice === 'timpani') v = (Math.sin(2 * Math.PI * f * t) + 0.6 * Math.sin(2 * Math.PI * f * 1.5 * t) * Math.exp(-t * 6) + 0.3 * Math.sin(2 * Math.PI * f * 2.02 * t) * Math.exp(-t * 9)) * Math.exp(-t * 3.2) + r * 0.12 * Math.exp(-t * 60);
      else if (voice === 'bassdrum') v = Math.sin(2 * Math.PI * (52 + 40 * Math.exp(-t * 25)) * t) * Math.exp(-t * 7) + r * 0.2 * Math.exp(-t * 50);
      else if (voice === 'snare') v = r * 0.75 * Math.exp(-t * 22) + Math.sin(2 * Math.PI * 185 * t) * 0.4 * Math.exp(-t * 35);
      else if (voice === 'triangle') v = [5230, 7610, 10440, 13900].reduce((a, hz2, k) => a + Math.sin(2 * Math.PI * hz2 * t) * 0.3 / (k + 1) * Math.exp(-t * (2.5 + k)), 0);
      else if (voice === 'cymbal') v = (r - (data[i - 1] ?? 0) * 0.7) * Math.exp(-t * 1.8) * Math.min(1, t / 0.004);
      else if (voice === 'glockenspiel') v = [1, 2.76, 5.4, 8.9].reduce((a, m, k) => a + Math.sin(2 * Math.PI * f * m * t) * 0.5 / (k + 1) ** 1.4 * Math.exp(-t * (2 + k * 1.6)), 0);
      else if (voice === 'pizz') v = [1, 2, 3, 4].reduce((a, m, k) => a + Math.sin(2 * Math.PI * f * m * t) * 0.55 / (k + 1) ** 1.6 * Math.exp(-t * (5 + k * 3)), 0) + r * 0.06 * Math.exp(-t * 80);
      data[i] = v * Math.min(1, t / 0.002, (secs - t) / 0.08);
    }
    normalize(data, 0.8);
  });
}
/** 新樂器：泛音譜振盪器（合奏微失諧）＋動態低通＋噪聲層＋顫音＋座位定位 */
function playInstrument(d: Desk, out: AudioNode, voice: InstrumentName, pitch: number, at: number, len: number, vol: number): void {
  const { ctx } = d, spec = INSTRUMENTS[voice];
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (pan) { pan.pan.value = spec.pan; pan.connect(out); }
  const dest: AudioNode = pan ?? out;
  if (BUFFERED.has(voice)) {
    const src = ctx.createBufferSource(), g = ctx.createGain(), stop = at + Math.max(len, spec.release) + 0.4;
    src.buffer = voice === 'harp' ? string(d, 'harp', pitch) : struck(d, voice, pitch);
    g.gain.setValueAtTime(vol * spec.loud, at); g.gain.linearRampToValueAtTime(0, stop);
    src.connect(g); g.connect(dest); return run(d, src, at, stop + 0.02, pan ? [g, pan] : [g]);
  }
  const f = hz(pitch), hold = Math.max(spec.attack, len - 0.05), end = at + hold + spec.release;
  const filter = ctx.createBiquadFilter(), g = ctx.createGain();
  filter.type = 'lowpass'; filter.Q.value = spec.filter.q;
  // 動態濾波：起音亮、持續暗一點，力度越大越亮（銅管尤其明顯）
  const bright = Math.min(12000, f * spec.filter.mult * (0.55 + vol));
  filter.frequency.setValueAtTime(bright * 0.6, at);
  filter.frequency.linearRampToValueAtTime(bright, at + spec.attack + 0.04);
  filter.frequency.linearRampToValueAtTime(bright * 0.72, at + hold);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol * spec.loud, at + spec.attack);
  g.gain.linearRampToValueAtTime(vol * spec.loud * 0.82, at + hold);
  g.gain.linearRampToValueAtTime(0, end);
  filter.connect(g); g.connect(dest);
  for (const cents of spec.ensemble) {
    const o = ctx.createOscillator();
    o.setPeriodicWave(d.waves[voice]!); o.frequency.value = f; o.detune.value = cents;
    o.connect(filter);
    if (spec.vibrato.depth > 0 && len > 0.55) {
      const lfo = ctx.createOscillator(), deep = ctx.createGain();
      lfo.frequency.value = spec.vibrato.rate;
      deep.gain.setValueAtTime(0, at + spec.vibrato.delay);
      deep.gain.linearRampToValueAtTime(f * spec.vibrato.depth, at + spec.vibrato.delay + 0.4);
      lfo.connect(deep); deep.connect(o.frequency);
      run(d, lfo, at, end, [deep]);
    }
    run(d, o, at, end + 0.02, cents === spec.ensemble[0] ? [filter, g, ...(pan ? [pan] : [])] : []);
  }
  if (spec.noise.level > 0) { // 弓毛／氣息／簧片噪聲，起音最明顯
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
    src.buffer = noiseOf(d); src.loop = true;
    bp.type = 'bandpass'; bp.Q.value = 0.9; bp.frequency.value = Math.min(9000, f * spec.noise.mult);
    ng.gain.setValueAtTime(0, at);
    ng.gain.linearRampToValueAtTime(vol * spec.loud * spec.noise.level, at + Math.min(0.08, spec.attack));
    ng.gain.linearRampToValueAtTime(vol * spec.loud * spec.noise.level * 0.4, at + hold);
    ng.gain.linearRampToValueAtTime(0, end);
    src.connect(bp); bp.connect(ng); ng.connect(dest);
    run(d, src, at, end + 0.02, [bp, ng]);
  }
}
/** 用某個音色演奏一個音。at、len 為秒 */
function sing(d: Desk, out: AudioNode, voice: Voice, pitch: number, at: number, len: number, vol: number): void {
  if (voice in INSTRUMENTS && voice !== 'flute' && voice !== 'harp') return playInstrument(d, out, voice as InstrumentName, pitch, at, len, vol);
  const { ctx } = d, g = ctx.createGain(), chain: AudioNode[] = [g];
  g.connect(out);
  if (voice !== 'lute' && voice !== 'harp' && voice !== 'drum') {
    const o = ctx.createOscillator(), flute = voice === 'flute',
      rise = { flute: 0.07, organ: 0.3, strings: 0.12, reed: 0.05, brass: 0.09 }[voice as 'flute'],
      fall = { flute: 0.12, organ: 0.5, strings: 0.25, reed: 0.15, brass: 0.2 }[voice as 'flute'],
      hold = Math.max(rise, len - (flute ? 0.05 : 0.1)),
      loud = vol * { flute: 0.17, organ: 0.2, strings: 0.11, reed: 0.13, brass: 0.12 }[voice as 'flute'];
    o.setPeriodicWave(d.waves[voice]!); o.frequency.value = hz(pitch);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + rise); g.gain.linearRampToValueAtTime(loud * 0.8, at + hold); g.gain.linearRampToValueAtTime(0, at + hold + fall);
    o.connect(g);
    if ((flute || voice === 'strings' || voice === 'reed') && len > 0.6) {
      // 長音後半才加入抖音
      const lfo = ctx.createOscillator(), deep = ctx.createGain();
      lfo.frequency.value = 4.8; deep.gain.setValueAtTime(0, at + 0.3); deep.gain.linearRampToValueAtTime(hz(pitch) * 0.004, at + 0.7);
      lfo.connect(deep); deep.connect(o.frequency);
      run(d, lfo, at, at + hold + fall, [deep]);
    }
    return run(d, o, at, at + hold + fall + 0.02, chain);
  }
  const src = ctx.createBufferSource(), stop = at + len + 0.35;
  src.buffer = voice === 'drum' ? drumOf(d) : string(d, voice as 'lute' | 'harp', pitch);
  g.gain.setValueAtTime(vol * 0.7, at); g.gain.setValueAtTime(vol * 0.7, at + len + 0.05); g.gain.linearRampToValueAtTime(0, stop);
  src.connect(g); run(d, src, at, stop + 0.02, chain);
}
/** 排定一段樂曲；zero 為曲首對應的時間 */
export function perform(d: Desk, out: AudioNode, notes: readonly Note[], bpm: number, zero: number): void {
  const beat = 60 / bpm;
  for (const n of notes) {
    // 每個音稍微早晚一點、輕重不同，不像機器
    const sway = Math.sin(n.at * 12.9 + n.pitch * 7.7), at = zero + n.at * beat + (n.voice === 'organ' ? 0 : 0.006 * (1 + sway));
    if (at < d.ctx.currentTime) continue;
    sing(d, out, n.voice, n.pitch, at, n.len * beat, n.vol * (1 + 0.08 * sway));
  }
}

/** 音效的材料。at 為從現在起幾秒；note 的音高是「比主音高幾個半音」，只用 0、2、7、9 及其八度，和四首曲子都合得來 */
interface Kit {
  note: (voice: Voice, step: number, at: number, len: number, vol: number) => void;
  tone: (from: number, to: number, at: number, len: number, vol: number, type?: OscillatorType) => void;
  noise: (type: BiquadFilterType, from: number, to: number, at: number, len: number, vol: number, rise?: number) => void;
}
const blade = (k: Kit, at: number, v = 1): void => {
  k.noise('bandpass', 900, 5200, at, 0.18, 0.7 * v, 0.05);
  k.tone(2490, 2440, at + 0.07, 0.3, 0.05 * v, 'triangle'); k.tone(3730, 3690, at + 0.07, 0.22, 0.03 * v, 'triangle');
};
const flame = (k: Kit, v = 1): void => { k.noise('lowpass', 260, 1500, 0, 0.85, 0.75 * v, 0.25); k.tone(70, 105, 0, 0.7, 0.22 * v); };
const EFFECTS: Record<Sfx, (k: Kit) => void> = {
  right: (k) => { k.note('harp', 12, 0, 0.3, 0.7); k.note('harp', 19, 0.09, 0.5, 0.75); k.note('harp', 24, 0.18, 0.6, 0.55); },
  // 溫和的兩個低音，像輕輕闔上書，不是警告聲
  wrong: (k) => { k.note('lute', 2, 0, 0.22, 0.6); k.note('lute', 0, 0.17, 0.4, 0.55); },
  slash: (k) => blade(k, 0),
  guard: (k) => { k.tone(210, 150, 0, 0.2, 0.4, 'triangle'); k.noise('lowpass', 1400, 300, 0, 0.1, 0.5); k.tone(988, 980, 0.01, 0.55, 0.09); k.tone(1486, 1478, 0.01, 0.4, 0.05); },
  breath: (k) => flame(k),
  combo: (k) => { flame(k); for (const i of [0, 1, 2]) blade(k, 0.52 + i * 0.15, 0.7 + i * 0.15); [12, 19, 24, 31].forEach((s, i) => k.note('harp', s, 0.92 + i * 0.05, 0.6, 0.5)); },
  // 路砧：叮、叮、叮，最後一聲留得比較久
  clang: (k) => { for (const [i, t] of [0, 0.32, 0.64].entries()) { k.noise('highpass', 3200, 2400, t, 0.03, 0.35); k.tone(1318, 1310, t, i === 2 ? 1.1 : 0.3, 0.14, 'triangle'); k.tone(2794, 2780, t, i === 2 ? 0.7 : 0.18, 0.05); } },
  hurt: (k) => { k.tone(170, 80, 0, 0.18, 0.5, 'triangle'); k.noise('lowpass', 700, 200, 0, 0.14, 0.5); },
  naming: (k) => { [0, 7, 12, 14, 19, 24, 26, 31].forEach((s, i) => k.note('harp', s, i * 0.1, 1.1, 0.62)); k.note('flute', 19, 0.8, 1.2, 0.4); k.note('organ', 0, 0.2, 1.8, 0.4); },
  chest: (k) => { k.tone(95, 150, 0, 0.26, 0.16, 'sawtooth'); k.noise('bandpass', 700, 420, 0.24, 0.08, 0.6); [12, 14, 19, 24].forEach((s, i) => k.note('harp', s, 0.32 + i * 0.08, 0.6, 0.6)); },
  coin: (k) => { k.tone(2093, 2080, 0, 0.1, 0.16, 'triangle'); k.tone(3136, 3120, 0.07, 0.35, 0.16, 'triangle'); k.tone(4186, 4170, 0.07, 0.18, 0.03); },
  page: (k) => { k.noise('bandpass', 1800, 4200, 0, 0.13, 0.3, 0.05); k.noise('bandpass', 3600, 2200, 0.1, 0.08, 0.18, 0.02); },
  tap: (k) => { k.tone(620, 420, 0, 0.05, 0.13, 'triangle'); k.noise('bandpass', 1900, 1500, 0, 0.02, 0.12); },
  feed: (k) => { [0, 0.13, 0.27].forEach((t) => k.noise('bandpass', 1500, 900, t, 0.06, 0.45)); k.tone(520, 820, 0.46, 0.14, 0.12); },
  pet: (k) => { [0, 0.11, 0.22, 0.33].forEach((t) => k.tone(118, 104, t, 0.1, 0.2, 'triangle')); k.tone(600, 780, 0.42, 0.16, 0.09); },
  level: (k) => { [0, 7, 12, 19].forEach((s, i) => { k.note('lute', s, i * 0.12, 0.6, 0.55); k.note('harp', s + 12, i * 0.12, 0.8, 0.45); }); k.note('flute', 24, 0.48, 0.9, 0.42); },
  evolve: (k) => { flame(k, 0.5); k.note('organ', 0, 0.2, 2.6, 0.5); k.note('organ', 7, 0.6, 2.2, 0.4); [0, 7, 12, 14, 19, 21, 24, 26, 31, 33, 36].forEach((s, i) => k.note('harp', s, 0.5 + i * 0.13, 1.2, 0.5)); k.note('flute', 24, 1.9, 1.5, 0.45); },
  dig: (k) => [0, 0.16, 0.32].forEach((t) => { k.noise('lowpass', 1300, 420, t, 0.1, 0.4, 0.02); k.tone(130, 90, t, 0.06, 0.12, 'triangle'); }),
  tear: (k) => { k.noise('bandpass', 2600, 4600, 0, 0.09, 0.22, 0.02); k.noise('bandpass', 1500, 2400, 0.07, 0.06, 0.16); },
  // 遠處的銅鐘：基音加上不成倍數的泛音
  bell: (k) => { k.tone(523, 521, 0, 1.5, 0.2); k.tone(1250, 1246, 0, 0.8, 0.08); k.tone(1885, 1880, 0, 0.45, 0.04); k.noise('bandpass', 2400, 1800, 0, 0.02, 0.12); },
  // 碰到東西的回應（src/engine/react.ts）：都放得很輕，連按也不吵
  baa: (k) => [0, 0.09, 0.18, 0.27].forEach((t, i) => k.tone(410 - i * 14, 380 - i * 14, t, 0.09, 0.09, 'sawtooth')),
  meow: (k) => { k.tone(560, 900, 0, 0.16, 0.12, 'triangle'); k.tone(900, 520, 0.16, 0.26, 0.12, 'triangle'); },
  woof: (k) => [0, 0.2].forEach((t) => { k.tone(330, 170, t, 0.1, 0.24, 'triangle'); k.noise('bandpass', 900, 500, t, 0.07, 0.24); }),
  cluck: (k) => [0, 0.13, 0.24, 0.42].forEach((t, i) => k.tone(i === 3 ? 760 : 620, i === 3 ? 980 : 480, t, i === 3 ? 0.14 : 0.05, 0.11, 'triangle')),
  quack: (k) => [0, 0.2].forEach((t) => { k.tone(300, 230, t, 0.12, 0.09, 'sawtooth'); k.noise('bandpass', 1200, 800, t, 0.1, 0.14); }),
  neigh: (k) => { k.noise('bandpass', 700, 380, 0, 0.2, 0.32, 0.03); k.noise('bandpass', 620, 300, 0.22, 0.26, 0.26, 0.03); },
  chirp: (k) => [0, 0.11, 0.26].forEach((t, i) => k.tone(2300 + i * 180, 2900 + i * 120, t, 0.06, 0.07)),
  chime: (k) => { k.tone(1046, 1043, 0, 1.1, 0.12); k.tone(2510, 2504, 0, 0.6, 0.05); k.tone(1318, 1315, 0.24, 0.9, 0.08); },
  splash: (k) => { k.noise('bandpass', 1100, 500, 0, 0.16, 0.3, 0.01); [0.14, 0.27, 0.36].forEach((t, i) => k.tone(620 + i * 210, 980 + i * 240, t, 0.05, 0.07)); },
  rustle: (k) => [0, 0.08, 0.17].forEach((t) => k.noise('bandpass', 3400, 2300, t, 0.09, 0.16, 0.02)),
  crackle: (k) => { k.noise('lowpass', 500, 900, 0, 0.3, 0.26, 0.08); [0.05, 0.13, 0.18, 0.3].forEach((t) => k.noise('highpass', 2600, 2200, t, 0.015, 0.26)); },
  knock: (k) => [0, 0.14].forEach((t) => { k.tone(240, 150, t, 0.06, 0.2, 'triangle'); k.noise('bandpass', 900, 600, t, 0.03, 0.18); }),
  thud: (k) => { k.tone(150, 90, 0, 0.09, 0.22, 'triangle'); k.noise('lowpass', 900, 300, 0, 0.06, 0.24); },
  squeak: (k) => { k.tone(480, 700, 0, 0.16, 0.05, 'sawtooth'); k.tone(640, 430, 0.2, 0.18, 0.05, 'sawtooth'); },
  drum: (k) => [0, 0.16, 0.3].forEach((t, i) => { k.tone(i === 2 ? 170 : 130, 74, t, 0.14, 0.36, 'triangle'); k.noise('lowpass', 700, 260, t, 0.05, 0.22); }),
  pluck: (k) => [0, 7, 12].forEach((s, i) => k.note('harp', s, i * 0.14, 0.7, 0.45)),
  // 一小串短鳴與魚尾濺水。共用效果音的音量、靜音和同時發聲上限。
  'paddy-call': (k) => {
    for(const t of [0,.078,.142]){
      k.noise('bandpass',1880,1340,t,.042,.064);
      k.tone(1620,1320,t,.045,.038,'triangle');
    }
  },
  'shoal-splash': (k) => {
    k.noise('bandpass',2550,730,0,.19,.14,.024);
    k.noise('highpass',2450,3600,.048,.12,.055);
  },
  'step-grass': (k) => k.noise('lowpass', 1600, 600, 0, 0.09, 0.09, 0.02),
  'step-stone': (k) => { k.noise('bandpass', 2100, 1500, 0, 0.035, 0.12); k.tone(170, 120, 0, 0.05, 0.05); },
  'step-wood': (k) => { k.tone(210, 130, 0, 0.08, 0.09, 'triangle'); k.noise('bandpass', 800, 500, 0, 0.04, 0.08); },
};
export const SFX_NAMES = Object.keys(EFFECTS) as Sfx[];

export function strikeUp(d: Desk, name: Sfx, start: number, tonic: number, loud = 1): void {
  const { ctx } = d;
  const shape = (at: number, len: number, vol: number, rise: number) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * loud, at + rise); g.gain.setTargetAtTime(0, at + rise, len / 4); g.gain.linearRampToValueAtTime(0, at + rise + len * 1.4);
    g.connect(d.sfx);
    return g;
  };
  EFFECTS[name]({
    note: (voice, step, at, len, vol) => sing(d, d.sfx, voice, tonic + step, start + at, len, vol * 0.72),
    tone: (from, to, at, len, vol, type = 'sine') => {
      const o = ctx.createOscillator(), t = start + at, g = shape(t, len, vol, 0.004);
      o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
      o.connect(g); run(d, o, t, t + len * 1.4 + 0.02, [g]);
    },
    noise: (type, from, to, at, len, vol, rise = 0.004) => {
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), t = start + at, g = shape(t, len, vol, rise);
      src.buffer = noiseOf(d); src.loop = true;
      f.type = type; f.Q.value = type === 'bandpass' ? 1.1 : 0.7; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
      src.connect(f); f.connect(g); run(d, src, t, t + rise + len * 1.4 + 0.02, [f, g]);
    },
  });
}

/** 遊戲動作成功後的音效；沒列出的不出聲 */
const CUES: Partial<Record<GameAction['type'], Sfx>> = { win: 'naming', ending: 'naming', open: 'chest', buy: 'coin', sell: 'coin', temper: 'clang', feed: 'feed', pet: 'pet', play: 'pet', evolve: 'evolve' };

interface Playing { name: SongName; bus: GainNode; zero: number; next: number }

class Sound {
  private desk: (Desk & { ctx: AudioContext }) | null = null;
  private want: SongName | null = null;
  private now: Playing | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private songs = new Map<SongName, Note[]>();
  /** 每首停在第幾拍；回來時從那一小節接著播 */
  private left = new Map<SongName, number>();
  private last = new Map<Sfx, number>();
  private quiet = false;
  /** 這臺裝置選過的開關；null 為沒選過 */
  chosen: boolean | null = null;
  on = true;

  constructor() {
    try { const v = localStorage.getItem(KEY); if (v) this.on = this.chosen = v === 'on'; } catch { /* 讀不到就當作沒選過 */ }
  }

  /** 混音臺要算十分之一秒左右的波形和殘響。封面閒著時先備好，停著不出聲，孩子按「繼續」那一下才不會沒有反應。關了聲音就不備 */
  prepare(): void { if (this.on && !this.tapped) this.build(); }
  /** 點過畫面沒有。沒點過以前，混音臺備好了也不出聲 */
  private tapped = false;
  private build(): boolean {
    if (this.desk) return true;
    if (typeof AudioContext === 'undefined') return false;
    try { this.desk = openDesk(new AudioContext()) as Desk & { ctx: AudioContext }; } catch (e) { console.warn('這臺裝置放不出聲音', e); return false; }
    if (this.quiet) this.hush(true);
    document.addEventListener('visibilitychange', () => this.wake());
    this.wake();
    return true;
  }
  /** 每次點按都要呼叫：第一次會啟動聲音，之後用來把被系統中斷的聲音叫回來 */
  unlock(): void {
    if (!this.on) return;
    this.tapped = true;
    if (!this.build()) return;
    // 叫醒一定要在點按的當下，手機才准出聲；排音符晚一拍，按鈕先有反應
    this.wake();
    setTimeout(() => this.start());
  }
  private wake(): void {
    const ctx = this.desk?.ctx;
    if (!ctx) return;
    // 沒有使用者手勢或裝置忙碌時會被拒絕，下次點按再試
    if (document.hidden || !this.on || !this.tapped) void ctx.suspend().catch(() => undefined);
    else if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
  }

  enable(on: boolean): void {
    this.on = this.chosen = on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* 存不了就只記到關閉頁面 */ }
    if (on) return this.unlock(); // 開關本身就是一次點按
    this.drop(0.05);
    this.wake();
  }

  /** delay：幾秒後才響，配合戰鬥動作 */
  play(name: Sfx, delay = 0, loud = 1): void {
    const d = this.desk;
    if (!d || !this.on || d.ctx.state !== 'running') return;
    const t = d.ctx.currentTime;
    // 同一個音效不連續重疊；按鈕本身已有專屬音效時，不再多一聲「按」
    if (t - (this.last.get(name) ?? -1) < 0.05 || d.live.size > 90) return;
    if (name === 'tap' && [...this.last.values()].some((v) => t - v < 0.05)) return;
    this.last.set(name, t);
    strikeUp(d, name, t + 0.01 + delay, SCORES[this.want ?? 'road'].tonic, loud);
  }
  /** 存檔動作的音效 */
  cue(type: GameAction['type'], { gains, refused }: Result): void {
    const name = CUES[type];
    if (name && !refused) this.play(name);
    if (gains.level) this.play('level', name === 'naming' ? 1.2 : 0.35);
  }

  /** 換曲會交叉淡化；同一首不會重來。null 為停止 */
  music(name: SongName | null): void {
    this.want = name;
    this.start();
  }
  /** 作答時把音樂再降低 */
  hush(on: boolean): void {
    this.quiet = on;
    if (this.desk) this.fade(this.desk.music.gain, on ? MUSIC * HUSH : MUSIC, 0.8);
  }

  private fade(p: AudioParam, to: number, secs: number): void {
    const t = this.desk!.ctx.currentTime;
    p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(to, t + secs);
  }
  private start(): void {
    const d = this.desk;
    if (!d || !this.on || !this.tapped || this.now?.name === (this.want ?? undefined)) return;
    this.drop(FADE);
    if (!this.want) return;
    const name = this.want, s = SCORES[name], bus = d.ctx.createGain();
    if (!this.songs.has(name)) this.songs.set(name, compile(s));
    const from = this.left.get(name) ?? 0;
    bus.gain.value = 0; bus.connect(d.music);
    this.fade(bus.gain, s.level, FADE);
    this.now = { name, bus, zero: d.ctx.currentTime + 0.15 - (from * 60) / s.bpm, next: from };
    this.timer = setInterval(() => this.queue(), TICK);
    this.queue();
  }
  /** 把接下來一小段時間內的音排進去 */
  private queue(): void {
    const d = this.desk, p = this.now;
    if (!d || !p || d.ctx.state !== 'running') return;
    const s = SCORES[p.name], notes = this.songs.get(p.name)!, total = songBeats(s);
    const beat = 60 / s.bpm, until = (d.ctx.currentTime + AHEAD - p.zero) / beat;
    while (p.next < until) {
      const loop = Math.floor(p.next / total), base = loop * total, end = Math.min(until, base + total);
      perform(d, p.bus, notes.filter((n) => n.at + base >= p.next && n.at + base < end), s.bpm, p.zero + base * beat);
      p.next = end;
    }
  }
  private drop(secs: number): void {
    const d = this.desk, p = this.now;
    if (this.timer) clearInterval(this.timer);
    this.timer = null; this.now = null;
    if (!d || !p) return;
    const s = SCORES[p.name], played = Math.max(0, ((d.ctx.currentTime - p.zero) * s.bpm) / 60);
    this.left.set(p.name, Math.floor((played % songBeats(s)) / s.beats) * s.beats);
    this.fade(p.bus.gain, 0, secs);
    setTimeout(() => p.bus.disconnect(), (secs + 0.2) * 1000);
  }
  /** 只有玩家已開啟聲音且裝置正在播放時，野外環境音才借用混音臺。 */
  get outdoors(): Desk | null { return this.on && this.desk?.ctx.state === 'running' ? this.desk : null; }
  /** 正在發聲的音源數，檢查有沒有累積用 */
  get voices(): number { return this.desk?.live.size ?? 0; }
}

export const sound = new Sound();

/** Smoke／edge：六首曲子的樂譜資料，以及沒有聲音裝置時不丟錯（docs/audio.md） */
import { describe, expect, test } from 'bun:test';
import { sound, SFX_NAMES, type Desk } from '../src/ui/audio.ts';
import { EventEmitter } from 'node:events';
import { TerrainAudio } from '../src/ui/audio-terrain.ts';
import { Realm, type Shape } from '../src/engine/realm.ts';
import { kingdom, terrain } from '../src/ui/content.ts';
import shape from '../src/content/maps/kingdom-shape.json';
import { barsOf, compile, pitchOf, SCORES, songBeats, spread, type SongName, type Voice } from '../src/ui/audio-songs.ts';

const RANGE: Record<Exclude<Voice, 'drum'>, [string, string]> = { lute: ['G2', 'A5'], harp: ['G2', 'C6'], flute: ['G4', 'C6'], organ: ['G2', 'E4'], strings: ['G2', 'C6'], reed: ['G3', 'C6'], brass: ['G2', 'C6'],
  oboe: ['A#3', 'C6'], clarinet: ['D3', 'C6'], bassoon: ['A#1', 'C5'], horn: ['F2', 'C6'], trumpet: ['F#3', 'C6'], trombone: ['E2', 'C6'], tuba: ['C1', 'F4'],
  violin: ['G3', 'C7'], viola: ['C3', 'C6'], cello: ['C2', 'C6'], bass: ['C1', 'C5'], pizz: ['C1', 'C7'],
  timpani: ['D2', 'F4'], bassdrum: ['C1', 'C7'], snare: ['C1', 'C7'], triangle: ['C1', 'C7'], cymbal: ['C1', 'C7'], glockenspiel: ['C5', 'C8'] };

describe('smoke：曲子', () => {
  for (const [name, song] of Object.entries(SCORES)) {
    const notes = compile(song);
    test(`${name}：每小節拍數正確、至少十六小節、有對比段落`, () => {
      for (const [key, s] of Object.entries(song.sections)) {
        const bars = s.chords.split(' ').length;
        expect([key, bars]).toEqual([key, 8]);
        for (const [voice, line] of s.lines) {
          expect([key, voice, barsOf(line).length]).toEqual([key, voice, bars]);
          barsOf(line).forEach((bar, i) => expect([key, voice, i + 1, bar.reduce((n, [, len]) => n + len, 0)]).toEqual([key, voice, i + 1, song.beats]));
        }
        for (const [voice, figure] of s.figures) expect(figure).toMatch(voice === 'drum' ? /^[xo.]+$/ : /^[0-5.]+$/);
      }
      expect(songBeats(song) / song.beats).toBeGreaterThanOrEqual(16);
      expect(song.form.every((f) => song.sections[f])).toBe(true);
      expect(new Set(song.form).size).toBeGreaterThanOrEqual(3);
    });
    test(`${name}：循環首尾相接，音都在調式與合理音域內`, () => {
      expect(notes[0]!.at).toBe(0);
      expect(Math.max(...notes.map((n) => n.at))).toBeLessThan(songBeats(song));
      const tail = Math.max(...notes.filter((n) => n.voice !== 'drum').map((n) => n.at + n.len));
      expect(tail).toBeLessThanOrEqual(songBeats(song) + song.beats / 2); // 尾音只會稍微疊到下一輪
      const scale = song.mode.map((i) => (i + song.tonic) % 12);
      for (const n of notes) {
        if (n.voice === 'drum') continue;
        const [low, high] = RANGE[n.voice];
        expect({ ...n, ok: n.pitch >= pitchOf(low) && n.pitch <= pitchOf(high) && scale.includes(n.pitch % 12) }).toMatchObject({ ok: true });
      }
    });
    test(`${name}：旋律落在和弦上，聲部之間沒有持續的半音相撞`, () => {
      for (const [key, s] of Object.entries(song.sections)) for (const [voice, line] of s.lines) barsOf(line).forEach((bar, i) => {
        const chord = spread(s.chords.split(' ')[i]!).map((p) => p % 12), first = bar[0]![0];
        if (first !== 'r') expect([key, voice, i + 1, first, chord.includes(pitchOf(first) % 12)]).toEqual([key, voice, i + 1, first, true]);
      });
      const pitched = notes.filter((n) => n.voice !== 'drum');
      const clash = pitched.flatMap((a, i) => pitched.slice(i + 1, i + 40).filter((b) => [1, 11].includes(Math.abs(a.pitch - b.pitch) % 12) && Math.min(a.at + a.len, b.at + b.len) - Math.max(a.at, b.at) >= 1).map((b) => [a, b]));
      expect(clash).toEqual([]);
    });
  }
});

describe('edge：沒有聲音裝置', () => {
  test('沒有 AudioContext 與 localStorage 時，全部安靜略過', () => {
    expect(typeof AudioContext).toBe('undefined');
    sound.unlock();
    for (const n of SFX_NAMES) sound.play(n);
    for (const n of [...Object.keys(SCORES) as SongName[], null]) sound.music(n);
    sound.hush(true); sound.hush(false);
    sound.enable(false); expect(sound.on).toBe(false);
    sound.enable(true); sound.unlock();
    expect([sound.on, sound.voices]).toEqual([true, 0]);
  });
});

test('混音臺在封面先備好：沒點過畫面以前不出聲，點下去那一刻就叫醒；關了聲音的不備', async () => {
  const g = globalThis as Record<string, unknown>, was = { AudioContext: g.AudioContext, document: g.document }, calls: string[] = [];
  /** 什麼都接得住的假音源 */
  const any = (more: object = {}): object => new Proxy(Object.assign(() => undefined, more), { get: (o, k) => (k in more ? (more as Record<PropertyKey, unknown>)[k] : k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : any()), set: () => true, apply: () => any({ getChannelData: () => new Float32Array(8) }) });
  let made = 0;
  g.AudioContext = function () { made++; const ctx = { state: 'suspended', currentTime: 0, sampleRate: 100, suspend: async () => { calls.push('停'); }, resume: async () => { calls.push('醒'); ctx.state = 'running'; } }; return any(ctx); };
  g.document = { hidden: false, addEventListener() {} };
  try {
    const Sound = sound.constructor as new () => typeof sound, one = new Sound(), off = new Sound();
    off.on = false; off.prepare(); expect(made).toBe(0);
    one.music('road'); one.prepare(); one.prepare();
    expect([made, one.voices, ...calls]).toEqual([1, 0, '停']);
    one.unlock(); expect(calls).toEqual(['停', '醒']); // 同一拍就叫醒，晚了手機不准
    expect(made).toBe(1); one.enable(false); await new Promise((ok) => setTimeout(ok, 5));
    expect(one.voices).toBe(0);
  } finally { for (const [k, v] of Object.entries(was)) if (v === undefined) delete g[k]; else g[k] = v; }
});

test('野外聲音：從林地走到溪邊，進入戰鬥、開面板與離場都收回音源', () => {
  const r = new Realm(kingdom, shape as unknown as Shape, terrain);
  const events = new EventEmitter();
  const target = (n: number) => expect(Number.isFinite(n) && n >= 0).toBe(true);
  // Bun 沒有 Web Audio。用同一條地圖路徑跑過靜音和已解鎖兩種情況。
  const node = { connect() {}, disconnect() {} };
  const ctx = {
    state: 'running', currentTime: 0,
    createBuffer: (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => ({ ...node, playbackRate: {}, start() {}, onended() {}, stop() { this.onended(); } }),
    createGain: () => ({ ...node, gain: { setTargetAtTime: target } }),
    createBiquadFilter: () => ({ ...node, frequency: { setTargetAtTime: target } }),
  };
  const d = { ctx, live: new Set(), cache: new Map() } as unknown as Desk;
  const audio = new TerrainAudio(() => sound.on ? d : null);
  const walk = (x: number, y: number, held = false) => {
    ctx.currentTime += .3;
    audio.update(ctx.currentTime * 1000, r, x, y, held);
    return d.live.size;
  };
  new TerrainAudio().update(0, r, 97, 691, false);
  for (const event of ['shutdown', 'destroy']) {
    audio.bind(events);
    expect(walk(97, 691)).toBe(2);
    // 河水停住時不開溪流氣泡音源，復流後用同一場景恢復。
    ctx.currentTime+=.3;
    audio.update(ctx.currentTime*1000,r,325.5,526.5,false,undefined,0,0,true);
    expect(d.live.size).toBe(2);
    expect(walk(325.5, 526.5)).toBe(3);
    for (const [x,y] of r.rivers.lines[0]!.filter((_,i) => i % 30 === 0)) expect(walk(x,y)).toBe(3);
    events.emit('sleep');
    expect(d.live.size).toBe(0);
    expect(walk(287, 402)).toBe(2);
    expect(walk(287, 402, true)).toBe(0);
    expect(walk(97, 674)).toBe(2);
    events.emit(event);
    expect(events.eventNames()).toHaveLength(0);
    expect(d.live.size).toBe(0);
  }
  expect(d.cache.size).toBe(2);
});

/** 王國野外的風、水與葉聲。只跟著走路更新，沒有另一個計時器。 */
import type { Water } from '../../assets/map/kingdom048/runoff.ts';
import type { Realm } from '../engine/realm.ts';
import { riverNear } from '../engine/landform/channel.ts';
import { habitatAt, habitatElevation } from '../engine/landform/ecology.ts';
import { inCreek } from '../engine/landform/streams.ts';
import { noiseOf, sound, type Desk } from './audio.ts';

interface Events {
  on(event: string, fn: () => void): unknown;
  once(event: string, fn: () => void): unknown;
  off(event: string, fn: () => void): unknown;
}

// 小氣泡離開水面時音高上揚，大小、出現間隔、衰減速度各不相同。
// 四秒單聲道約 192 KB，第一次走到水邊才做，同一臺裝置重用。
function bubbles(d: Desk) {
  const cached = d.cache.get('brook');
  if (cached) return cached;
  const b = d.ctx.createBuffer(1, 48000, 12000), data = b.getChannelData(0);
  for (let i = 0; i < data.length - 600; i += 40 + Math.floor(Math.random() * 450)) {
    const w = .22 + Math.random() ** 2 * .9, level = Math.random() * .6;
    for (let j = 0; j < 600; j++) {
      data[i+j]! += level * Math.min(1, j / 16) * Math.exp(-j * (.006 + w * .01)) * Math.sin(w * j * (1 + j / 1800));
    }
  }
  d.cache.set('brook', b);
  return b;
}

function layer(d: Desk, buffer: AudioBuffer, hz: number, rate: number) {
  const { ctx } = d, src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
  src.buffer = buffer;
  src.loop = true;
  src.playbackRate.value = rate;
  band.type = hz ? 'bandpass' : 'lowpass';
  band.frequency.value = hz || 3600;
  gain.gain.value = 0;
  src.connect(band);
  band.connect(gain);
  gain.connect(d.sfx);
  d.live.add(src);
  function release() {
    d.live.delete(src);
    src.disconnect(); band.disconnect(); gain.disconnect();
  }
  src.onended = release;
  src.start();
  return {
    set(level: number, frequency?: number) {
      gain.gain.setTargetAtTime(level, ctx.currentTime, .28);
      if (frequency) band.frequency.setTargetAtTime(frequency, ctx.currentTime, .4);
    },
    stop() {
      const t = ctx.currentTime;
      if (ctx.state !== 'running') { src.stop(); release(); return; }
      gain.gain.setTargetAtTime(0, t, .04);
      src.stop(t + .2);
    },
  };
}

type Layer = ReturnType<typeof layer>;
/** 風一陣一陣的 */
const flurry = (t: number) => 1 + .24 * Math.sin(t * 1.7) + .15 * Math.sin(t * 3.17);
/** 故事裡的強風有多大聲：和高山上的風差不多 */
const HOWL = .085;
export class TerrainAudio {
  private wind?: Layer;
  private wash?: Layer;
  private brook?: Layer;
  private next = 0;
  constructor(private desk: () => Desk | null = () => sound.outdoors) {}

  bind(events: Events) {
    const close = () => {
      events.off('sleep', this.stop);
      events.off('shutdown', close);
      events.off('destroy', close);
      this.stop();
    };
    events.on('sleep', this.stop);
    events.once('shutdown', close);
    events.once('destroy', close);
  }

  private stop = () => {
    this.wind?.stop(); this.wash?.stop(); this.brook?.stop();
    delete this.wind; delete this.wash; delete this.brook;
    this.next = 0;
  };

  /** 城鎮裡只聽雨和強風：和大地圖同一層聲音、一樣大聲，沒有平常的風和河。gust 是強風，0 到 1 */
  shower(time: number, held: boolean, rain: number, gust = 0) {
    if (time < this.next && !held) return;
    const d = held || (rain <= .01 && gust <= 0) ? null : this.desk();
    if (!d) { if (this.wash || this.wind) this.stop(); return; }
    this.next = time + 250;
    if (rain > .01) this.wash ??= layer(d, noiseOf(d), 2600, 1);
    this.wash?.set(.023*rain);
    if (gust > 0) this.wind ??= layer(d, noiseOf(d), 300, .72);
    const flutter = flurry(d.ctx.currentTime);
    this.wind?.set(HOWL * gust * flutter, 380 * flutter);
  }

  update(time: number, r: Realm, x: number, y: number, held: boolean, stage?: Water, rain=0, strong=0, stillWater=false) {
    if (time < this.next && !held) return;
    const d = held ? null : this.desk();
    if (!d) { if (this.wind) this.stop(); return; }
    this.next = time + 250;
    const habitat = habitatAt(r,x,y).id, high = Math.min(1, habitatElevation(x,y) / 3000);
    const forest = habitat === 'grove' || habitat === 'cloud' || habitat === 'fir';
    const river = riverNear(r,x,y), falls = stillWater ? 0 : river?.cascade ?? 0;
    const fine = river ? river.stage === 'source' : inCreek(x,y,2.2);
    const surf = river ? river.stage === 'lower' : habitat === 'sea' || habitat === 'shore' || habitat === 'dune';
    const lake = !river && !fine && (habitat === 'stream' || habitat === 'ravine' || habitat === 'marsh' || habitat === 'mudflat');
    const near = river ? Math.min(1, (6 - river.d) / 4) : fine ? .8 : 0;
    const rush = Math.min(1, (river?.speed ?? 0) / 4);
    const t = d.ctx.currentTime, gust = flurry(t);
    const wave = 1 + .54 * Math.sin(t * 1.2 + Math.sin(t * .83));
    // 同一組風與水聲跟著地勢漸變。水霧蓋過細水聲，河口只剩緩慢拍岸的浪。
    this.wind ??= layer(d, noiseOf(d), 300, .72);
    this.wash ??= layer(d, noiseOf(d), 900, 1);
    this.wind.set((.026 + high * .058 + .05 * falls + (HOWL - .026) * strong) * gust, (210 + high * 250 + 170 * strong * (1 - high)) * gust);
    const leaves = forest ? .017 * gust : 0;
    const water = stillWater ? 0 : surf ? .036 * wave * (river ? near : 1) : lake ? .016 * wave :
      near * (fine ? .011 : .034 + .012 * rush);
    // 雨歇後急流聲仍在，水退才漸弱。重用水聲的濾波器和音源。
    const flood=stage?.flood ?? 0;
    const volume=stage && near && !surf ? .54+stage.level+.7*flood : 1;
    this.wash.set(leaves + (water + .042 * falls)*volume + .023*rain,
      surf || lake ? 580 * wave : falls > 0 ? 1500 : fine || forest ? 2600 : 830 + 420 * rush);
    const drops = stillWater ? 0 : near * (fine ? .11 : surf ? 0 : .04) * (1 - falls);
    if (drops) this.brook ??= layer(d, bubbles(d), 0, .94);
    this.brook?.set(drops*(1-flood));
  }
}

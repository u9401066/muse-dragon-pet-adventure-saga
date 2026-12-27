/**
 * 英文配音（docs/english-voice.md）：有錄音就播錄音，沒有就用裝置內建的英文語音。
 * 裝置沒有英文語音時 ready 為 false，字幕會自動補上文字，聽寫也不會出現。
 */
import { createContext } from 'react';
import type { SeaStep, Subtitle } from '../save/types.ts';
import { sound } from './audio.ts';
import { urlNow, urlOf } from './bundle.ts';
import { clips } from '../../assets/voice/clips.ts';

/** 配音與字幕設定，由 App 提供 */
export const Speech = createContext<{ on: boolean; subtitle: Subtitle; sea: SeaStep }>({ on: false, subtitle: 'zh', sea: 'off' });
export interface Spoken { key: string; en: string; speaker: string }

/** 沒有錄音時，用高低和快慢分出每個人的聲音 */
const TONE: Record<string, [pitch: number, rate: number]> = { narrator: [1, 0.92], sylvie: [1.15, 0.95], dragon: [1.7, 1], thomas: [0.65, 0.82], bart: [0.7, 0.88], glenn: [0.8, 0.88], elder: [0.85, 0.82], boy: [1.45, 0.95], girl: [1.5, 0.95], rose: [1.2, 0.95], mira: [1.1, 0.95], finn: [0.95, 1] };
const synth = typeof window === 'undefined' ? undefined : window.speechSynthesis;

/** 有些瀏覽器念太長會自己停掉，整篇文章要一句一句排隊念。行尾是逗號的詩句接到下一行，跨段也一樣 */
export const spoken = (en: string): string[] => (en.length <= 200 ? [en] : en.replace(/,\s*\n+/g, ', ').replace(/([.!?]”?)\s+/g, '$1\n').split(/\n+/).map((s) => s.trim()).filter((s) => /[A-Za-z0-9]/.test(s)));

class Voice {
  on = true;
  private clip: HTMLAudioElement | null = null;
  private turn = 0;

  /** 優先選美式英文 */
  private get english(): SpeechSynthesisVoice | undefined {
    const all = synth?.getVoices().filter((v) => v.lang.replace('_', '-').startsWith('en')) ?? [];
    return all.find((v) => v.lang.replace('_', '-') === 'en-US') ?? all[0];
  }
  canSay(key: string): boolean { return (typeof Audio !== 'undefined' && Object.hasOwn(clips, key)) || !!this.english; }

  /** 剛好這一句念得出來：有同一句的錄音，或裝置有英文語音。錄音是整格一起錄的，只取其中一句時不能拿來播 */
  reads(line: Spoken): boolean { const c = clips[line.key]; return (typeof Audio !== 'undefined' && c?.en === line.en && c.speaker === line.speaker) || !!this.english; }

  say(line: Spoken, slow = false): void {
    this.stop();
    const mine = ++this.turn, done = () => { if (mine === this.turn) sound.hush(false); }, recording = clips[line.key];
    if (typeof Audio !== 'undefined' && recording?.en === line.en && recording.speaker === line.speaker) {
      const now = urlNow(recording.src);
      // 第一句要等聲音包下載；等的時候換了句子就不播
      if (!now) { void urlOf(recording.src).then(() => { if (this.turn === mine) this.say(line, slow); }, () => undefined); return; }
      const clip = this.clip = new Audio(now);
      clip.playbackRate = slow ? 0.8 : 1;
      const finish = () => {
        if (this.clip !== clip || this.turn !== mine) return;
        this.clip = null;
        done();
      };
      clip.onended = finish;
      clip.onerror = finish;
      sound.hush(true);
      void clip.play().catch(finish);
      return;
    }
    const voice = this.english;
    if (!voice || !synth) return;
    const [pitch, rate] = TONE[line.speaker] ?? [1, 0.92], parts = spoken(line.en);
    sound.hush(true);
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.voice = voice; u.lang = voice.lang; u.pitch = pitch; u.rate = rate * (slow ? 0.75 : 1);
      if (i === parts.length - 1) u.onend = done;
      u.onerror = done;
      synth.speak(u);
    });
  }
  stop(): void {
    this.turn++;
    if (this.clip) { this.clip.pause(); this.clip = null; }
    if (synth?.speaking || synth?.pending) synth.cancel();
    sound.hush(false);
  }
}
export const voice = new Voice();
// 有些瀏覽器第一次詢問才開始載入語音清單
synth?.getVoices();

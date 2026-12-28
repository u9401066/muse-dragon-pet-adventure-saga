/**
 * 提交檢查同時只開兩條線，一條線一個行程。這裡照上次各花幾 CPU 秒，把測試分成差不多久的兩份，免得一條做完了在等另一條。
 * 秒數每次跑完自己記進共用的 .git/precommit-seconds.json，不進 git，同一臺電腦的工作樹共用；還沒有紀錄的照 GUESS，再沒有就當 1 秒。
 * 猜錯了只是等久一點，要跑哪幾支不受影響。
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Seconds = Record<string, number>;
/** 新電腦第一次跑時用：電腦空閒時量的 CPU 秒（2026-12-28），只列 4 秒以上的 */
const GUESS: Seconds = {
  '型別：格式': 43, '型別：引擎': 33, '型別': 19,
  ...Object.fromEntries(Object.entries({ sand: 21, roam: 17, trigger: 10, 'check-quests': 14, streets: 13, socialgen: 12, sciencegen: 12, 'town-rain': 6, mathgen: 9, englishgen: 8, realm: 8, proof: 7, loregen: 6, hands: 5, pace: 5, chinesegen: 5 }).map(([n, s]) => [`./tests/${n}.smoke.ts`, s])),
  './tests/check-quests.smoke.ts（部分地區）': 3, './tests/streets.smoke.ts（部分地區）': 2,
  './assets/map/height074/network.smoke.ts': 9, './assets/map/height074/water.smoke.ts': 8, './assets/map/height074/atlas/peak-sheets.smoke.ts': 5, './assets/map/height074/terrain.smoke.ts': 4,
};
/** 只看受影響的地區時快很多，和全部查分開記 */
const nameOf = (test: string, some: boolean): string => (some ? `${test}（部分地區）` : test);
/** 型別要查多久，看改到的檔牽連多少 */
export const typesOf = (files: readonly string[]): string => (files.some((f) => /schema\.ts$/.test(f)) ? '型別：格式' : files.some((f) => f.startsWith('src/engine/')) ? '型別：引擎' : '型別');

const book = (): string => `${resolve(execFileSync('git', ['rev-parse', '--git-common-dir'], { encoding: 'utf-8' }).trim())}/precommit-seconds.json`;
const read = (): Seconds => { try { return JSON.parse(readFileSync(book(), 'utf-8')) as Seconds; } catch { return {}; } }; // 還沒有，或寫壞了：從頭記
/** 跑完記下來。別的工作樹可能同時在寫：先寫在旁邊再換上去，不會讀到一半；偶爾少記一次沒有關係 */
export function learn(more: Seconds): void {
  const file = book(), mine = `${file}.${process.pid}`;
  writeFileSync(mine, JSON.stringify({ ...read(), ...more }, null, 1)); renameSync(mine, file);
}
/** bun test 的 junit 紀錄裡，每一支測試檔實際花了幾秒 */
export const waitedIn = (junit: string, some: boolean): Seconds => Object.fromEntries([...junit.matchAll(/^ {2}<testsuite [^>]*?file="([^"]+)"[^>]*? time="([\d.]+)"/gm)].map(([, file, s]) => [nameOf(`./${file!}`, some), Number(s)]));
/** 乘上這條線的 CPU 比例，機器忙的時候也差不多 */
export function spentIn(junit: string, cpu: number, some: boolean): Seconds {
  const rows = Object.entries(waitedIn(junit, some)), all = rows.reduce((n, [, s]) => n + s, 0);
  return Object.fromEntries(rows.map(([name, s]) => [name, Math.round(s * Math.min(1, cpu / (all || 1)) * 100) / 100]));
}
/**
 * 比上次慢很多的測試：實際秒數超過上次的三倍，又多出 10 秒以上。只列出來，不擋：測試不自己寫時限，遊戲變慢要靠這裡看見。
 * crowd 是一顆核心平均有幾件事在搶，搶得越兇，等久一點越正常。沒有紀錄的不比；只看部分地區的那一份還沒有紀錄，就和全部查的比
 */
export function slower(waited: Seconds, crowd: number, before: Seconds = read()): [name: string, before: number, now: number][] {
  return Object.entries(waited).flatMap(([name, now]) => { const all = name.replace('（部分地區）', ''), was = before[name] ?? before[all] ?? GUESS[name] ?? GUESS[all], fair = (was ?? 0) * Math.max(1, crowd); return was !== undefined && now > fair * 3 && now - fair > 10 ? [[name, was, now] as [string, number, number]] : []; });
}

/** 分成兩份：[接在型別後面的, 另一條線]。久的先放，每次放進比較空的那一條。沒有型別要查、加起來又不到四秒，就不必多開一個行程 */
export function split(tests: readonly string[], types: string | null, some: boolean, seconds: Seconds = read()): [string[], string[]] {
  const cost = (name: string, plain = name) => seconds[name] ?? GUESS[name] ?? seconds[plain] ?? GUESS[plain] ?? 1;
  const jobs = tests.map((t) => [t, cost(nameOf(t, some), t)] as const).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!types && jobs.reduce((n, [, s]) => n + s, 0) < 4) return [[], jobs.map(([t]) => t)];
  const out: [string[], string[]] = [[], []], busy = [types ? cost(types) : 0, 0];
  for (const [t, s] of jobs) { const i = busy[0]! < busy[1]! ? 0 : 1; out[i]!.push(t); busy[i]! += s; }
  return out;
}

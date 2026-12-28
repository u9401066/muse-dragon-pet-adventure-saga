/**
 * 提交檢查排隊：同一臺電腦的工作樹排同一條隊，同時最多兩個人在跑。四個人一起搶，每個人都要等四倍久，還會超時。
 * 位子是系統的檔案鎖（借 SQLite 來鎖，每一種系統都有），放在共用的 .git/precommit-line。程式當掉或被強制關掉，系統自己放開，不會留下一個沒有人的位子。
 */
import { Database } from 'bun:sqlite';
import type { Subprocess } from 'bun';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

export const SEATS = 2;
/** 整次最多跑這麼久，不算排隊。bun 的時限停不住轉不完的迴圈，不設總時限，後面的人會一直排下去 */
export const LIMIT = 15 * 60_000;

/** 坐著的鎖：留著，免得被當成垃圾收走，位子就空了 */
const held = new Set<Database>();
function take(file: string): Database | null {
  const lock = new Database(file, { create: true });
  try { lock.exec('PRAGMA busy_timeout = 0'); lock.exec('BEGIN EXCLUSIVE'); held.add(lock); return lock; }
  catch (e) { lock.close(); if (/locked|busy/i.test(String(e))) return null; throw e; }
}
const free = (lock: Database): void => { if (held.delete(lock)) { lock.exec('ROLLBACK'); lock.close(); } };

/**
 * 等到有位子才回來；回傳的函式把位子讓出來。who 是自己的名字，寫給後面的人看。
 * 大家先搶「下一個」那一格，搶到的人才去看有沒有位子，所以後來的人不會插到他前面。
 */
export async function seat(dir: string, who: string, say: (text: string) => void): Promise<() => void> {
  mkdirSync(dir, { recursive: true });
  const seats = Array.from({ length: SEATS }, (_, i) => `${dir}/${i + 1}`), sitting = () => seats.map((s) => { try { return readFileSync(`${s}.txt`, 'utf-8'); } catch { return '還沒寫名字的'; } }).join('、');
  let next: Database | null = null, told = '';
  for (let round = 0; ; round++) {
    next ??= take(`${dir}/next`);
    if (next) for (const s of seats) {
      const lock = take(s);
      if (lock) { writeFileSync(`${s}.txt`, who); free(next); return () => free(lock); }
    }
    // 第一次撲空，可能只是別人剛好也在搶「下一個」那一格，不是真的滿了
    const now = sitting();
    if (round && now !== told) say(`已經有 ${SEATS} 個人在檢查：${told = now}。排隊中，輪到就自己開始`);
    await Bun.sleep(300);
  }
}

/** 看門的小程式：讀到最後一行為止，那一行是還在跑的幾組。提交檢查不管怎麼結束，這條管子都會斷，它就把那幾組整組停掉、清掉暫存的資料夾 */
const GUARD = 'now=; while read -r line; do now=$line; done; for g in $now; do kill -s KILL -- "-$g"; done; rm -rf -- "$1"';
/** 連同它自己再開的小程式，整組一起停。要用 detached 開，才會自成一組；轉不完的程式不理會客氣的通知，只能直接停 */
function fell(kid: Subprocess): void { try { process.kill(-kid.pid, 'SIGKILL'); } catch { kid.kill('SIGKILL'); } } // 整組都結束了，或系統沒有「組」

/**
 * 總時限：時間到了，還在跑的全部停掉，再叫 onLate。提交檢查自己被強制關掉時，沒有人計時，由看門的小程式停。
 * junk 是這一次暫存的資料夾，結束時一起清掉。
 */
export function curfew(onLate: () => void, ms = LIMIT, junk = '') {
  const kids = new Set<Subprocess>(), guard = Bun.spawn(['sh', '-c', GUARD, 'guard', junk], { detached: true, stdin: 'pipe', stdout: 'ignore', stderr: 'ignore' });
  const tell = (): void => { guard.stdin.write(`${[...kids].map((k) => k.pid).join(' ')}\n`); void guard.stdin.flush(); };
  const bell = setTimeout(() => { for (const kid of kids) fell(kid); onLate(); }, ms);
  guard.unref();
  return {
    /** 看著它：它結束了，留下來的小程式也一起停 */
    watch(kid: Subprocess): void { kids.add(kid); tell(); void kid.exited.then(() => { fell(kid); kids.delete(kid); tell(); }); },
    done(): void { clearTimeout(bell); void guard.stdin.end(); },
  };
}

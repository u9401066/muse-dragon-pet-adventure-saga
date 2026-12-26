/** 四、六年級與國一英語共用的零件：主詞、動詞變化、每一年級都有的問答（純函式） */
import { draft, G, type Makes } from './englishgen-core.ts';
import { ACTS, COUNT3, names, PEOPLE, type Act, type Noun, type Subject } from './englishgen-words.ts';
import type { Rng } from './mathgen-core.ts';

export const BE = { I: 'am', s: 'is', p: 'are' } as const, WAS = { I: 'was', s: 'was', p: 'were' } as const;
/** 主詞放在句子中間：My brother → my brother */
export const low = (s: Subject): string => s.en.replace(/^(You|He|She|We|They|My|The)\b/, (w) => w.toLowerCase());
/** 問對方家人的時候，My 換成 your */
export const ASKABLE = PEOPLE.filter((p) => !['I', 'We'].includes(p.en));
export const inside = (s: Subject): string => low(s).replace(/^my /, 'your ');
export const yours = (s: Subject): string => s.zh.replace(/^我/, '你');
export const ONE = PEOPLE.filter((p) => p.n === 's'), MANY = PEOPLE.filter((p) => p.n !== 's');
/** 一段動作的四種樣子 */
export const act = (a: Act, form: 'v' | 's' | 'ing' | 'past'): string => `${a[form]} ${a.rest}`;
/** 變化看得出來的動作：原形和過去式不同，也不必連著地點說 */
export const DEEDS: readonly Act[] = ACTS.filter((a) => !['go', 'get', 'use', 'visit', 'buy'].includes(a.v) && !/^在/.test(a.zh));
export const IRREGULAR: readonly Act[] = ACTS.filter((a) => !a.past.endsWith('ed') && !/^在/.test(a.zh));
/** 兩個不同的動作，動詞也不同 */
export const two = (r: Rng, pool: readonly Act[] = DEEDS): [Act, Act] => { const a = r.of(pool); return [a, r.of(pool.filter((x) => x.v !== a.v))]; };
export const some = (r: Rng, pool: readonly Act[], n: number): Act[] => { const out: Act[] = []; for (const a of r.mix(pool)) if (out.length < n && out.every((x) => x.v !== a.v)) out.push(a); return out; };
export const folk = (r: Rng, n: number): string[] => names(r.mix, n);
/** 可以拿在手上、寫得出「我的」的東西 */
export const THINGS: readonly Noun[] = COUNT3.filter((n) => /^(book|pen|pencil|eraser|ruler|notebook|bag|cup|key|chair|ball|doll|kite|robot|hat|umbrella)$/.test(n.en));
export const why = (s: Subject): string => (s.n === 's' ? `${s.en} 是一個人（第三人稱單數）` : `主詞是 ${s.en}，不是第三人稱單數`);

// ── 一問一答：每一種問句只配一種回答，三個年級用同一個架構 ────────────────

/** 在問什麼、問句、回答 */
export type Talk = readonly [string, (r: Rng) => string, (r: Rng) => string];
/** mix 是答案換過來也說得通的兩種問句（甲/乙），不放在同一題 */
export function chatting(talks: readonly Talk[], mix: ReadonlySet<string>): Makes {
  const open = (r: Rng) => { const out: Talk[] = []; for (const t of r.mix(talks)) if (out.length < 4 && out.every((x) => !mix.has(`${x[0]}/${t[0]}`) && !mix.has(`${t[0]}/${x[0]}`))) out.push(t); return out.map(([about, q, a]) => ({ about, q: q(r), a: a(r) })); };
  return G([(r) => {
    const [a, ...rest] = open(r);
    return draft(r, `A: ${a!.q}\nB: ___`, a!.a, rest.map((x) => x.a), `A 說的是「${a!.about}」，接 ${a!.a} 才對。其他三句接的是${rest.map((x) => `「${x.about}」`).join('、')}。`);
  }], [(r) => {
    const [a, ...rest] = open(r);
    return draft(r, `A: ___\nB: ${a!.a}`, a!.q, rest.map((x) => x.q), `B 回答的是「${a!.about}」，所以 A 說的是 ${a!.q} 其他三句說的是${rest.map((x) => `「${x.about}」`).join('、')}。`);
  }], [(r) => {
    const [a, b, c, d] = open(r), show = (x: string, y: string) => `${x} — ${y}`;
    return draft(r, r.of(['哪一組的問題和回答接得起來？', '四組對話裡，只有一組說得通，是哪一組？']), show(a!.q, a!.a), [show(b!.q, c!.a), show(c!.q, d!.a), show(d!.q, b!.a)], `${a!.q} 說的是「${a!.about}」，回答也對得上。其他三組的回答都被換過：說「${b!.about}」卻接「${c!.about}」，說「${c!.about}」卻接「${d!.about}」，說「${d!.about}」卻接「${b!.about}」。`);
  }]);
}

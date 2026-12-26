/** 六年級社會「國際社會」的出題句型：聯盟的表決、各地的時差。國名與規則都是編的，規則寫在題目裡 */
import { table } from './gen-figures.ts';
import { FOUR, levels, oneTrue, others, single, type Claim } from './gen-kit.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

// ── 聯盟的表決 ────────────────────────────

interface Vote { yes: number; no: number; veto: number }
const CASES = FOUR.map((n) => `${n}案`);
/** all 個國家，need 票才過；keep 個創始國裡只要有一國反對就不過 */
const union = (r: Rng) => { const all = r.n(12, 21), keep = r.n(3, 5), need = Math.floor(all / 2) + r.n(1, 3); const ballot = (): Vote => { const yes = r.n(need - 4, Math.min(all, need + 4)), no = r.n(0, all - yes), veto = no ? r.of([0, 0, r.n(1, Math.min(no, keep))]) : 0; return { yes, no, veto }; }; return { all, keep, need, ballot, rule: `聯盟有 ${all} 國，提案要有 ${need} 國以上贊成；${keep} 個創始國只要有一國反對，就不能通過` }; };
const showVotes = (list: readonly Vote[], veto = true): string => table([['', '贊成', '反對', ...(veto ? ['反對的創始國'] : [])], ...list.map((v, i) => [CASES[i]!, `${v.yes} 國`, `${v.no} 國`, ...(veto ? [v.veto ? `${v.veto} 國` : '沒有'] : [])])]);
const plain: Make = (r) => {
  const all = r.n(12, 30), half = r.n(0, 1) === 1, need = half ? Math.floor(all / 2) + 1 : Math.ceil((all * 2) / 3), list = [0, 1, 2, 3].map(() => { const yes = r.n(Math.max(2, need - 6), Math.min(all, need + 3)); return { yes, no: r.n(0, all - yes), veto: 0 }; }), at = single(list, (v) => v.yes >= need), trap = list.findIndex((v, i) => i !== at && v.yes > v.no);
  if (at === null || trap < 0 || (!half && all % 3)) return null;
  return { q: `聯盟有 ${all} 國，每國一票，要有${half ? '超過一半' : '三分之二以上'}的會員國贊成，提案才通過，有的國家沒有表示意見。哪一案通過了？`, a: CASES[at]!, w: others(r, CASES, CASES[at]!, [CASES[trap]!]), figure: showVotes(list, false), s: `${all} 國${half ? `的一半是 ${all / 2}，要` : `的三分之二是 ${need}，要`} ${need} 國以上贊成，只有${CASES[at]}的 ${list[at]!.yes} 國夠。${CASES[trap]}贊成的比反對的多，但只有 ${list[trap]!.yes} 國，還是不夠。` };
};
const veto: Make = (r) => {
  const u = union(r), list = [u.ballot(), u.ballot(), u.ballot(), u.ballot()], pass = (v: Vote) => v.yes >= u.need && !v.veto, at = single(list, pass), stop = list.findIndex((v) => v.yes >= u.need && v.veto), few = list.findIndex((v) => v.yes < u.need && !v.veto);
  if (at === null || stop < 0 || few < 0) return null;
  return { q: `${u.rule}。四個提案的結果如表，哪一案通過了？`, a: CASES[at]!, w: others(r, CASES, CASES[at]!, [CASES[stop]!, CASES[few]!]), figure: showVotes(list), s: `${CASES[at]}有 ${list[at]!.yes} 國贊成，也沒有創始國反對。${CASES[stop]}的贊成票夠，但有創始國反對；${CASES[few]}只有 ${list[few]!.yes} 國贊成，票數不夠。兩個條件都要看。` };
};
const verdict: Make = (r) => {
  const u = union(r), v = u.ballot(), enough = v.yes >= u.need, clear = !v.veto, say = (e: boolean, c: boolean) => (e && c ? '通過，兩個條件都合' : e ? '沒有通過，只因為創始國反對' : c ? '沒有通過，只因為票數不夠' : '沒有通過，兩個條件都不合'), a = say(enough, clear);
  if (enough && clear && r.n(0, 1)) return null;
  return { q: `${u.rule}。有一案 ${v.yes} 國贊成、${v.no} 國反對，${v.veto ? `反對的裡面有 ${v.veto} 個創始國` : '反對的都不是創始國'}，其他國家沒有表示意見。結果怎樣？`.replace('0 國反對，反對的都不是創始國', '沒有國家反對'), a, w: others(r, [say(true, true), say(true, false), say(false, true), say(false, false)], a), s: `${v.yes} 國贊成，${enough ? '到了' : '不到'} ${u.need} 國；創始國${clear ? '沒有反對' : `有 ${v.veto} 國反對`}。所以${a}。贊成比反對多，不代表一定通過。` };
};

// ── 時差 ─────────────────────────────────

const CITIES = ['王都', '霧港', '石堡', '月城', '沙洲', '冰原'];
const at24 = (n: number): string => (n < 0 ? `前一天 ${n + 24} 時` : n >= 24 ? `隔天 ${n - 24} 時` : `當天 ${n} 時`);
/** 各城比王都早或晚幾小時；早的時鐘走在前面 */
const zones = (r: Rng) => { const names = ['王都', ...r.mix(CITIES.slice(1)).slice(0, 3)], gap = [0, ...r.mix([-9, -7, -6, -4, -3, -2, 2, 3, 4, 5, 7, 8]).slice(0, 3)]; return { names, gap, figure: table([['', '和王都相比'], ...names.slice(1).map((n, i) => [n, gap[i + 1]! > 0 ? `快 ${gap[i + 1]} 小時` : `慢 ${-gap[i + 1]!} 小時`])]) }; };
const sameTime: Make = (r) => {
  const z = zones(r), i = r.n(1, 3), t = r.n(1, 23), back = r.n(0, 1) === 1, g = back ? -z.gap[i]! : z.gap[i]!, a = t + g, [here, there] = back ? [z.names[i]!, '王都'] : ['王都', z.names[i]!];
  return { q: `各城的時鐘和王都相差幾小時，如表。${here}現在是當天 ${t} 時，${there}這時候是什麼時候？`, a: at24(a), w: [at24(t - g), at24(t), at24(a + (g > 0 ? 1 : -1)), at24(a - (g > 0 ? 1 : -1))], figure: z.figure, s: `${there}比${here}${g > 0 ? '快' : '慢'} ${Math.abs(g)} 小時，要${g > 0 ? '加' : '減'} ${Math.abs(g)}，就是${at24(a)}。${a < 0 || a >= 24 ? '超過半夜 12 時，日期也要跟著換。' : '加減弄反，時間會差更多。'}` };
};
const landing: Make = (r) => {
  const z = zones(r), [i, j] = r.mix([0, 1, 2, 3]) as [number, number], t = r.n(6, 20), fly = r.n(3, 12), g = z.gap[j]! - z.gap[i]!, a = t + fly + g;
  if (a < 0 || a >= 48 || g === 0) return null;
  return { q: `各城的時鐘和王都相差幾小時，如表。飛船在${z.names[i]}時間當天 ${t} 時起飛，飛了 ${fly} 小時到${z.names[j]}。抵達的時候，${z.names[j]}的時鐘是幾時？`, a: at24(a), w: [at24(t + fly), at24(t + fly - g), at24(t + g), at24(a + 1)], figure: z.figure, s: `到的時候，${z.names[i]}是${at24(t + fly)}。${z.names[j]}比${z.names[i]}${g > 0 ? '快' : '慢'} ${Math.abs(g)} 小時，所以是${at24(a)}。飛行時間和時差都要算。` };
};
const meetHour: Make = (r) => {
  const z = zones(r), ok = Array.from({ length: 24 }, (_, t) => t).filter((t) => z.gap.every((g) => { const h = t + g; return h >= 8 && h <= 20; })), bad = Array.from({ length: 24 }, (_, t) => t).filter((t) => !ok.includes(t) && t >= 8 && t <= 20), a = r.of(ok.length ? ok : [0]), w = r.mix(bad).slice(0, 3), list: Claim[] = [a, ...w].map((t) => { const out = z.gap.findIndex((g) => t + g < 8 || t + g > 20); return { t: `王都 ${t} 時`, ok: t === a, why: out < 0 ? `王都 ${t} 時，${z.names.slice(1).map((n, i) => `${n}是 ${t + z.gap[i + 1]!} 時`).join('、')}，都在範圍裡` : `那時${z.names[out]}是${at24(t + z.gap[out]!)}` }; });
  if (!ok.length || ok.length > 4 || w.length < 3) return null;
  return oneTrue(r, '四個城要一起開會，每個城的人都只能在自己時鐘的 8 時到 20 時之間參加。各城和王都的時差如表，會議訂在什麼時候，大家都能參加？', list, { figure: z.figure });
};

export const GRADE6B: readonly Skill[] = [
  { id: 'council', unitId: 'social-6-world', codes: ['Af-III-1', 'Af-III-2'], name: '聯盟的表決', make: levels([plain], [veto], [verdict]) },
  { id: 'zones', unitId: 'social-6-world', codes: ['Af-III-3'], name: '各地的時差', make: levels([sameTime], [landing], [meetHour]) },
];

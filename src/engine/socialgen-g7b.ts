/** 國一社會的出題句型（二）：投票的結果、家務的分工、權利與權力。人物與規定都是編的，要用的規定寫在題目裡 */
import { table } from './gen-figures.ts';
import { FOUR, levels, oneTrue, only, others, single, sum, type Claim } from './gen-kit.ts';
import type { Make, Rng, Skill } from './mathgen-core.ts';

// ── 投票的結果 ─────────────────────────────

/** 三、四位候選人的票數，四捨五入到整十 */
const poll = (r: Rng, n: number) => { const who = r.people(n), v = who.map(() => r.n(8, 60) * 10), all = sum(v); return { who, v, all, figure: table([['', ...who], ['得票', ...v.map((x) => `${x} 票`)]]) }; };
const share: Make = (r) => {
  const p = poll(r, 3), i = r.n(0, 2), blank = r.n(1, 12) * 10, a = (p.v[i]! / p.all) * 100, whole = p.all + blank;
  if (a !== Math.floor(a) || whole % 10) return null;
  return { q: `選鎮長時，三個人的得票如表，另外有 ${blank} 張廢票。得票率是得票數占有效票的百分率，${p.who[i]}的得票率是多少？`, a: `${a}%`, w: [Math.round((p.v[i]! / whole) * 100), Math.round((p.v[i]! / (p.all - p.v[i]!)) * 100), a + 5, a - 5, a + 10].filter((x) => x > 0 && x < 100 && x !== a).map((x) => `${x}%`), figure: p.figure, s: `有效票是 ${p.v.join(' + ')} = ${p.all}（票），不算廢票。${p.v[i]} ÷ ${p.all} = ${a / 100}，就是 ${a}%。把廢票也算進去，得票率會變低。` };
};
const runoff: Make = (r) => {
  const p = poll(r, 3), order = [0, 1, 2].sort((a, b) => p.v[b]! - p.v[a]!) as [number, number, number], [x, y, z] = order, half = p.v[x]! > p.all / 2, to = r.n(1, p.v[z]! / 10 - 1) * 10, give = [p.v[z]! - to, to], last = [p.v[x]! + give[0]!, p.v[y]! + give[1]!];
  if (new Set(p.v).size < 3 || half || last[0] === last[1] || last[1]! < last[0]! && r.n(0, 2)) return null;
  const win = last[0]! > last[1]! ? x : y, lose = win === x ? y : x, say = (who: number, how: string) => `${p.who[who]}，${how}`;
  return { q: `第一輪得票如表。規定沒有人超過一半時，前兩名再投一次。第二輪原來的人都不改投，投${p.who[z]}的有 ${give[0]} 人改投${p.who[x]}，${give[1]} 人改投${p.who[y]}。最後誰當選，怎麼選出來的？`, a: say(win, '第二輪才當選'), w: [say(lose, '第二輪才當選'), say(x, '第一輪就當選'), say(z, '第二輪才當選')], figure: p.figure, s: `一共 ${p.all} 票，第一輪最多的${p.who[x]}只有 ${p.v[x]} 票，沒有超過一半。第二輪${p.who[x]}有 ${p.v[x]} + ${give[0]} = ${last[0]}（票），${p.who[y]}有 ${p.v[y]} + ${give[1]} = ${last[1]}（票），${p.who[win]}當選。` };
};
const pollClaims: Make = (r) => {
  const p = poll(r, 4), all = p.all + r.n(10, 90) * 10, top = only(p.v, true), half = Math.max(...p.v) > p.all / 2, turn = (p.all / all) * 100, k = r.of([50, 60, 70]), list: Claim[] = [];
  if (top === null || Math.abs(turn - k) < 4) return null;
  const others2 = p.all - p.v[top]!;
  for (const b of [true, false]) list.push({ t: `${p.who[top]}得到${b ? '超過' : '不到'}一半的有效票`, ok: half === b, why: `有效票有 ${p.all} 票，${p.who[top]}得 ${p.v[top]} 票，其他人一共 ${others2} 票` }, { t: `投票的人${b ? '超過' : '不到'}全部的 ${k}%`, ok: turn > k === b, why: `能投票的有 ${all} 人，投了 ${p.all} 票，約 ${Math.round(turn)}%` });
  const [i, j] = r.mix([0, 1, 2, 3].filter((x) => x !== top)) as [number, number], two = p.v[i]! + p.v[j]!;
  if (two !== p.v[top]) for (const b of [true, false]) list.push({ t: `${p.who[i]}和${p.who[j]}的票加起來比${p.who[top]}${b ? '多' : '少'}`, ok: two > p.v[top]! === b, why: `${p.who[i]}和${p.who[j]}合起來 ${two} 票，${p.who[top]}有 ${p.v[top]} 票` });
  return oneTrue(r, `鎮上能投票的有 ${all} 人，每人一票，沒有廢票，四個人的得票如表。哪一個說法正確？`, list, { figure: p.figure });
};

// ── 家務的分工 ─────────────────────────────

const JOBS = ['煮飯', '洗碗', '掃地', '洗衣', '買菜', '倒垃圾', '照顧弟妹', '餵雞'], KIN = ['爸爸', '媽媽', '哥哥', '姊姊', '阿公', '阿嬤'];
const mostWork: Make = (r) => {
  const who = r.mix(KIN).slice(0, 4), jobs = r.mix(JOBS).slice(0, 3), v = who.map(() => jobs.map(() => r.n(0, 9) * 5)), all = v.map((x) => sum(x)), most = r.n(0, 1) === 1, at = only(all, most), big = v.map((x) => (most ? Math.max(...x) : Math.min(...x))), trap = only(big, most);
  if (at === null || trap === null || trap === at || all.some((x) => x < 10)) return null;
  return { q: `一家人記下每天做家事的時間（分鐘），如表。誰每天做家事的時間最${most ? '長' : '短'}？`, a: who[at]!, w: others(r, who, who[at]!, [who[trap]!]), figure: table([['', ...jobs], ...who.map((n, i) => [n, ...v[i]!])]), s: `要把每個人的時間加起來：${who.map((n, i) => `${n} ${all[i]} 分`).join('、')}，${who[at]}最${most ? '長' : '短'}。${who[trap]}有一項特別${most ? '多' : '少'}，但合起來不是最${most ? '長' : '短'}。` };
};
const evenOut: Make = (r) => {
  const [x, y] = r.mix(KIN) as [string, string], jobs = r.mix(JOBS).slice(0, 6), mine = jobs.slice(0, 4), t = mine.map(() => r.n(2, 12) * 5), have = r.n(2, 12) * 5, all = sum(t), at = single(t, (m) => all - m === have + m), gap = all - have;
  if (at === null || new Set(t).size < 4) return null;
  return { q: `${x}每天做 ${have} 分鐘的家事，${y}做的家事如表。全家開會，想把${y}的一項改由${x}做，讓兩人的時間一樣長，應該改哪一項？`, a: mine[at]!, w: others(r, mine, mine[at]!, [mine[t.indexOf(Math.max(...t))]!]), figure: table([['', ...mine], ['分鐘', ...t]], `${y}做的家事`), s: `${y}一共 ${all} 分鐘，比${x}多 ${gap} 分鐘。移走一項，一邊變少、一邊變多，所以要找 ${gap} ÷ 2 = ${gap / 2}（分鐘）的，就是${mine[at]}。移走 ${gap} 分鐘的，會反過來變成${x}比較多。` };
};
const dayClaims: Make = (r) => {
  const who = r.mix(KIN).slice(0, 3), job = who.map(() => r.n(0, 10)), home = who.map(() => r.n(1, 9)), all = who.map((_, i) => job[i]! + home[i]!), rest = r.mix([0, 1, 2]) as [number, number, number], [i, j] = rest, list: Claim[] = [], big = only(all, true), pay = only(job, true);
  if (big === null || pay === null || big === pay || all[i] === all[j] || home[i] === home[j]) return null;
  for (const [a, b] of [[i, j], [j, i]] as const) list.push({ t: `${who[a]}工作加家事，比${who[b]}長`, ok: all[a]! > all[b]!, why: `${who[a]}一共 ${all[a]} 小時，${who[b]}一共 ${all[b]} 小時` }, { t: `${who[a]}做家事的時間比${who[b]}長`, ok: home[a]! > home[b]!, why: `${who[a]}做家事 ${home[a]} 小時，${who[b]} ${home[b]} 小時` });
  list.push({ t: `領薪水最久的${who[pay]}，整天最忙`, ok: false, why: `加上家事，${who[big]}一共 ${all[big]} 小時，比${who[pay]}的 ${all[pay]} 小時長` });
  return oneTrue(r, '家事沒有薪水，也一樣要花時間。三個家人一天花在工作和家事的時間（小時）如表，哪一個說法正確？', list, { figure: table([['', '領薪水的工作', '家事'], ...who.map((n, k) => [n, job[k]!, home[k]!])]) });
};

// ── 權利與權力 ─────────────────────────────

const RIGHTS = ['村民寫信批評鎮長的做法', '女孩選擇自己想讀的學舍', '商人要求退回買壞的布', '青年選擇自己的信仰', '工人要求領到說好的工錢', '居民開會討論自己的社區', '畫家不准別人盜用他的畫', '老人在選鎮長時投下一票', '旅人請醫生替他保密病情', '農夫決定把自己的田租出去'];
const POWERS = ['警長攔下闖紅燈的馬車', '稅務官依法向商人收稅', '法官判小偷賠償失主', '衛生官命令髒亂的店停業', '議會通過今年的預算', '關口官員檢查進城的貨物', '鎮長下令封閉危險的橋', '消防隊長命令大家撤離', '考試官取消作弊者的資格', '林務官禁止在乾季生火'];
const DEFINE = '「權利」是人民可以主張、受法律保障的利益；「權力」是能讓別人服從的力量，政府要依法使用';
const sortIt: Make = (r) => {
  const power = r.n(0, 1) === 1, a = r.of(power ? POWERS : RIGHTS), w = r.mix(power ? RIGHTS : POWERS).slice(0, 4);
  return { q: `${DEFINE}。下面哪一個是在${power ? '使用「權力」' : '行使「權利」'}？`, a, w, s: `${a}，是${power ? '政府的人員依法要別人照著做，屬於權力' : '人民為自己主張的事，屬於權利'}。${w[0]}則是${power ? '權利' : '權力'}。分辨時看它是要求別人服從，還是保護自己的利益。` };
};
/** 職務、法律給的權力、同樣職務但超出範圍的事 */
const DUTY = [['警長', '攔車檢查', '判人坐牢'], ['稅務官', '依法收稅', '自己加稅'], ['法官', '審判案件', '制定法律'], ['衛生官', '檢查餐館', '沒收房屋'], ['議員', '審查預算', '指揮審判'], ['鎮長', '執行預算', '關掉報社'], ['關口官', '檢查貨物', '私吞貨物'], ['考試官', '主持考試', '更改稅率']] as const;
const overstep: Make = (r) => {
  const list = r.mix(DUTY).slice(0, 4), at = r.n(0, 3), good = r.n(0, 1) === 1, did = list.map((d, i) => ((i === at) === good ? d[1] : d[2]));
  return { q: `政府的人員只能做法律交給他的事。四個人的職權和他做的事如表，誰${good ? '沒有超出' : '超出了'}自己的權力？`, a: list[at]![0], w: others(r, list.map((d) => d[0]), list[at]![0]), figure: table([['', '法律給的職權', '做了什麼'], ...list.map((d, i) => [d[0], d[1], did[i]!])]), s: good ? `只有${list[at]![0]}做的「${did[at]}」在法律給的職權裡。其他三個人做的都不在自己的職權裡，官位再高也不行。` : `法律只讓${list[at]![0]}「${list[at]![1]}」，他卻${did[at]}，超出了權力。其他三個人做的都在自己的職權裡。` };
};
const TEST = ['沒有法律根據', '不是為了大家', '限制得太過頭'];
const limits: Make = (r) => {
  const place = r.mix(['夜裡封路', '禁止擺攤', '限制用水', '拆除招牌', '禁止集會', '停業檢查']).slice(0, 4), ok = place.map(() => [r.n(0, 2) > 0, r.n(0, 2) > 0, r.n(0, 2) > 0]), show = (x: boolean[]) => [x[0] ? '有' : '沒有', x[1] ? '公眾安全' : '官員方便', x[2] ? '剛好夠用' : '超過需要'], pass = ok.map((x) => x.every(Boolean)), ask = r.n(0, 1) === 1, at = single(pass, (x) => x);
  const LAW = '政府要限制人民的權利，必須有法律根據、為了公共利益，而且限制不能超過需要';
  if (ask) { if (at === null) return null; const bad = pass.indexOf(false); return { q: `${LAW}。四項命令如表，哪一項是合理的限制？`, a: place[at]!, w: others(r, place, place[at]!), figure: table([['', '法律根據', '目的', '程度'], ...place.map((p, i) => [p, ...show(ok[i]!)])]), s: `三個條件都要符合，只有「${place[at]}」做到。「${place[bad]}」${TEST[ok[bad]!.indexOf(false)]}，所以不行。` }; }
  const i = r.n(0, 3), bad = [0, 1, 2].filter((k) => !ok[i]![k]), names = [...TEST, '三個條件都符合'];
  if (bad.length > 1) return null;
  const a = names[bad[0] ?? 3]!;
  return { q: `${LAW}。四項命令如表，「${place[i]}」這一項合不合理，原因是什麼？`, a, w: others(r, names, a), figure: table([['', '法律根據', '目的', '程度'], ...place.map((p, k) => [p, ...show(ok[k]!)])]), s: `「${place[i]}」${show(ok[i]!)[0]}法律根據，目的是${show(ok[i]!)[1]}，程度${show(ok[i]!)[2]}，${bad.length ? `問題出在「${a}」` : '三個條件都符合，是合理的限制'}。三個條件要一個一個查。` };
};

export const GRADE7B: readonly Skill[] = [
  { id: 'ballot', unitId: 'social-IV-civics', codes: ['公Cc-IV-2'], name: '投票的結果', make: levels([share], [runoff], [pollClaims]) },
  { id: 'chores', unitId: 'social-IV-civics', codes: ['公Ba-IV-1'], name: '家務的分工', make: levels([mostWork], [evenOut], [dayClaims]) },
  { id: 'rights', unitId: 'social-IV-civics', codes: ['公Ab-IV-1'], name: '權利與權力', make: levels([sortIt], [overstep], [limits]) },
];

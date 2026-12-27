/** 世界曆只讀主線。用四段故事代表四季，日長為美術參數，並非玩家所在地的天文預報。 */
export const seasons = {
  first:  { name: '秋天', sunrise: 6.25, sunset: 17.75 },
  winter: { name: '冬天', sunrise: 7,    sunset: 17 },
  second: { name: '春天', sunrise: 5.75, sunset: 18.25 },
  summer: { name: '夏天', sunrise: 5,    sunset: 19 },
} as const;
export type Term = keyof typeof seasons;
type Stop = { grade: number; term: Term; home?: boolean | undefined; story: string };
const order: readonly Term[] = ['first', 'winter', 'second', 'summer'];

/** 舊卷補看、追蹤支線、回長明城，都不讓已經走過的季節倒退。 */
export function storyTerm(zones: readonly Stop[], progress: {
  flags: readonly string[]; story: Readonly<Record<string, unknown>>;
}, next?: Stop): Term {
  let grade = 3, index = 0;
  function reach(g: number, term: Term) {
    if (g < grade) return;
    index = Math.max(g === grade ? index : 0, order.indexOf(term));
    grade = g;
  }
  for (const flag of progress.flags) {
    const match = /^(volume|part-one-read|part-two-read|part-three-read)-([3-7])$/.exec(flag);
    if (match) reach(Number(match[2]), match[1] === 'volume' ? 'first' : match[1] === 'part-one-read' ? 'second' : 'summer');
  }
  for (const z of zones) if (!z.home && progress.story[z.story]) reach(z.grade, z.term);
  if (next && !next.home) reach(next.grade, next.term);
  return order[index]!;
}

/** 日出、正午、日落對準舊光影曲線的 6、12、18 點。半夜銜接，不額外推進計時器。 */
export function lightHour(hour: number, term: Term) {
  const { sunrise, sunset } = seasons[term];
  if (hour < sunrise) return hour * 6 / sunrise;
  if (hour > sunset) return 18 + (hour - sunset) * 6 / (24 - sunset);
  return 6 + (hour - sunrise) * 12 / (sunset - sunrise);
}

/** 給場景挑素材的季節提示。沒有對應的地區沿用原景，不據此改路、封港或觸發任務。 */
const scenery: Record<string, Partial<Record<Term, string>>> = {
  millstone: { first: '穀穗', second: '新秧', summer: '稻浪' },
  'three-lamps-harbor': { winter: '季風', summer: '晴浪' },
  'north-store': { first: '初霜', winter: '積雪', second: '融雪' },
  'thunder-cliff': { winter: '雪霧', second: '山霧', summer: '積雲' },
  'late-pear': { first: '梨果', second: '梨花' },
};
export const sceneryOf = (zone: string, term: Term) => scenery[zone]?.[term];

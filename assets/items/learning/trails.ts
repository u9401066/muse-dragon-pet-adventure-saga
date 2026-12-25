/** 行囊裡的兩種手藝。方格從左上角開始往右編號，每層五格。 */
export const trails = [
  { start: 15, inn: 4, peaks: [5, 7, 12, 13], meters: 50 },
  { start: 3, inn: 16, peaks: [2, 6, 8, 13, 11], meters: 25 },
  { start: 19, inn: 0, peaks: [1, 8, 11, 12, 16], meters: 100 },
];
export const headings = ['西', '北', '南', '東'] as const;
export type Heading = typeof headings[number];

export function step(trail: typeof trails[number], at: number, heading: Heading) {
  const x = at % 5, y = Math.floor(at / 5);
  const nextX = x + (heading === '東' ? 1 : heading === '西' ? -1 : 0);
  const nextY = y + (heading === '南' ? 1 : heading === '北' ? -1 : 0);
  if (nextX < 0 || nextX >= 5 || nextY < 0 || nextY >= 4) return 'edge';
  const next = nextY * 5 + nextX;
  return trail.peaks.includes(next) ? 'peak' : next;
}

/** 已經分好的那份、整條麥餅的等份數、進階的細分倍數。 */
export const loaves = [
  { take: 1, parts: 2, split: 3 },
  { take: 2, parts: 3, split: 2 },
  { take: 3, parts: 4, split: 3 },
  { take: 2, parts: 5, split: 2 },
];

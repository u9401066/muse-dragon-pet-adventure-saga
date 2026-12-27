/** 互動座標在路上，美術落腳點另外安排在路肩。優先讓能重用的物件直接出現按鈕。 */
import { strict as assert } from 'node:assert';
import { routes, all, need } from './audit.ts';
import type { Pt } from '../../../src/engine/realm.ts';

import { waysides } from '../../../src/ui/realm.ts';
import { readFileSync } from 'node:fs';
const scripts = new Map<string, string[]>();
let key = '';
for (const line of readFileSync(import.meta.dir + '/ideas.txt', 'utf8')
  .trim()
  .split(/\r?\n/)) {
  if (!line.includes('｜')) {
    key = line;
    scripts.set(key, []);
  } else scripts.get(key)!.push(line);
}
export function plan(limit: number) {
  return all.帶路可點.flatMap((e) => {
    const { ticks, events } = routes[e.road]!;
    // 只處理超過 30 秒的間隔。若剛過 30 秒，均分後仍然至少 15 秒。
    const count = e.n ? need(e.sec, limit) : 0;
    const stride = e.sec / (count + 1);
    if (count) assert(stride >= 15);
    return Array.from({ length: count }, (_, j) => {
      // 梨坡關還藏在霧裡時，沙洲瓜田和東橋遺址之間也要有一個點。
      const before = events.find((p) => p.name === '沙洲瓜田');
      const t = e.from === '梨坡關' && before ? (before.t + e.end) / 2 : e.start + stride * (j + 1);
      const k = ticks.findIndex((p) => p.t >= t),
        b = ticks[k]!,
        a = ticks[k - 1]!,
        f = (t - a.t) / (b.t - a.t);
      const at: Pt = [a.at[0] + f * (b.at[0] - a.at[0]), a.at[1] + f * (b.at[1] - a.at[1])];
      const near = events
        .filter((m) => ['觀察牌', '岔路'].includes(m.kind) && Math.abs(m.t - t) < 3)
        .sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
      const entry = scripts.get(e.from + ' ' + e.to)?.[j];
      assert(entry, '題材需配合路線更新 ' + e.from + ' ' + e.to);
      const [theme, text] = entry.split('｜');
      assert(theme && text);
      const note = text === '沿用觀察牌' ? waysides.find((w) => theme === '看' + w.name)?.look : text;
      assert(note);
      return {
        name: e.name,
        road: e.road,
        from: e.from,
        to: e.to,
        after: t - e.start,
        t,
        at,
        water: b.water,
        theme,
        note,
        near: near?.name ?? '',
        reach: stride < 17 || e.from === '梨坡關' ? 3.6 : 1.5,
      };
    });
  });
}
export const proposed = plan(28.5);
if (import.meta.main) {
  console.log(
    '候選點',
    proposed.length,
    '航線',
    proposed.filter((p) => p.water).length,
    '人物',
    proposed.filter((p) => p.theme.startsWith('問')).length,
    '物件',
    proposed.filter((p) => !p.theme.startsWith('問')).length,
  );
  const csv = (rows: (number | string)[][]) => '\uFEFF' + rows.map((row) => row.join(',')).join('\n') + '\n';
  const file = (name: string) => import.meta.dir + '/' + name + '.csv';
  await Bun.write(
    file('gaps'),
    csv([
      ['路線', '起點', '終點', '帶路間隔秒', '離開互動範圍後空白秒', '至少補點', '建議補點'],
      ...all.帶路可點.map((e) => [
        e.name,
        e.from,
        e.to,
        e.sec.toFixed(2),
        e.blank.toFixed(2),
        e.n,
        proposed.filter((p) => p.road === e.road && p.from === e.from).length,
      ]),
    ]),
  );
  await Bun.write(
    file('sites'),
    csv([
      [
        '序號',
        '路線',
        '起點',
        '終點',
        '距起點秒',
        '王國X',
        '王國Y',
        '地形',
        '互動半徑',
        '動作',
        '鄰近素材',
        '試讀草案',
      ],
      ...proposed.map((p, i) => [
        i + 1,
        p.name,
        p.from,
        p.to,
        p.after.toFixed(2),
        ...p.at.map((x) => x.toFixed(3)),
        p.water ? '航線' : '陸路',
        p.reach,
        p.theme,
        p.near,
        p.note,
      ]),
    ]),
  );
}

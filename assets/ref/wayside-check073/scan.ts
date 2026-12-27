/** 從根目錄執行。只列大地圖正在使用的路旁見聞，與原畫審核分開。 */
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { z } from 'zod';
import { roadPages, waysides } from '../../../src/ui/realm.ts';
import { visits } from '../../maps/ways070/visits.ts';
import { waysideGround } from '../../maps/wayside/ground.ts';

const digest = (data: string | Buffer) => new Bun.CryptoHasher('sha256').update(data).digest('hex');
const engine = digest([
  'src/ui/world/country.ts', 'src/ui/world/walker.ts', 'assets/map/route-depth/relief.ts',
  'assets/map/scale.ts', 'assets/maps/wayside/ground.ts', 'assets/maps/wayside/board.ts',
].map(f => digest(readFileSync(f))).join());
const regions = new Map([...waysides, ...visits].map(w => [w.id, w.region]));

// 沿用 scene-check071 的 Decision 與截圖格式，不把大地圖紀錄塞入城鎮清冊。
const checks = z.enum(['比例與接地', '出入口與尋路', '前後遮擋', '光影與材質', '手機辨識']);
const decision = z.object({
  id: z.string(), signature: z.string().regex(/^[a-f0-9]{64}$/),
  reviewer: z.string().trim().min(1), note: z.string().trim().min(1),
  status: z.enum(['pass', 'review']), checks: z.array(checks),
  shots: z.array(z.string().regex(/^[a-f0-9]{64}\.(jpg|png|webp)$/)).min(1),
});
const reviews = new Map<string, z.infer<typeof decision>>();
const folder = import.meta.dir + '/reviews/';
for (const name of new Bun.Glob('*.jsonl').scanSync(folder)) {
  const r = decision.parse(JSON.parse(readFileSync(folder + name, 'utf8')));
  if (reviews.has(r.id)) throw Error('重複登錄 ' + r.id);
  for (const shot of r.shots) {
    if (digest(readFileSync(folder + shot)) !== shot.slice(0, 64)) throw Error('截圖已變 ' + shot);
  }
  reviews.set(r.id, r);
}

for (const w of roadPages) {
  const id = 'kingdom/' + regions.get(w.id) + '/' + w.id;
  const row = { id, name: w.name, file: relative(process.cwd(), w.url), sha: digest(readFileSync(w.url)),
    at: w.at, art: w.art, tall: w.tall, reach: w.reach, ground: waysideGround(w.id, w.tall) };
  const signature = digest(engine + JSON.stringify(row));
  const r = reviews.get(id);
  const status = !r ? '待實景複核' : r.signature !== signature ? '擺位或素材已變'
    : r.status === 'review' ? '待修' : checks.options.every(c => r.checks.includes(c)) ? '實景通過' : '缺審查項目';
  console.log(JSON.stringify({ ...row, signature, status, review: r }));
  reviews.delete(id);
}
if (reviews.size) throw Error('未知路旁見聞 ' + [...reviews.keys()].join('、'));

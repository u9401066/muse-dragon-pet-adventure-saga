/** 只在開發環境製作離線對照圖，不打包到遊戲或發布到網路。 */
import { audit } from '../station-audit/audit.ts';
import stations from '../station-audit/stations.ts';
import proposals from '../station-audit/proposals.ts';
import { survey } from '../station-audit/survey.ts';
import { join } from 'node:path';

const sheet = audit();
const readImage = async (name: string) => {
  const image = Bun.file(join(import.meta.dir, '../../maps', name + '.webp'));
  if (!await image.exists()) throw Error('缺少 ' + name + ' 的圖，請先合入小站主景');
  return 'data:image/webp;base64,' + Buffer.from(await image.arrayBuffer()).toString('base64');
};

if (JSON.stringify(survey()) !== JSON.stringify(stations)) throw Error('小站表已改，請先同步 station-audit');
const places = await Promise.all(stations.map(async p => ({
  ...p,
  // 不能把「曾煮沸」當成無法凝凍的充分條件。見核對表的 F01。
  topic: p.id === 'jelly-well' ? '不用火也能凝成果凍，水裡的礦物質有什麼作用' : p.topic,
  near: sheet.planned.find(s => s.id === p.id),
  url: await readImage('stations/' + p.id),
})));

const data = {
  map: await readImage('kingdom'),
  old: sheet.existing,
  list: [...places.filter(p => p.region === 'castle'), ...places.filter(p => p.region !== 'castle'), ...proposals],
};
const page = await Bun.file(join(import.meta.dir, 'template.html')).text();
const output = process.argv[2] ?? 'dist/kingdom-atlas.html';
if (!output.endsWith('.html')) throw Error('請指定 HTML 輸出位置');
await Bun.write(output, page.replace('__MAP__', () => JSON.stringify(data).replaceAll('<', '\\u003c')));
console.log(places.length, '張主景與', proposals.length, '處備選已輸出至', output);

/** 讀取 Claude 共用製作表。只產出參考資料，不更動正式地圖。 */
import { realm } from '../../../src/ui/realm.ts';
import { readFileSync } from 'node:fs';
import kingdom from '../../../src/content/maps/kingdom.json';

export const districts = [...kingdom.regions, {id: 'crown', name: '王畿'}];
const doc = import.meta.dir + '/../../../docs/stations.md';
export function survey() {
  const lines = readFileSync(doc, 'utf8').split('\n');
  // 兩個章節的表格都是三欄，依站名合讀會把八站的題目蓋掉。
  const table = (heading: string) => {
    const start = lines.indexOf('## ' + heading);
    if (start < 0) throw Error('找不到 ' + heading);
    const end = lines.findIndex((s, i) => i > start && s.startsWith('## '));
    const rows = lines.slice(start + 1, end < 0 ? undefined : end).filter(s => s.startsWith('| '))
      .map(s => s.split('|').slice(1,-1).map(c => c.trim()));
    return new Map(rows.map(row => [row[0], row]));
  };
  const cards = table('故事與知識點');
  const revisions = table('查證後的提醒');
  return lines.filter(s => s.startsWith('| `')).map(line => {
    const [key, name, xy, school, inspiration, scene, width, items, resident] = line.split('|').slice(1,-1).map(c => c.trim());
    const heading = lines.slice(0, lines.indexOf(line)).reverse().find(s => s.startsWith('### '));
    const regionIndex = districts.findIndex(d => heading?.startsWith('### ' + d.name));
    const card = cards.get(name);
    if (!card?.[1] || !card[2] || !name || !inspiration || !scene || !resident || regionIndex < 0 ||
        !key || !xy || !items || !width || (school !== '三' && school !== '五')) throw Error(line);
    const runtime = realm().stations.find(s => s.id === key.slice(1,-1));
    if (!runtime) throw Error(key);
    return {
      snappedAt: [...runtime.at], isle: runtime.isle ? [...runtime.isle] : null,
      id: key.slice(1,-1), name, region: districts[regionIndex]!.id, regionIndex, at: xy.split(',').map(Number),
      grade: school === '三' ? 3 : 5, inspiration, scene, width: parseInt(width, 10),
      props: items.split('；'), resident, topic: card[1], note: card[2],
      artNote: revisions.get(name)?.[1] ?? null,
    };
  });
}

if (import.meta.main) {
  const data = survey();
  if (data.length !== 30) throw Error('站數異動，請重新核對規格');
  const rows = data.map(row => '  ' + JSON.stringify(row)).join(',\n');
  await Bun.write(import.meta.dir + '/stations.ts', '/** 由 survey.ts 讀取 docs/stations.md 產生。 */\nexport default [\n' + rows + ',\n];\n');
  if (process.argv[2]) await Bun.write(process.argv[2], JSON.stringify(data, null, 2) + '\n');
}

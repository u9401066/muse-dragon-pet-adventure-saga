#!/usr/bin/env bun
/** 場景物件總表：bun run objects（加 --check 只檢查 docs/scene-objects.md 是不是最新的） */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../src/ui/packs-all.ts';
import findJson from '../src/content/finds.json';
import { findFileSchema, type Quest, type Zone, type ZoneObject } from '../src/content/schema.ts';
import { objectsOf } from '../src/engine/map.ts';
import { avatarOf, PEOPLE, portraitOf } from '../src/ui/art.ts';
import { foeById, itemById, quests, zones } from '../src/ui/content.ts';
import { bodyOf, SHEETS } from '../src/ui/world/props.ts';

const root = resolve(import.meta.dir, '..'), OUT = `${root}/docs/scene-objects.md`;
const finds = findFileSchema.parse(findJson);
/** 每張共用的圖本來畫的是什麼；名字對不上就算借用 */
const MEANT: Record<string, RegExp> = {
  sign: /路牌|路標|木牌|告示|指路|招牌|牌子/, noticeboard: /布告|告示/, ledger: /簿|帳|冊|紀錄|書|信|紙|抄本/, tally: /刻|木板|計數|牆/, 'measure-box': /斗|量/, crate: /箱/, barrel: /桶/, sacks: /袋|麻袋|麥/, bin: /穀格|穀倉|格/,
  chest: /箱|匣/, desk: /桌|書臺/, table: /桌/, 'table-bread': /桌/, bed: /床|鋪/, bookshelf: /書架|架/, shelf: /架|櫃/, candles: /燭|蠟/, lamp: /燈/, hearth: /爐|灶|火/, brazier: /爐|火盆|營火/, spindle: /紡|線/, brushes: /刷|筆/, ladder: /梯/,
  net: /網/, fishrack: /魚/, anchor: /錨/, 'boat-hull': /船/, cart: /車/, gravestone: /碑|墓/, haystack: /草/, stall: /攤/, well: /井/, stone: /石/, 'stone-wall': /牆/, fence: /欄|柵/, 'dead-tree': /樹/, cairn: /石堆|石頭|堆/, sheep: /羊/, straw: /草|稻/, tower: /塔/, bell: /鐘/, house: /屋|家|房|坊|棚|鋪|庭|學舍/, inn: /旅店|書庫|樓/, mill: /磨坊/, granary: /糧倉|穀|倉|窖/, smithy: /鐵/,
};
const KIND = { building: '建築', npc: '人物', clue: '物件', foe: '失名者', chest: '可以打開' } as const;
export interface Row { id: string; name: string; kind: string; where: string; quest: string; triggers: string[]; text: string; art: string; needText: boolean; needArt: boolean }

function artOf(o: ZoneObject): { art: string; need: boolean } {
  if (o.buried) return { art: '不用（埋著）', need: false };
  if (o.kind === 'foe' || /-(blank|restored)$/.test(o.sprite)) { const f = o.foe ?? o.sprite.replace(/-(blank|restored)$/, ''), ok = existsSync(`${root}/assets/foes/${f}-blank.webp`); return { art: ok ? '有' : '缺怪物圖', need: !ok }; }
  if (o.kind === 'npc') {
    const key = bodyOf(o), code = PEOPLE[o.name] ?? '', gaps: string[] = [];
    if (!SHEETS[key]) gaps.push('正面'); if (!SHEETS[`${key}-side`]) gaps.push('側面'); if (!SHEETS[`${key}-back`]) gaps.push('背面');
    const face = portraitOf(code) || avatarOf(code);
    return { art: `${gaps.length ? `立牌缺${gaps.join('、')}` : '立牌齊'}${face ? '' : '，缺頭像立繪'}`, need: gaps.length > 0 || !face };
  }
  const key = bodyOf(o);
  if (key !== o.sprite && SHEETS[key]) return { art: '有', need: false };
  const sheet = SHEETS[o.sprite] ?? SHEETS[`${o.sprite}-1`], meant = MEANT[o.sprite];
  if (!sheet) return { art: `程式暫畫（${o.sprite}）`, need: true };
  return meant && !meant.test(o.name) ? { art: `借用 ${o.sprite}`, need: true } : { art: '有', need: false };
}

export function rowsOf(zone: Zone): Row[] {
  const mine = quests.filter((q) => q.zone === zone.id), spots = finds.spots[zone.id] ?? {};
  const room = new Map((zone.rooms ?? []).flatMap((r) => r.objects.map((o) => [o.id, r.name] as const))), names = new Map((zone.rooms ?? []).map((r) => [r.id, r.name]));
  const all: { o: ZoneObject; where: string; q?: Quest }[] = [...objectsOf(zone).map((o) => ({ o, where: room.get(o.id) ?? '戶外' })), ...mine.flatMap((q) => (q.adds ?? []).map((o) => ({ o, q, where: o.room ? names.get(o.room) ?? o.room : '戶外' })))];
  return all.map(({ o, where, q }) => {
    const beats = [...(q ? [] : zone.beats.filter((b) => b.object === o.id).map(() => '主線第一幕')), ...mine.flatMap((k) => k.beats.filter((b) => b.object === o.id && (!q || q === k)).map((b) => `〈${k.title}〉${k.beats.indexOf(b) === 0 ? '開始' : ''}`))];
    const found = q ? undefined : spots[o.id], foe = o.foe ? foeById(o.foe) : undefined;
    const triggers = [...new Set(beats), ...(foe ? [`戰鬥：${foe.name}`] : []), ...(o.shop ? ['商店'] : []), ...(o.door ? [`進入${names.get(o.door.to)}`] : []), ...(o.loot ? [`拿到${[...(o.loot.items ?? []).map((i) => itemById(i)?.name ?? i), ...(o.loot.coins ? [`${o.loot.coins} 金幣`] : [])].join('、')}`] : []), ...(found ? [`發現${itemById(found)?.name ?? found}`] : [])];
    const silent = !o.talk && !triggers.length, art = artOf(o);
    return { id: o.id, name: o.name, kind: KIND[o.kind], where, quest: q ? `〈${q.title}〉` : '', triggers, text: o.talk ? `有${o.later || mine.some((k) => k.changes.some((c) => c.object === o.id)) ? '，故事後會變' : ''}` : triggers.length ? '由劇情說明' : o.kind === 'building' ? '純景物' : '**沒有**', art: art.art, needArt: art.need, needText: silent && o.kind !== 'building' };
  });
}

export function report(): string {
  const data = zones.map((z) => ({ z, rows: rowsOf(z) })), n = (r: Row[], f: (x: Row) => boolean) => r.filter(f).length;
  const line = (c: readonly (string | number)[]) => `| ${c.join(' | ')} |\n`, head = (...c: string[]) => line(c) + line(c.map(() => '---'));
  let out = `# 場景物件總表\n\n自動產生，請勿手改：\`bun run objects\`。資料來自 \`src/content/maps/\`、\`src/content/quests/\` 與已登記的圖，所以永遠和遊戲一致。含劇情線索，不放進遊戲。\n\n**怎麼看：** 「文本」沒有 → Claude 補；「圖」缺、借用或程式暫畫 → Codex 補。人物外觀看 [\`npc-list.md\`](npc-list.md)，立牌規格看 [\`map-figures.md\`](map-figures.md)，物件規格看 [\`map-art-list.md\`](map-art-list.md)。\n\n## 一眼看懂\n\n`;
  out += head('地點', '人物', '物件與建築', '失名者', '可以打開', '會觸發事情的', '缺文本（Claude）', '缺圖（Codex）');
  const cells = (r: Row[]) => [n(r, (x) => x.kind === '人物'), n(r, (x) => x.kind === '物件' || x.kind === '建築'), n(r, (x) => x.kind === '失名者'), n(r, (x) => x.kind === '可以打開'), n(r, (x) => x.triggers.length > 0), n(r, (x) => x.needText), n(r, (x) => x.needArt)];
  for (const { z, rows } of data) out += line([`${z.name}（${z.grade} 年級）`, ...cells(rows)]);
  out += line(['**合計**', ...cells(data.flatMap((d) => d.rows))]);
  out += '\n同一位人物在不同支線出現會各算一次。其餘章節（三、五年級暑假，四、六年級與國一）只有大綱，場景還沒排，見 [`chapters.md`](chapters.md)。\n';
  const folk = new Map<string, { code: string; art: string; at: Set<string> }>();
  for (const { z, rows } of data) for (const r of rows) if (r.needArt && r.kind === '人物') { const e = folk.get(r.name) ?? { code: PEOPLE[r.name] ?? '—', art: r.art, at: new Set<string>() }; e.at.add(z.name); folk.set(r.name, e); }
  const talkers = quests.flatMap((q) => Object.values(q.nodes).flatMap((k) => (k.type === 'line' || k.type === 'testify') && q.cast?.[k.speaker] ? [q.cast[k.speaker]!] : []));
  // 會說話的失名者用自己的戰鬥圖，不必另外畫
  const recalled = new Set(quests.flatMap((s) => Object.entries(s.cast ?? {})).filter(([code]) => /-(blank|restored)$/.test(code)).map(([, name]) => name));
  for (const name of new Set(talkers)) { const code = PEOPLE[name] ?? '—'; if (!folk.has(name) && !recalled.has(name) && !portraitOf(code) && !avatarOf(code)) folk.set(name, { code, art: '缺頭像立繪（地圖上不出現）', at: new Set(['只在對話裡']) }); }
  const rank = (a: string) => (a.includes('正面') ? 0 : a.includes('頭像') ? 1 : 2);
  out += `\n## 要畫的人物（給 Codex，${folk.size} 位）\n\n檔名：立牌 \`assets/map/npc-<代號>.webp\`、\`-side\`、\`-back\`；立繪 \`assets/portraits/<代號>-neutral.webp\`。\n\n${head('人物', '代號', '缺什麼', '出現在')}`;
  for (const [name, e] of [...folk].sort((a, b) => rank(a[1].art) - rank(b[1].art))) out += line([name, `\`${e.code}\``, e.art, [...e.at].join('、')]);
  out += `\n## 要畫的物件（給 Codex\n\n人物另見 \`map-figures.md\`。同名只列一次。\n\n${head('物件', '現在', '出現在')}`;
  const props = new Map<string, { art: string; at: Set<string> }>();
  for (const { z, rows } of data) for (const r of rows) if (r.needArt && r.kind !== '人物') { const e = props.get(r.name) ?? { art: r.art, at: new Set<string>() }; e.at.add(`${z.name}${r.quest}`); props.set(r.name, e); }
  for (const [name, e] of [...props].sort((a, b) => a[1].art.localeCompare(b[1].art))) out += line([name, e.art, [...e.at].join('、')]);
  const quiet = data.flatMap(({ z, rows }) => rows.filter((r) => r.needText).map((r) => line([z.name, r.where, r.name, `\`${r.id}\``])));
  out += `\n## 要補的文本（給 Claude）\n\n${quiet.length ? head('地點', '位置', '名稱', '代號') + quiet.join('') : '目前沒有：看得到的人和物件，都有話說或會觸發事情。\n'}`;
  for (const { z, rows } of data) { out += `\n## ${z.name}\n\n${head('名稱', '代號', '類型', '位置', '屬於', '觸發', '文本', '圖')}`; for (const r of rows) out += line([r.name, `\`${r.id}\``, r.kind, r.where, r.quest || '地圖', r.triggers.join('、') || '—', r.text, r.art]); }
  return out;
}
if (import.meta.main) {
  const text = report();
  if (process.argv.includes('--check')) { if (!existsSync(OUT) || readFileSync(OUT, 'utf-8') !== text) { console.error('docs/scene-objects.md 過期了，請執行 bun run objects'); process.exit(1); } }
  else { writeFileSync(OUT, text); console.log(text.split('\n## 石磨鎮')[0]!.slice(0, 9000)); }
}

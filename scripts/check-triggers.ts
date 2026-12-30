#!/usr/bin/env bun
import { glimpses } from '../src/ui/road/glimpses.ts';
/** 用遊戲的判斷走一輪，不讀玩家存檔。主線與委託另有 tests/trigger.smoke.ts 逐幕走。 */
import { checkPlacements } from './check-placements.ts';
import { bridgeFlags, flagOf, towns } from '../src/content/crossings.ts';
import { fieldIds as fieldTalks } from '../src/content/field-talks.ts';
import { spans } from '../src/engine/bridges.ts';
import { Boarding, seaStops } from '../src/engine/ferry.ts';
import { knownTalk } from '../src/engine/overheard.ts';
import { WorldEvents } from '../src/engine/world-events.ts';
import { overheard } from '../src/ui/content.ts';
import { SCALE } from '../src/engine/realm.ts';
import { defaultSave } from '../src/save/types.ts';
import { fieldIds, fieldNote, oldFarmIds } from '../src/ui/nature/field-notes.ts';
import { inspectField, newMark, observations, resultsOf, roadTrigger } from '../src/ui/nature/observations.ts';
import { lookedAt, realm, roadPages, roadTraces } from '../src/ui/realm.ts';
import { cultivatedSites, farmAt, farmReading } from '../src/ui/world/hinterland.ts';
import { seasons } from '../assets/map/daylight/calendar.ts';

/** 沿用地圖真正的碼頭，固定先後順序，重送上一趟的回覆。 */
function checkBoarding(query: string | undefined, errors: string[], detail: string[]) {
  const r = realm(), piers = seaStops(r);
  if (!piers.length) errors.push('沒有可驗證的碼頭');
  for (const pier of piers) {
    const world = new WorldEvents(), trip = new Boarding();
    const x = pier.x / SCALE, y = pier.y / SCALE;
    const step = () => r.step(x, y, .04 * Math.cos(pier.angle), .04 * Math.sin(pier.angle));
    const next = () => trip.step(r, x, y, step(), true);
    const line = 'race:ferry　往' + pier.destination + '　';
    world.sync('kingdom', '自由走動');
    const one = next(), page = {};
    if (!one || !world.offer(one, page) || world.offer(one, page) || world.road() || world.meet('a') !== 'leave') {
      errors.push(line + '同一步開了兩頁，或沒有邀請'); continue;
    }
    world.sync('kingdom', '已有畫面');
    if (!world.answer(one, false)) errors.push(line + '重送後無法選擇留在岸上');
    world.display(null);
    world.sync('kingdom', '自由走動');
    trip.step(r, x, y, { x, y }, false);
    const two = next();
    if (!two || !world.offer(two, {}) || world.answer(one, true) || one.choose(true) || !world.answer(two, true) || two.choose(true))
      errors.push(line + '上一趟回覆干擾這次搭船，或接受了重複回覆');
    const boat = { x, y };
    trip.step(r, x, y, boat, false);
    if (r.isLand(boat.x, boat.y)) errors.push(line + '選擇搭船後仍在岸上');
    if (query === 'race:ferry') detail.push(line + '邀請重送 → 留在岸上 → 再次邀請 → 舊回覆 → 確認開船');
  }
}

export function checkTriggers(query?: string) {
  const r = realm(), errors: string[] = [], detail: string[] = [];
  checkBoarding(query, errors, detail);
  const placement = checkPlacements(r, query);
  errors.push(...placement.errors); detail.push(...placement.detail);
  const ids = fieldIds(), known = new Set(ids), old = oldFarmIds(), farms = cultivatedSites(r);
  const count = new Map<string, number>();
  for (const p of farms) {
    for (const term of Object.keys(seasons) as (keyof typeof seasons)[]) {
      const id = farmReading(p.place, p.crop, term).id;
      const at = farmAt(r, p.x / SCALE, p.y / SCALE, term);
      if (at?.id !== id || !known.has(id)) errors.push(id + ' 田塊中心與觀察清冊不符');
      count.set(id, (count.get(id) ?? 0) + 1);
    }
  }
  const aliases = new Set<string>();
  for (const {from, to} of old) {
    if (aliases.has(from) || !known.has(to) || fieldNote(r, from)?.id !== to || newMark(to, [lookedAt(from)]))
      errors.push(from + ' 舊田塊沒有正確併入 ' + to);
    aliases.add(from);
    if (query === from) detail.push(from + ' 舊座標對應 ' + to);
  }
  if (known.size !== ids.length) errors.push('觀察清冊有重複代號');
  for (const id of ids) {
    const note = fieldNote(r, id);
    if (!note || note.id !== id) { errors.push(id + ' 讀回的代號不同或缺頁'); continue; }
    const records = resultsOf(note), flags = records.map(lookedAt);
    if (inspectField(note, []) !== '尚未記錄' || inspectField(note, flags) !== '已記進手札')
      errors.push(id + ' 初訪無法觸發，或完成後又觸發');
    for (const record of records) {
      if (!known.has(record) || fieldNote(r, record)?.group !== note.group) errors.push(id + ' 結果不屬於這個觀察點 ' + record);
      if (records.length > 1 && inspectField(note, [lookedAt(record)]) !== '還有其他結果')
        errors.push(id + ' 只記一種結果就關閉');
    }
    if (observations([...flags, ...flags]).length !== records.length) errors.push(id + ' 重讀手札筆數不符');
    if (query === id) detail.push([note.name, id, count.has(id) ? count.get(id) + ' 塊田共用' : '',
      '初訪可看', records.length > 1 ? '還有其他結果時可再看' : '', '全記完後不提示', ...flags].filter(Boolean).join('　'));
  }
  const save = defaultSave();
  for (const entry of [...roadPages, ...glimpses.values(), ...roadTraces]) {
    const { id } = entry;
    if (known.has(id)) errors.push(id + ' 路旁代號重複');
    known.add(id);
    save.progress.flags = [lookedAt(id)];
    const offer = roadTrigger({ where: 'kingdom', wayside: id, place: null, chasing: false }, save);
    if (offer?.kind !== ('action' in entry ? 'read' : 'talk')) errors.push(id + ' 應能再看或交談');
    if (query === id && offer) detail.push(id + '　' + offer.reason);
  }
  const world = new WorldEvents();
  const gates = [...spans(r).map(b => b.gate), ...Object.values(towns).flatMap(b => b ? [b] : [])];
  for (const b of gates) {
    const id = flagOf(b), book = defaultSave();
    const where = Object.values(towns).includes(b) ? 'zone' : 'kingdom';
    world.sync(where, '自由走動');
    if (known.has(id) || !bridgeFlags.has(id)) errors.push(id + ' 橋名重複或缺少存檔代號');
    known.add(id);
    if (world.bridge(b, book) !== 'pass' || book.progress.flags.includes(id)) errors.push(id + ' 教學暫時通行異常');
    book.progress.restored.push('stone-ox');
    if (world.bridge(b, book) !== 'ask' || world.bridge(b, book) !== 'hold') errors.push(id + ' 首次喚名異常');
    world.sync(where, '已有畫面');
    world.sync(where, '自由走動');
    if (world.bridge(b, book) !== 'ask') errors.push(id + ' 放棄後無法再試');
    book.progress.flags.push(id);
    world.sync(where, '自由走動');
    if (world.bridge(b, book) !== 'pass') errors.push(id + ' 喚名後不通行');
    if (query === id) detail.push(id + '　' + b.name + '　首次喚名，成功後雙向通行');
  }
  const lines = overheard.overheard.flatMap(e => e.talks.map(t => ({ id: t.id, versions: ['', ...(t.versions ?? []).map(v => v.key)] })));
  for (const { id, versions } of [...lines, ...Array.from(fieldTalks.keys(), id => ({ id, versions: [''] }))]) {
    if (known.has(id) || new Set(versions).size !== versions.length || versions.some(v => !knownTalk(overheard, id, v)))
      errors.push(id + ' 對話代號重複或版本無法記錄');
    known.add(id);
    if (query === id) detail.push(id + '　旅伴對話，保留首次聽完的版本');
  }
  if (query && !detail.length) errors.push(query + ' 不在清冊');
  return { errors, detail, summary: '觀察代號 ' + ids.length + ' 個，農田 ' + farms.length + ' 塊各驗四季，舊田塊與季節組合 ' +
    old.length + ' 筆，可重讀的牌子 ' + roadPages.length + ' 面、小徑觀察 ' + glimpses.size + ' 處，沿路人物與物件 ' + roadTraces.length + ' 處，喚名橋 ' + gates.length + ' 座，旅伴對話 ' + (lines.length + fieldTalks.size) + ' 段' };
}

if (import.meta.main) {
  const { errors, detail, summary } = checkTriggers(process.argv[2]);
  console.log([summary, ...detail, '異常 ' + errors.length + ' 項', ...errors].join('\n'));
  if (errors.length) process.exitCode = 1;
}

import { realm, taleAt } from "../../../src/ui/realm.ts";
import { readFileSync } from 'node:fs';
import registry from '../../../src/content/maps/kingdom-stations.json';
import { expect, test } from 'bun:test';
import stations from './stations.ts';
import proposals from './proposals.ts';
import { audit, points } from './audit.ts';
import { districts, survey } from './survey.ts';

const report = audit();

test('三十站逐欄對照 Claude 製作表，只有官方站納入木章與美術數量', () => {
  expect(stations).toEqual(survey());
  expect(stations.map(({id,name,region,grade,at}) => ({id,name,region,grade,at}))).toEqual(registry.stations);
  expect(districts.map((_, r) => stations.filter(p => p.regionIndex === r).length)).toEqual([6,5,5,5,7,2]);
  expect(new Set(stations.map(p => p.id)).size).toBe(30);
  expect(stations.flatMap(p => p.props)).toHaveLength(60);
  expect(stations.filter(p => p.grade === 3)).toHaveLength(16);
  const notes = readFileSync(import.meta.dir + '/../../../docs/taiwan-notes.md', 'utf8');
  expect(stations.filter(p => p.artNote)).toHaveLength(8);
  for (const p of stations) {
    for (const code of p.note.split('、')) {
      expect(code).toMatch(/^[A-Z]\d{2}$/);
      expect(notes).toContain('#### ' + code + ' ');
    }
    expect(p.props).toHaveLength(2);
    expect(p.id).toMatch(/^[a-z-]+$/);
    expect(p.width * 64).toBeGreaterThan(0);
  }
});

test('新版規劃的五十五處與八個候選點在現有地形上都能從長明城抵達', () => {
  expect(points).toHaveLength(55);
  expect(new Set([...points,...proposals].map(p => p.at.join(','))).size).toBe(63);
  for (const p of [...report.existing,...report.planned,...report.proposed]) expect(p.reachable,p.name).toBe(true);
});

test('推薦只在大道與航線，遠離現有站與規劃站，候選項目都有學科與來源', () => {
  expect(new Set([...stations,...proposals].map(p => p.id)).size).toBe(38);
  for (const p of report.proposed) {
    expect(p.gap, p.name).toBeGreaterThan(130);
    expect(p.clearance, p.name).toBeGreaterThan(65);
    expect(['=','b']).toContain(p.terrain);
  }
  for (const p of proposals) {
    expect(districts[p.regionIndex]!.id).toBe(p.region);
    expect(p.subject).toBeTruthy();
    expect(new URL(p.source).protocol).toBe('https:');
  }
});

test('每站都能由長明城逐步走到，兩個海島維持航線地形', () => {
  expect(report.planned.filter(p => p.terrain === 'b').map(p => p.id)).toEqual(['turtle-back-isle','seven-storey-light']);
  for (const p of report.planned) expect(p.fromCastle).toBeGreaterThan(0);
});

test('五條首站到塔的主線與獨立海岸路，往返皆為四至六分鐘並經過全部小路口', () => {
  expect(report.journeys).toHaveLength(6);
  const seen = new Set<string>();
  for (const journey of report.journeys) {
    expect(journey.error).toBeLessThanOrEqual(.55);
    expect(journey.seconds).toBeGreaterThan(240);
    expect(journey.seconds).toBeLessThan(360);
    expect(Math.abs(journey.seconds - journey.back)).toBeLessThan(2);
    for (const point of journey.stops) seen.add(point.name);
  }
  expect(seen).toContain("玻璃匠村");
  for (const spot of realm().spots) expect(seen).toContain(taleAt(spot)!.title);
  for (const station of stations) if (station.region !== "crown") expect(seen).toContain(station.name);
});

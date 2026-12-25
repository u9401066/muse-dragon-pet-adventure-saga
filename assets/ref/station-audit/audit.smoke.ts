import { expect, test } from 'bun:test';
import stations from './stations.ts';
import proposals from './proposals.ts';
import { audit, points } from './audit.ts';
import { districts, survey } from './survey.ts';

const report = audit();

test('三十站逐欄對照 Claude 製作表，只有官方站納入木章與美術數量', () => {
  expect(stations).toEqual(survey());
  expect(districts.map((_, r) => stations.filter(p => p.regionIndex === r).length)).toEqual([6,5,5,5,7,2]);
  expect(new Set(stations.map(p => p.id)).size).toBe(30);
  expect(stations.flatMap(p => p.props)).toHaveLength(60);
  expect(stations.filter(p => p.grade === 3)).toHaveLength(16);
  expect(stations.filter(p => p.note === '待查')).toHaveLength(12);
  for (const p of stations) {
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

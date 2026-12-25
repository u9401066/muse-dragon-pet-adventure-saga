import { expect, test } from 'bun:test';
import { detailOf, details } from '../details.ts';
import { SHEETS, settle, zoneSheets } from '../../../src/ui/world/props.ts';
import type { ZoneObject } from '../../../src/content/schema.ts';

test('磨坊秤具隨任務收起，書庫代用圖保留完整大秤', () => {
  const clue = { kind: 'clue', id: 'big-scale' } as ZoneObject;
  const before = detailOf(clue)!, after = detailOf(clue, ['q3-mill-scale'])!;
  const keys = zoneSheets([before]);
  expect(keys).toContain(before);
  expect(keys).toContain(after);
  expect(before).not.toBe(after);
  for (const k of [before, after]) {
    expect(SHEETS[k]!.url).toBe(details[k]!.url);
    expect(SHEETS[k]!.url).not.toBe(details['detail-big-scale']!.url);
    expect(192 * SHEETS[k]!.scale!).toBeLessThan(48);
    expect(146 * SHEETS[k]!.scale!).toBeLessThan(32);
  }
  expect(settle('trace-no-such-sprite|detail-big-scale')).toBe('detail-big-scale');
});

test('磨坊側門用一格內的指路牌，不擋後一格的秤具', () => {
  const sign = details['detail-mill-door']!;
  expect(sign.url).toBe(SHEETS.sign!.url);
  expect(sign.scale! * 240).toBeLessThan(48);
});

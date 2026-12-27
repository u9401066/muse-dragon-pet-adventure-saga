import { expect, test } from 'bun:test';
import { arrivalImages } from './arrival.ts';

test('地區再大也只預備第一張主線圖和兩張普通立繪，舊清單與精簡清單選圖一致', () => {
  const story = 'img/scenes/ch-g3-millstone-wall--n02.webp?v=100wpd0';
  const faces = ['bart', 'rose', 'boy'].map(w => 'img/portraits/' + w + '-neutral.webp?v=a');
  const files = [
    'img/avatars/bart.webp', 'img/portraits/bart-sad.webp', ...faces, story,
    ...Array.from({ length: 250 }, (_, i) => 'img/scenes/ch-g3-millstone-wall--t' + i + '.webp'),
  ];
  const first = arrivalImages(files);
  expect(first).toEqual([story, faces[0], faces[1]]);
  expect(arrivalImages(first)).toEqual(first);
});

test('沒有地區主線與普通立繪就不搶先抓陌生任務和分支圖', () => {
  expect(arrivalImages(['img/scenes/q5-box--t01.webp', 'img/scenes/w3-tale--a01.webp'])).toEqual([]);
  expect(arrivalImages([])).toEqual([]);
});

import { expect, test } from 'bun:test'
import { renderGallery } from './gallery.tsx'

test('展示頁與十四種旅途回饋同步，沿用已入庫的圖檔', async () => {
  const html = renderGallery()
  expect(await Bun.file(import.meta.dir + '/gallery.html').text()).toBe(html)
  for (const id of ['xp', 'up', 'vital', 'stars', 'loot', 'quest', 'save', 'frame', 'compare', 'buff', 'combo', 'work', 'chapter', 'loading']) {
    expect(html).toContain('class="c17-' + id + '"')
  }
  for (const [, src] of html.matchAll(/<(?:img|image) [^>]*(?:src|href)="([^"]+)"/g)) {
    expect(await Bun.file(import.meta.dir + '/' + src).exists()).toBe(true)
  }
  expect(html).toContain('還有 2 件')
  expect(html).toContain('存檔失敗')
  expect(html).toContain('可放技能')
  expect(html).toContain('data-motion="roll"')
  expect(html).toContain('data-motion="loss"')
})

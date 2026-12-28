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

test('三段路砧各留下裝備原圖，鐵砧未載入也能顯示成品', async () => {
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { AnvilWork } = await import('./craft.tsx')
  for (const action of ['polish','engrave','edge'] as const) {
    for (const anvil of [undefined, 'anvil.webp']) {
      const html = renderToStaticMarkup(createElement(AnvilWork, { action, anvil },
        createElement('img', { src: 'item-weir-shield.webp', alt: '' })))
      expect(html).toContain('data-result="'+(anvil ? 'strike' : 'ready')+'"')
      expect(html).toContain('src="item-weir-shield.webp"')
      expect(html.includes('c17-hammer')).toBe(!!anvil)
    }
  }
})

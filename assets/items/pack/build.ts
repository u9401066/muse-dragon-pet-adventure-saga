/** 輸出離線試玩頁，圖片與字型只內嵌在 dist，不提交產物。 */
import { resolve } from 'node:path';
import { weight } from './model.ts';

const at = (name: string) => resolve(import.meta.dir, name);
const data = async (path: string, type = 'image/webp') =>
  'data:' + type + ';base64,' + Buffer.from(await Bun.file(at(path)).arrayBuffer()).toString('base64');
const bundle = await Bun.build({
  entrypoints:[at('screen.tsx')], target:'browser', minify:true, define:{ 'process.env.NODE_ENV':'"production"' },
});
if (!bundle.success) throw new AggregateError(bundle.logs);
const images: Record<string,string> = {};
for (const key of ['bag','coins','corner','knight','hall','dark','red','label','socket','pocket','stone'])
  images[key] = await data('art/' + key + '.webp');
images.dragon = await data('../../portraits/dragon-neutral.webp');
for (const id of Object.keys(weight)) {
  const path = id.startsWith('try-') ? 'art/'+id.slice(4) : id === 'clinging-ring' ? 'art/bound' : '../item-'+id;
  images[id] = await data(path+'.webp');
}
const css = await Bun.file(at('pack.css')).text();
const fonts = '../../../src/ui/fonts/';
const face = await Bun.file(at(fonts+'kai-game.woff2')).exists() ? 'kai-game.woff2' : 'wenkai-game.woff2';
const font = await data(fonts+face,'font/woff2');
const license = await Bun.file(at('../../../src/ui/fonts/OFL.txt')).text();
const js = (await bundle.outputs[0]!.text()).replaceAll('</script','<\\/script');
const html = `<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#161213"><title>行囊與裝備 · 洛恩王國</title>
<!--${license}--><style>@font-face{font-family:Scroll;src:url(${font}) format('woff2')}${css}</style>
</head><body><div id="root"></div><script>const art=${JSON.stringify(images)};
for(const key of ['hall','stone','label','pocket','socket','dark','red','corner']) document.documentElement.style.setProperty('--'+key,'url('+art[key]+')')
</script><script type="module">${js}</script></body></html>`;
await Bun.write(at('../../../dist/pack/index.html'),html);
console.log('已輸出 dist/pack/index.html，' + Object.keys(weight).length + ' 種物品。');

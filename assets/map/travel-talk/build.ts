/** bun run assets/map/travel-talk/build.ts [輸出檔]，不抓網路、不讀寫遊戲存檔。 */
import { join } from 'node:path';
const dir = import.meta.dir;
const bundle = await Bun.build({ entrypoints: [join(dir, 'trial.ts')], target:'browser', minify: true });
if (!bundle.success) throw new Error(bundle.logs.join('\n'));
const images: Record<string,string> = {};
for (const [key,path] of Object.entries({
  everlight:'opening/s2-back', millstone:'battle/millstone-dawn', 'silent-granary':'battle/silent-granary',
  'three-lamps-harbor':'battle/three-lamps-harbor', sylvie:'map/sylvie-side', player:'map/player-side', dragon:'map/dragon-side',
  希爾薇:'portraits/sylvie-neutral', 小龍:'portraits/dragon-neutral',
})) images[key] = 'data:image/webp;base64,' + Buffer.from(await Bun.file(join(dir, '../../'+path+'.webp')).arrayBuffer()).toString('base64');
const js = await bundle.outputs[0]!.text();
const html = (await Bun.file(join(dir,'trial.html')).text()).replace('/* 程式 */', () =>
  'const art='+JSON.stringify(images)+';'+js);
await Bun.write(process.argv[2] || 'dist/travel-talk.html',html);

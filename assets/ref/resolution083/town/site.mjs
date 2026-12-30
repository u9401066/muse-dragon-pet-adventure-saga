// 審查工具只聽本機，沿用遊戲的場景和貼圖載入流程。記下解碼前的路徑，避免 blob 網址無法比對。
import { join } from 'node:path';
import { dimensions } from '../../../../scripts/webp.ts';
const root = process.cwd();
const shape = {};
// 一般模式真的解碼。只量排版時改讀圖檔標頭，場景仍走遊戲的圖層、門洞、遮罩及裁切配置。
const layout = !!process.env.LAYOUT;
const build = await Bun.build({
  entrypoints: [join(import.meta.dir, 'probe.js')], target: 'browser', define: {'process.env.NODE_ENV':'"production"'},
  plugins: [{ name: '城鎮實測', setup(b) {
    b.onLoad({filter:/world\/index\.ts$/}, async ({path}) => ({
      loader:'ts', contents:(await Bun.file(path).text()).replace('type: Phaser.AUTO','type: Phaser.CANVAS')
    }));
    b.onLoad({filter:/world\/figures\.ts$/}, async ({path}) => {
      const raw = await Bun.file(path).text();
      if(layout) {
        const tag = "export async function loadImage(from: string): Promise<HTMLImageElement> {";
        const insert = tag + " const wh = window.__sizes[from]; if(wh){const image=new Image(...wh); image.dataset.source=from; return image;}";
        if (!raw.includes(tag)) throw Error('請核對解碼流程');
        return {loader:'ts',contents:raw.replace(tag,insert)};
      }
      const contents = raw.replace('return await decode(url);','const image = await decode(url); image.dataset.source = from; return image;');
      if (contents === raw) throw Error('請核對解碼流程');
      return {loader:'ts', contents};
    });
    b.onLoad({filter:/\.(webp|mp3|png|svg|jpg)$/}, async ({path}) => {
      const url=path.slice(root.length);
      if(layout && path.endsWith('.webp')) shape[url]=dimensions(Buffer.from(await Bun.file(path).slice(0,32).arrayBuffer()));
      return {loader:'js',contents:'export default '+JSON.stringify(url)};
    });
  }}]
});
if (!build.success) throw new AggregateError(build.logs);
const main = new Blob(['window.__sizes='+JSON.stringify(shape)+';\n',build.outputs[0]]);
Bun.serve({hostname:'127.0.0.1',port:layout ? 4990 : +(process.env.PORT||4987),fetch(r){
  const path = new URL(r.url).pathname;
  if (path === '/') return new Response('<!DOCTYPE html><meta charset="utf-8"><title>城鎮解析度</title><link rel="stylesheet" href="/src/ui/game.css"><body><main class="phone"><div class="stage"></div></main><script type="module" src="/probe.js"></script>',{headers:{'Content-Type':'text/html'}});
  if (path === '/probe.js') return new Response(main, {headers:{'Content-Type':'text/javascript'}});
  if (path === '/favicon.ico') return new Response(null,{status:204});
  if (path === '/src/ui/game.css' || /^\/assets\/.+\.(webp|mp3|png|svg|jpg|woff2)$/.test(path)) return new Response(Bun.file(join(root,path)));
  return new Response(null,{status:404});
}});
console.log('本機巡檢已就緒');

/** 獨立試走版，內嵌指定的 WebP 與路網，離線也能使用。 */
import { resolve } from 'node:path';
const here = import.meta.dir;
const build = await Bun.build({
  entrypoints: [resolve(here, 'main.ts')], target: 'browser', format: 'iife', minify: true,
  plugins: [{ name: '試走圖包', setup(b) {
    b.onLoad({ filter: /\.webp$/ }, async ({ path }) => ({
      loader: 'js', contents: 'export default "data:image/webp;base64,' + Buffer.from(await Bun.file(path).arrayBuffer()).toString('base64') + '"',
    }));
  } }],
});
if (!build.success) throw new AggregateError(build.logs);
const script = await build.outputs[0]!.text(), html = await Bun.file(resolve(here, 'index.html')).text();
const outfile = process.argv[2] ?? 'dist/ridge.html';
await Bun.write(outfile, html.replace('<!--試走-->', () => '<script>' + script.replaceAll('</script', '<\\/script') + '</script>'));
console.log('已輸出', outfile, Bun.file(outfile).size);

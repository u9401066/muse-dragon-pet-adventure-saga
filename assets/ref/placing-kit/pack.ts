import {relative,resolve} from 'node:path';
const root=resolve(import.meta.dir,'../..');
const build=await Bun.build({entrypoints:[import.meta.dir+'/scene.ts'],target:'browser',
  define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'本機素材',setup(b){
    b.onLoad({filter:/\.(webp|mp3|png|svg|jpg|woff2|ttf|css)$/},({path})=>({
      loader:'js',contents:'export default '+JSON.stringify('/'+relative(root,path))}));
  }}]});
if(!build.success)throw new AggregateError(build.logs);
process.stdout.write(await build.outputs[0]!.text());

import {relative,resolve} from 'node:path';
import {loadWorld} from '../../../scripts/check-quests.ts';
import {present} from '../../../src/engine/map.ts';
import {scenes} from '../roomqa069/scenes.ts';

const world=loadWorld(),focus=!['all','night'].includes(process.argv[2]??'focus');
const work=[];
for(const town of world.zones.slice().sort((a,b)=>Number(b.id==='three-lamps-harbor')-Number(a.id==='three-lamps-harbor'))){
  const targets:Record<string,string[]>={
    'east-bridge':['mason-shed','willow-row'],'east-post':['post-smithy'],
    'everlight-oldwall':['helen','odd-wall'],millstone:['mill'],
  };
  const tasks:Record<string,[string,string]>={
    'crossroads-inn':['q3-cough-song','cough-barrel'],greyford:['q7-boathouse','nest-lookout'],
    'three-lamps-harbor':['q3-loose-ropes','loose-tub'],
  };
  const task=tasks[town.id];
  if(focus&&task){
    const s=Array.from(scenes(world,town)).find(s=>s.label===task[0]+' 進行中')!;
    work.push({zone:s.zone,room:null,after:s.done.has(town.story),target:task[1]});
  }
  if(focus&&!targets[town.id])continue;
  for(const after of [false,true]){
    const zone=present(town,after);
    if(focus){
      for(const id of targets[zone.id]!)if(zone.objects.some(o=>o.id===id))work.push({zone,room:null,after,target:id});
    }else for(const room of [null,...(zone.rooms??[]).map(r=>r.id)])work.push({zone,room,after});
  }
}
const root=process.cwd();
const built=await Bun.build({entrypoints:[resolve(import.meta.dir,'town-view.ts')],target:'browser',define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'本機畫面',setup(b){
 b.onLoad({filter:/world\/index\.ts$/},async({path})=>({loader:'ts',contents:(await Bun.file(path).text()).replace('type: Phaser.AUTO','type: Phaser.CANVAS')}));
 b.onLoad({filter:/\.(webp|mp3|png|svg|jpg|woff2|ttf|css)$/},({path})=>({loader:'js',contents:'export default '+JSON.stringify('/'+relative(root,path))}));
}}]});
if(!built.success)throw new AggregateError(built.logs);
console.log(JSON.stringify({work,js:await built.outputs[0]!.text()}));

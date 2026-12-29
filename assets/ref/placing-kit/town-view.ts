// 只由試走頁載入。進場資料由本機掃描程式提供，畫面與帶路都沿用遊戲。
import '../../../src/ui/packs-all.ts';
import {World} from '../../../src/ui/world/index.ts';
import {passage} from "../../../src/ui/world/link.ts";
import {sun} from '../../map/daylight/sun.ts';
import {foes} from '../../../src/ui/content.ts';
import {spritesOf} from "../../../src/ui/sprites.ts";
import type {Zone} from '../../../src/content/schema.ts';

const world=await World.boot(document.querySelector<HTMLElement>('.stage')!);
async function show(zone:Zone,room:string|null,restored:boolean){
  const keys=spritesOf(zone);
  await world.prepare(keys,zone);
  world.zone({zone,foes,childGrade:4,restored,unmet:false,gate:[623,705],alone:false,calmed:[],opened:[],at:null,big:1,room,quiet:true});
}
Object.assign(window,{world,show,passage,sun});

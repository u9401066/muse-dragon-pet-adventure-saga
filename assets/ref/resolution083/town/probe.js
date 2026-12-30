import '../../../../src/ui/packs-all.ts';
import {World} from '../../../../src/ui/world/index.ts';
import {spritesOf} from '../../../../src/ui/sprites.ts';
import {foes,traceFiles,quests} from '../../../../src/ui/content.ts';
import {present, objectsOf} from '../../../../src/engine/map.ts';
import {dress} from '../../../../src/engine/quest.ts';
import {activeTraces,leaveTraces} from '../../../../src/engine/trace.ts';
import {gateOf} from '../../../../src/ui/flow.ts';
import {files} from '../../../../src/content/maps/index.ts';
import {zoneSchema} from '../../../../src/content/schema.ts';
const list = files.map(z=>zoneSchema.parse(z));
const world = await World.boot(document.querySelector('.stage'));
window.zones = list.map(z=>[z.id,z.rooms?.map(r=>r.id)??[]]);
window.world = world;
window.enter = async (id, room, after) => {
  if (!room) {
    const raw = present(list.find(z=>z.id===id), after);
    const file = traceFiles.find(f=>f.zone===id);
    const completed = after ? [...new Set([raw.story, ...quests.filter(q=>q.zone===id).map(q=>q.questId), 'm6-first-hello','ch-g7-two-say-the-same','q4-borrowed-embers','m3-eleventh-ring'])] : [];
    const endings = {'q4-borrowed-embers':'lid-name','m3-eleventh-ring':'ribbon-cut'};
    const story = Object.fromEntries(completed.map(q=>[q,{beat:1,at:null,ending:endings[q]??'end',turns:[]}]));
    const progress = {story,flags:[],seen:{},wrongBook:[]};
    const town = dress(raw,quests.filter(q=>completed.includes(q.questId)),progress);
    const zone = file ? leaveTraces(town,activeTraces(file,progress,after ? file.stages.length-1 : 0)) : town;
    await world.prepare(spritesOf(raw),zone);
    const opened = after ? objectsOf(zone).filter(o=>o.kind==='chest').map(o=>o.id) : [];
    world.zone({zone,completed,foes,childGrade:4,restored:after,alone:false,unmet:false,gate:gateOf(raw),calmed:[],opened,at:null,big:1,room,quiet:true});
  } else world.zone({...world.zoneScene.d,room,at:null});
};

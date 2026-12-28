/** 移動以地圖像素／秒計，作息只調整步速、停留和朝向，絕不影響任務是否找得到人。 */
type Job = 'carry' | 'weigh' | 'read' | 'watch' | 'mend' | 'play';
interface Role { job: Job; speed: number; pause: number }
const profiles = new Map<string,Role>();
function group(job: Job,speed: number,pause: number,ids: string) {
  for (const id of ids.split(' ')) profiles.set(id,{job,speed,pause});
}
group('carry',30,3150,'apprentice-kid dock-man yona-queue marin glenn hemm ed7');
group('weigh',35,2900,'rose peg elsa counting-girl market-girl');
group('read',32,3500,'paper-boy copyist conrad bess');
group('watch',34,3200,'gerda ferryman las old-sailor hal dorn pip-tower');
group('mend',37,2800,'pasture-people hather sheila molly arno evan mira nisha');
group('play',46,2000,'pasture-girl bram pasture-visitor road-girl queue-kid dorrie bill jody noel nil timm');
const visitor: Role = { job:'watch', speed:36, pause:2600 };
export const roleOf = (id:string) => profiles.get(id) ?? visitor;
export const scheduled = (id:string) => profiles.has(id);
export function tempo(hour: number) {
  return hour < 6 || hour >= 19 ? .79 : hour < 9 ? 1.06 : hour >= 12 && hour < 14 ? .91 : 1;
}
export function restPose(job: Job, fraction: number, hour: number) {
  const t=Math.min(1,Math.max(0,fraction)), angle = Math.sin(Math.PI*t);
  if (hour < 6 || hour >= 19) return -.026*angle;
  switch (job) {
    case 'weigh': return .052*Math.sin(3*Math.PI*t)*angle;
    case 'carry': return .045*angle;
    case 'mend': return .032*Math.sin(4*Math.PI*t)*angle;
    case 'watch': return -.038*angle;
    case 'play': return -.061*Math.sin(2*Math.PI*t)*angle;
    case 'read': return .036*angle;
  }
}

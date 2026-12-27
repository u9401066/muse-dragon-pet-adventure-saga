// 雪路共用遊戲道路控制點，只有封閉的舊徑留作勘查。
import type { Pt } from '../../../src/engine/realm.ts';
import { z, world, distance, unit } from '../../../assets/map/roads074/audit/routes.ts';

import {snowRoad} from '../../../src/engine/landform/haul.ts';
export { snowRoad };
const town:Pt=[587,337], cellar:Pt=[655,440];
const shoulder=(t:number,s:number):Pt=>[587+.6*t+.8*s,337+.8*t-.6*s];

// 舊徑只供勘查，平時封閉。北倉在北端，但繞行處在車道西南方的對岸山肩。
// 正北側是雪崩起滑坡。建議稱「北倉舊徑」，林帶須另補，現行林地遮罩沒有涵蓋這裡。
export const winterPath:Pt[]=[
  town, shoulder(20,-7), shoulder(48,-12), shoulder(60.25,-16.75),
  shoulder(64.5,-12), shoulder(71,-17.5), shoulder(75.25,-11),
  shoulder(86.5,-14.5), shoulder(110,-15), cellar,
];

if(import.meta.main){
  for(const path of [snowRoad,winterPath]){
    let km=0, grade=0, forest=0;
    for(let i=1;i<path.length;i++){
      const p=path[i-1]!, q=path[i]!, length=distance(p,q)*unit, n=Math.ceil(length/.025);
      let h=z(...p);
      for(let j=1;j<=n;j++){
        const x=p[0]+(q[0]-p[0])*j/n,y=p[1]+(q[1]-p[1])*j/n;
        const next=z(x,y);
        grade=Math.max(grade,Math.abs(next-h)*n/(length*10));
        if(world.isWoods(x,y))forest+=length/n;
        h=next;
      }
      km+=length;
      if(path===snowRoad && [4,9,11].includes(i)){
        const [x,y]=q;
        // 地圖 y 往南增加。用兩側各 25 公尺的高程算下坡方位，不能據此斷定日照時間或結冰。
        const aspect=(360+Math.atan2(z(x-.1,y)-z(x+.1,y),z(x,y+.1)-z(x,y-.1))*180/Math.PI)%360;
        console.log(`第 ${i} 彎　${km.toFixed(2)} 公里　坡向 ${aspect.toFixed(1)}°`);
        if(aspect>45 && aspect<315)throw Error('坡向已變，請檢查背陽位置');
      }
    }
    const car=path===snowRoad;
    console.log(`${car?'車道':'封閉舊徑'}　${km.toFixed(2)} 公里　最大縱坡 ${grade.toFixed(2)}%　現行林地 ${forest.toFixed(2)} 公里`);
    if(grade>8 || km<(car?45:30) || km>(car?60:35))throw Error('請重新檢查里程與坡度');
  }
}

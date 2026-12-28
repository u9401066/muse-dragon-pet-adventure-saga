// 雪路共用遊戲道路控制點，只有封閉的舊徑留作勘查。
import type { Pt } from '../../../src/engine/realm.ts';
import { z, world, distance, unit } from '../../../assets/map/roads074/audit/routes.ts';

import {snowRoad} from '../../../src/engine/landform/haul.ts';
export { snowRoad };
const town:Pt=[587,337], cellar:Pt=[655,440];
const shoulder=(t:number,s:number):Pt=>[587+.6*t+.8*s,337+.8*t-.6*s];

// 由鎮北走 1.03 公里到候選松林，再折回車道西南的山肩。地形能通，舊徑仍封閉。
export const winterPath:Pt[]=[
  town,[588,333],[591,334],shoulder(45,-4),shoulder(75,-4),shoulder(106,-4),cellar,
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

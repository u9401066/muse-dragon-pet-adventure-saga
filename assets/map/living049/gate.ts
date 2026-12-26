import { sample } from '../../../src/engine/realm.ts';
import { lens } from '../../maps/expedition/scale.ts';

/** 長明城是連綿的城牆。鏡頭跟著門洞與隊伍，兩翼容許出框。 */
export function atGate(x: number, y: number, w: number, h: number) {
  const d = Math.min(1, Math.hypot(x,y) / 440);
  const away = d*d*(3-2*d), road = lens(w,h);
  const near = Math.min(1, Math.max(.86, road));
  return {
    zoom: near + (road - near)*away,
    dx: Math.max(-w*.08, Math.min(w*.08, x*.19)) * (1-away),
    dy: 24 + Math.min(46, Math.max(0, (h-570)*.17)) * (1-away),
  };
}

/** 北門外的石埕，中央是磨淺的八芒星。鋪面從門向外散成碎石，露出道路底色。 */
export function apron(g: CanvasRenderingContext2D) {
  const wash = g.createRadialGradient(0,-14,23,0,-14,155);
  wash.addColorStop(0,'#866e55eb'); wash.addColorStop(.68,'#987b5eaa'); wash.addColorStop(1,'#ab8a6c00');
  g.save(); g.scale(1,.75); g.fillStyle=wash; g.fillRect(-156,-155,312,300); g.restore();
  const colors=['#988672','#b6a088','#b39c80','#b9a48b','#a9967f'];
  for(let row=-8;row<=7;row++) for(let c=-6;c<6;c++) {
    const n=(k:number)=>sample(c,row,k);
    const x=(c+(row&1)*.5)*28-13, y=row*14-7;
    const dist=Math.hypot(x+14,(y+7)*1.36);
    const wear=Math.max(0,(dist-75)/78);
    if (wear+n(2)*.35>1 && !(row<=-6&&Math.abs(x+14)<39)) continue;
    g.save();g.translate(x,y);g.globalAlpha=Math.max(.08,.72-wear*.82+n(27)*.17);
    const chip=1+n(9)*3;
    g.beginPath(); g.moveTo(.3,chip);g.lineTo(2,.4);g.lineTo(26,.4);g.lineTo(27.7,1);
    g.lineTo(27.7,13-chip*.5);g.lineTo(28-chip,13.6);g.lineTo(1.3,13.6);g.lineTo(.4,12);g.closePath();
    g.fillStyle=colors[Math.floor(n(8)*colors.length)]!;g.fill();
    g.strokeStyle='#4b321c70';g.lineWidth=.69;g.stroke();
    g.fillStyle='#ffefc949';g.fillRect(3,.9,22,.85);
    for(let i=0;i<8;i++){
      g.fillStyle=i%2?'#45342825':'#fff9c526';
      g.fillRect(2+n(101+i)*22,2+n(201+i)*10,1+n(301+i)*3,.84);
    }
    g.restore();
  }
  g.save();g.scale(1,.72);g.strokeStyle='#52382465';g.lineWidth=1.3;
  for(const r of [48,52]) {g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.stroke();}
  for(let i=0;i<8;i++){
    g.rotate(Math.PI/4);
    for(const side of [-1,1]){
      g.beginPath();g.moveTo(0,0);g.lineTo(side*6,11);g.lineTo(0,i%2?45:30);g.closePath();
      g.fillStyle=side<0?'#fee7a765':'#67401d94';g.fill();
    }
  }
  g.restore();
  // 攤平的車痕帶進砂土，石縫到路中央逐漸磨淺。以世界座標取樣，跨圖塊不留接痕。
  for (let i=0; i<480; i++) {
    const x=sample(i,1,97)*310-155, y=sample(i,2,96)*220-110;
    const a=Math.hypot(x,y*1.3);
    if(a>148) continue;
    const r=sample(i,3,82);
    g.fillStyle=i%3?'#dfb77727':'#57402d22';
    g.beginPath();g.ellipse(x,y,1+r*9,.6+r*1.7,r*.6-.3,0,Math.PI*2);g.fill();
  }
}

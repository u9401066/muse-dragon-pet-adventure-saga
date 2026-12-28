/** 互動近物的數量與方向。每次載入貼圖只合成一次，不在更新畫面時重畫。 */
const row = (n:number, back:boolean) => Array.from({length:n},(_,i)=>({
  x:back?110+i*36:5+i*35, y:back?4:50, width:back&&i===n-1?26:33,
}));
export const bootRows = [row(4,true),row(10,false)];
export const bearings = Array.from({length:8},(_,i)=>{
  const a=i*Math.PI/4;
  return [81+42*Math.sin(a),220-(i===0?23:14)*Math.cos(a)] as const;
});
type Source = HTMLImageElement | HTMLCanvasElement;
export function evidence(key:string,source:Source,make:(id:string,f:()=>HTMLCanvasElement)=>string){
  const boots=key==='detail-street-fourteen-boots', pane=key==='detail-street-watch-window';
  const map=key==='detail-street-floor-map', mine=key==='detail-street-mine-rope';
  if(!boots&&!pane&&!map&&!mine)return key;
  return make(key+'~clue',()=>{
    const c=document.createElement('canvas');
    c.width=boots?360:source.width;c.height=boots?100:pane?248:source.height;
    const g=c.getContext('2d')!;
    if(boots) {
      for(const group of bootRows)for(const {x,y,width} of group){
        const h=width*1.28;
        g.drawImage(source,x,y+43-h,width,h);
      }
    } else {
      g.drawImage(source,0,0);
      g.lineCap='round';
      if(pane){
        g.fillStyle='#504339';g.fillRect(17,203,128,39);
        g.fillStyle='#bbaa90';g.fillRect(17,195,128,38);
        for(const [x,y] of bearings){
          g.fillStyle='#4e4536';g.beginPath();g.ellipse(x,y,6,4,0,0,7);g.fill();
          g.fillStyle='#796849';g.beginPath();g.ellipse(x-1,y-2,5,3,0,0,7);g.fill();
          g.fillStyle='#d9c9ac';g.fillRect(x-3,y-4,4,2);
        }
      } else if(map){
        g.strokeStyle='#9a3822';g.lineWidth=3;g.beginPath();g.moveTo(81,173);
        g.bezierCurveTo(156,127,172,102,128,96);g.bezierCurveTo(54,87,181,57,208,18);g.stroke();
        g.strokeStyle='#6f2917';g.lineWidth=7;g.beginPath();g.moveTo(127,94);g.quadraticCurveTo(192,103,226,144);g.stroke();
        g.strokeStyle='#e05932';g.lineWidth=4;g.stroke();
        g.strokeStyle='#f5ad6e';g.lineWidth=1.5;g.setLineDash([2,4]);g.stroke();
      } else {
        g.beginPath();g.moveTo(14,94);g.quadraticCurveTo(93,125,172,94);
        g.strokeStyle='#483021';g.lineWidth=8;g.stroke();
        g.strokeStyle='#d5a85c';g.lineWidth=5;g.stroke();
        g.strokeStyle='#80532b';g.lineWidth=3;g.setLineDash([2,5]);g.stroke();
      }
    }
    return c;
  });
}

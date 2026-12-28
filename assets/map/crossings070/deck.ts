/** 以橋板原畫製作兩倍密度材質。木樑與水面投影分層，近側欄索另取一條，站在橋上時會擋住腳尖。 */
export function decks(pic: HTMLImageElement, stone: boolean) {
  const long=236, width=stone?200:132;
  function paint(rail:boolean) {
    const el=document.createElement('canvas');
    el.width=long*2; el.height=width*2;
    const g=el.getContext('2d')!;
    g.scale(2,2); g.translate(long/2,width/2);
    g.imageSmoothingQuality='high';
    const draw=(dy:number)=>{
      // 石橋原畫 306×136，橋面中線在第 44 列。保留下面的拱腹，讓中線壓在路心。
      if(stone) g.drawImage(pic,-112,-44+dy,224,136);
      else {
        g.save(); g.translate(0,dy); g.rotate(-Math.PI/2);
        g.drawImage(pic,-55,-114,110,228); g.restore();
      }
    };
    if(rail){
      g.beginPath(); g.rect(-116,stone?28:39,232,38); g.clip();
      draw(0);
    }else{
      g.save();
      g.shadowColor='rgba(14,22,23,.59)';g.shadowBlur=15;g.shadowOffsetY=11;g.shadowOffsetX=5;
      draw(4);
      g.globalCompositeOperation='source-atop';
      g.fillStyle='rgba(36,23,15,.68)'; g.fillRect(-long/2,-width/2,long,width);
      g.restore();
      draw(0);
    }
    return el;
  }
  return { base:paint(false), rail:paint(true), length:long };
}

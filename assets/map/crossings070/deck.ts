/** 橋面的世界尺寸與原畫落點。木橋橫軸留足 592 像素，近欄只留會遮住腳尖的那一段。 */
export function deckLayout(stone: boolean) {
  const length = 236, width = stone ? 200 : 132;
  const pixels = stone ? 472 : 614, density = pixels / length;
  const edge = stone ? 28 : 39, rail = Math.min(38, width / 2 - edge);
  return { length, width, pixels, density, edge, rail };
}

/** 兩端吃進岸邊各 6 個世界像素。和烘焙時的橫向密度互相抵消，路心與橋頭不移動。 */
export function deckScale(stone: boolean, span: number) {
  return (span + 12) / ((stone ? 215 : 205) * deckLayout(stone).density);
}

export function decks(pic: HTMLImageElement, stone: boolean) {
  const { length, width, pixels, density, edge, rail } = deckLayout(stone);
  function paint(front: boolean) {
    const el=document.createElement('canvas');
    el.width=pixels; el.height=(front ? rail : width)*2;
    const g=el.getContext('2d')!;
    g.scale(density,2); g.translate(length/2,front ? -edge : width/2);
    g.imageSmoothingQuality='high';
    const draw=(dy:number)=>{
      // 石橋中線落在 136 格裡的第 44 格。下半保留拱腹。
      if(stone) g.drawImage(pic,-112,-44+dy,224,136);
      else {
        g.save(); g.translate(0,dy); g.rotate(-Math.PI/2);
        g.drawImage(pic,-55,-114,110,228); g.restore();
      }
    };
    if(!front){
      g.save();
      g.shadowColor='rgba(14,22,23,.59)';g.shadowBlur=15;g.shadowOffsetY=11;g.shadowOffsetX=2.5*density;
      draw(4);
      g.globalCompositeOperation='source-atop';
      g.fillStyle='rgba(36,23,15,.68)'; g.fillRect(-length/2,-width/2,length,width);
      g.restore();
    }
    draw(0);
    return el;
  }
  return { base:paint(false), rail:paint(true), length };
}

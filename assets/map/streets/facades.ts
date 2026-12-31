/** 街屋沿用原來的透明輪廓、尺寸和門檻。只在貼圖登記、拼屋時上色，行人從屋後經過時整間一起淡出。 */
type Picture = HTMLImageElement | HTMLCanvasElement;

function print(img: Picture, paint: (g: CanvasRenderingContext2D) => void) {
  const paper = document.createElement('canvas');
  paper.width = img.width;
  paper.height = img.height;
  const g = paper.getContext('2d')!;
  g.drawImage(img, 0, 0);
  paint(g);
  return paper;
}

/** 左上方的天光只擦亮屋瓦。牆角轉進巷子，木樑下方和接地的石砌牆腳吃不到天光。 */
export function modelHouse(g: CanvasRenderingContext2D, art: string) {
  const { width, height } = g.canvas;
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = 1;
  g.scale(width, height);
  const roof = g.createLinearGradient(0, 0, .14, 1);
  roof.addColorStop(0, '#ffe2a944');
  roof.addColorStop(.3, '#ffdfa50b');
  roof.addColorStop(.5, '#30243400');
  roof.addColorStop(.88, '#201d2514');
  roof.addColorStop(1, '#15162068');
  g.fillStyle = roof;
  g.fillRect(0, 0, 1, 1);
  // 山牆轉折取自原稿。翻面時側牆、簷下陰影也跟著翻。
  const corner = art === 'city/side-a' ? .49 : art === 'city/side-b' ? .56 :
    art === 'ridge/side-a' ? .57 : art === 'ridge/side-b' ? .67 : 0;
  const wall = g.createLinearGradient(0, 0, 1, 0);
  if (corner) {
    wall.addColorStop(corner - .04, '#ffd79a00');
    wall.addColorStop(corner, '#ffd79a1c');
    wall.addColorStop(corner + .025, '#161b2c52');
    wall.addColorStop(1, '#10192782');
  } else {
    wall.addColorStop(0, '#201b2625');
    wall.addColorStop(.21, '#241c1c00');
    wall.addColorStop(.58, '#241c1c00');
    wall.addColorStop(1, '#11182851');
  }
  g.fillStyle = wall;
  g.fillRect(0, 0, 1, 1);
  g.restore();
}

/** 直接掛到場景的原畫在上傳前做一次。拼起來的空屋和借用的民房另在原有的拼圖畫布上做。 */
export function streetPicture(key: string, img: Picture): Picture {
  if (!/^street-(?:ridge|city)\/(?:front-|side-|row-|alley|shed|back-|far|empty-)/.test(key) ||
      key.startsWith('street-ridge/empty-')) return img;
  return print(img, g => modelHouse(g, key.slice(7)));
}

/** 城北場外的後排與山腳相接。屋簷留暖光，低處接山嵐。近處同款的房子仍用原來的顏色。 */
export function distantHouse(img: Picture, snow: boolean): HTMLCanvasElement {
  return print(img, g => {
    g.globalCompositeOperation = 'source-atop';
    const air = g.createLinearGradient(0, 0, img.width * .18, img.height);
    air.addColorStop(0, snow ? '#dfeef64d' : '#e1daba3b');
    air.addColorStop(.53, snow ? '#a2bbcf57' : '#91a6ae55');
    air.addColorStop(.94, snow ? '#52688164' : '#435e6673');
    air.addColorStop(1, '#26334061');
    g.fillStyle = air;
    g.fillRect(0, 0, img.width, img.height);
  });
}

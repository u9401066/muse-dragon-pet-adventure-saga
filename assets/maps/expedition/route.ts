/** 原型使用獨立行走座標，不改變王國的經緯度與舊存檔。 */
export const WIDTH = 24000, HEIGHT = 1800, SPEED = 80;
export const roadY = (region: number, x: number) =>
  900 + 115*Math.sin(x/624+region) + 68*Math.sin(x/265+region*2) + 18*Math.cos(x/131);
/** 小路一條往北、一條往南交錯；這幾條反過來，才會通到故事要的水邊或旱地：[大區, 路口] 都從 0 起算。
 *  舊河原 #3 渡船口靠河、#4 田中央的碼頭背河；三燈灣 #5 霧中的塔、#7 礁石上的女王靠海 */
const turned = new Set(['3-2','3-3','4-4','4-6']);
const paths = Array.from({length:5}, (_,r) => Array.from({length:10},(_,i)=>{
  const x = 1050 + 2400*i + Math.round(215*Math.sin(r*4+i*3));
  return {x, y: Math.round(roadY(r,x)) + ((r+i)%2 ? 1:-1)*(turned.has(`${r}-${i}`) ? -1:1)*(260+(r*73+i*49)%212)};
}));
export const branches = (region: number): readonly {x:number;y:number}[] => paths[region]!;

import { sample, SCALE as S, type Realm } from '../../../src/engine/realm.ts';
import { court, jetty, type Entrance } from '../../maps/station-fit/court.ts';

type Paint = CanvasRenderingContext2D;

// 玻璃匠村的入村點在穿湖棧道，兩岸各繫一艘渡船。中間仍是湖水。
function punt(g: Paint, x: number, y: number, turn: number) {
  g.save(); g.translate(x, y); g.rotate(turn);
  for (const [w, h, color] of [[51, 20, '#132e3980'], [47, 16, '#472e1b'], [45, 14, '#d2a96c'], [40, 11, '#55351f']] as const) {
    g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(-12, -2*h, w, 0);
    g.quadraticCurveTo(-12, 2*h, -w, 0); g.fillStyle = color; g.fill();
  }
  for (const u of [-23,-5,15]) {
    g.fillStyle = '#a57848'; g.fillRect(u, -11, 6, 22);
    g.fillStyle = '#efc790'; g.fillRect(u, -11, 1, 22);
  }
  g.fillStyle = '#e8fbf788'; g.fillRect(-20, -20, 22, 1); g.fillRect(-7, 21, 24, 1);
  g.restore();
}

// 三燈港前往晚鐘號的路在岸邊轉為航線。沿同一路線往陸地回鋪，不在海上畫長橋。
export function wharf(realm: Realm, x: number, y: number) {
  for (let i = 0; i <= 21; ++i) {
    const a = realm.roads.near(x/S, (y + i*44)/S, 4);
    if (!a || realm.isLand(...a.at)) continue;
    return { x: a.at[0]*S, y: a.at[1]*S, angle: a.angle };
  }
}

/** 烘入地磚。三處例外依王國座標判斷，其他城鎮沿用原本的石板路。 */
export function stopGround(g: Paint, entry: Entrance, realm: Realm) {
  const {x,y,doorX,doorY} = entry;
  if (x === 330*S && y === 1075*S) {
    court(g, {x:x+60, y:y+448, doorX,doorY}, realm);
    for (let i = 0; i < 7; i++) jetty(g, x+66-12*i, y+440, i, 0);
    punt(g, x+27, y+62, -.54);
    punt(g, x+4, y+371, -.12);
  } else if (x === 590*S && y === 1105*S) {
    const dock = wharf(realm,x,y);
    if (!dock) return;
    const a = dock.angle;
    for (let i=-12; i<=4; ++i) jetty(g, dock.x+12*i*Math.cos(a), dock.y+12*i*Math.sin(a), i, a);
  } else if (x === 880*S && y === 1078*S) {
    // 東橋在改道後的舊河床。橋墩下的殘水到礫灘為止，留出西側道路與入口。
    g.save();
    for (let i=-15; i<=10; i++) {
      const u = doorX + Math.sin(i*.38)*31 + Math.max(0,i)*14, v = doorY - 91 + i*20;
      g.globalAlpha = Math.min(1,(16+i)/5,(11-i)/5);
      const sand = g.createRadialGradient(u,v,0,u,v,90);
      sand.addColorStop(0,'#9c805f93'); sand.addColorStop(.6,'#b9a17a58'); sand.addColorStop(1,'#94795900');
      g.fillStyle = sand; g.fillRect(u-90,v-90,180,180);
      for (let k=0;k<14;k++) {
        const a = u + (sample(i,k,7)-.5)*124, b = v + sample(i,k,8)*21, r = 2+sample(i,k,9)*7;
        g.beginPath(); g.ellipse(a,b,r,r*.56,sample(i,k,13)-.45,0,2*Math.PI);
        g.fillStyle = sample(i,k,11)<.5?'#665746b5':'#887364c2'; g.fill();
        g.fillStyle = '#e9d9bee8'; g.fillRect(a-r*.7,b-r*.38,r*1.25,1);
      }
    }
    g.restore();
  }
}

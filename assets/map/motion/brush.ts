import type Phaser from 'phaser';

const frames = {
  crest: [0, 0, 136, 36], ring: [0, 40, 112, 36], reed: [0, 80, 80, 64],
  mist: [0, 148, 136, 72], streak: [0, 224, 92, 20],
} as const;
type Brush = keyof typeof frames;

// 所有筆觸在場景建立時一次烘好。畫面裡即使同時有百道水紋也只用一張小圖。
function draw() {
  const el = document.createElement('canvas');
  el.width = 144; el.height = 248;
  const g = el.getContext('2d')!;
  const line = (x: number, y: number, length: number, arc: number, color: string, weight: number) => {
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + length / 2, y + arc, x + length, y);
    g.lineWidth = weight; g.strokeStyle = color; g.stroke();
  };
  g.lineCap = 'round';
  // 碎浪前緣逐漸收細，後側透出水色。
  for (let i = 0; i < 16; i++) {
    const x = 6 + i * 7, y = 11 + Math.sin(i * .78) * 3 + i % 3;
    line(x, y + 6, 10, -1, '#0b434e83', 4);
    line(x, y + 2, 13, -3, '#a1e0cf8c', 6);
    line(x, y, 9 + i % 5, -2, i % 3 ? '#fffde9' : '#d6fff5a3', i % 2 + 1);
    line(x + 1, y + 11 + i % 4, 4 + i % 8, -1, '#e9fef3bd', 1.6);
  }
  g.strokeStyle = '#e1fff6'; g.lineWidth = 2.4;
  for (const a of [0, Math.PI]) {
    g.beginPath(); g.ellipse(56,58,50,14,0,a + .22,a + 2.74); g.stroke();
    g.beginPath(); g.ellipse(56,58,33,9,0,a + .82,a + 2.41); g.stroke();
  }
  // 沿山路的長穗。草根落在框底中央，傾斜時也不會離地。
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4, x = 40 + Math.sin(a) * 11, tip = x + Math.sin(a) * 22;
    const y = 92 + Math.abs(x - 40) * 2.1 + Math.cos(i) * 5;
    g.fillStyle = ['#454423','#727832','#a89649','#c1b469'][i % 4]!;
    g.beginPath(); g.moveTo(x - 2,143); g.quadraticCurveTo(x,y,tip,y);
    g.quadraticCurveTo(x + 4,y + 7,x + 2,143); g.fill();
    if (i % 6 === 0) line(tip,y,7,1,'#fae4a7',3);
  }
  g.save(); g.translate(68,184); g.scale(1,.5);
  for (let i = 0; i < 7; i++) {
    const x = Math.sin(i * 2.37) * 23, y = Math.cos(i * 3.2) * 11;
    const cloud = g.createRadialGradient(x,y,0,x,y,42);
    cloud.addColorStop(0,'#f7f6eb9e'); cloud.addColorStop(1,'#c7ddef00');
    g.fillStyle = cloud; g.fillRect(x - 42,y - 42,84,84);
  }
  g.restore();
  line(14,236,69,-2,'#13425096',3);
  line(4,233,65,-4,'#e1fff5',2.4);
  line(35,237,43,-1,'#a1e2d9',1.8);
  line(73,230,12,1,'#faffed',2.5);
  return el;
}

export class Brushes {
  private images: Phaser.GameObjects.Image[] = [];
  private count = 0;
  private elapsed = 0;
  private last = -1;
  private key: string;
  constructor(private scene: Phaser.Scene) {
    this.key = 'landscape-' + scene.sys.settings.key;
    const sheet = scene.textures.addCanvas(this.key, draw())!;
    for (const [frame, [x, y, w, h]] of Object.entries(frames)) sheet.add(frame, 0, x, y, w, h);
    scene.events.once('shutdown', () => {
      this.images.length = 0;
      if (scene.textures.exists(this.key)) scene.textures.remove(this.key);
    });
  }

  // 只跟著主迴圈走，戰鬥、切到背景後不追趕時間。每秒最多更新 24 次。
  begin(dt: number) {
    this.elapsed += Math.min(dt, 60) / 1000;
    if (this.elapsed - this.last < 1 / 24) return;
    this.last = this.elapsed;
    this.count = 0;
    return this.elapsed;
  }

  put(frame: Brush, x: number, y: number, w: number, h: number, alpha: number, rot = 0) {
    if (this.count >= 128 || alpha < .015) return;
    const im = this.images[this.count] ??= this.scene.add.image(x, y, this.key, frame).setDepth(-7);
    this.count++;
    if (im.frame.name !== frame) im.setFrame(frame);
    im.setVisible(true).setOrigin(.5, frame === 'reed' ? 1 : .5).setDisplaySize(w,h)
      .setPosition(x,y).setAlpha(alpha).setRotation(rot);
  }

  end() {
    for (let i = this.count; i < this.images.length; i++) this.images[i]!.setVisible(false);
  }
}

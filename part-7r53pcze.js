import{l,jt}from"./game-tzb67ktg.js";import{mr,yi,oa,Zn}from"./part-p6vps43p.js";var ie=5,j=12,X=240,me=`
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uNoise;
uniform sampler2D uLand;
uniform sampler2D uPaper;
uniform vec4 uSheet;
uniform float uInk;
uniform vec4 uView;
uniform vec4 uDrift;
uniform vec3 uEye;
uniform vec4 uGrid;
uniform float uFrom;
uniform vec3 uLit;
uniform vec3 uShade;
uniform float uFog;
uniform float uHill;
uniform float uDeep;
uniform float uSnow;
uniform vec4 uSpot[${j}];
varying vec2 outTexCoord;
void main () {
  float down = 1.0 - outTexCoord.y;
  vec2 p = vec2(outTexCoord.x, down) * uView.zw, w = uView.xy + p;
  // 海邊和盆地的霧平平的一層一層，山腰的雲霧一團一團
  vec2 tall = mix(vec2(1.0, 3.1), vec2(1.2, 1.7), uHill);
  vec3 a = texture2D(uNoise, (w * tall + uDrift.xy) / 1500.0).rgb;
  vec3 b = texture2D(uNoise, (w * tall + uDrift.xy * 1.9) / 560.0 + a.b * 0.13).rgb;
  vec3 c = texture2D(uNoise, (w * vec2(1.0, 2.9) + uDrift.zw) / 1050.0 + vec2(b.b * 0.07, 0.37)).rgb;
  vec3 d = texture2D(uNoise, (w * tall + uDrift.xy * 2.7) / 215.0 + b.b * 0.16).rgb;
  float bank = a.b * 0.50 + b.b * 0.34 + d.b * 0.16;
  // 比孩子低的地方，霧積得厚；高的地方露出來
  vec2 q = (w - uGrid.xy) / uGrid.zw;
  float low = uFrom < 0.0 ? 0.0 : clamp((uFrom - texture2D(uLand, vec2(q.x, 1.0 - q.y)).r) * 4.2, -0.16, 0.42);
  // 三層：遠處的霧牆、中間一條一條的、從眼前飄過的薄紗
  float far = 1.0 - smoothstep(0.02, 0.62, down);
  float wall = smoothstep(0.30, 0.66, bank + far * 0.34 + low) * mix(0.74, 1.0, max(far, low * 3.0));
  // 雪地本來就白，淡淡一層看不出來：整片先鋪一層底，再一道一道加濃
  wall = mix(wall, mix(0.50, 1.0, max(smoothstep(0.30, 0.58, bank + far * 0.30), far)), uSnow);
  float veil = smoothstep(0.46, 0.80, c.b * 0.84 + d.b * 0.16) * 0.42;
  // 孩子身邊一圈讓開，邊緣跟著霧的形狀走，看不出是一個圓
  vec2 e = p - uEye.xy;
  float r = length(e * vec2(1.0, 0.94)) + (b.b - 0.5) * 120.0;
  float open = smoothstep(uEye.z * mix(0.45, 0.2, uSnow), uEye.z * mix(1.55, 1.05, uSnow), r);
  float fog = max(wall * open, veil * smoothstep(50.0, 230.0, r));
  for (int i = 0; i < ${j}; i++) {
    vec2 d = (p - uSpot[i].xy) / max(uSpot[i].z, 1.0);
    fog *= 1.0 - uSpot[i].w * (1.0 - smoothstep(0.35, 1.0, dot(d, d)));
  }
  // 還沒走過的地方蓋著白蝕的紙，那裡的霧薄一點
  vec2 s = (w - uSheet.xy) / uSheet.zw;
  float paper = uInk * texture2D(uPaper, vec2(s.x, 1.0 - s.y)).a;
  fog *= uFog * (1.0 - 0.8 * paper);
  // 五格以內，紙和霧疊起來也只到三成多，那裡的東西一定認得出來
  float cap = mix(0.32, 0.90, smoothstep(uEye.z, uEye.z * mix(1.7, 1.35, uSnow), length(e)));
  fog = min(fog, max(0.0, 1.0 - (1.0 - cap) / (1.0 - paper)));
  // 迎光的那一面亮，凹下去的地方帶一點影子，看起來才有厚度
  float lift = clamp(0.60 + max(low, 0.0) * 0.9 + (bank - 0.5) * 1.0 + (0.5 - (a.g * 0.35 + b.g * 0.35 + d.g * 0.30)) * uDeep, 0.0, 1.0);
  vec3 tone = mix(uShade, uLit, lift);
  gl_FragColor = vec4(tone * fog, fog);
}`,N=(e,i,t)=>[e[0]+(i[0]-e[0])*t,e[1]+(i[1]-e[1])*t,e[2]+(i[2]-e[2])*t],se={day:[0.965,0.99,1],dawn:[0.8,0.95,1],dusk:[0.72,0.9,1],night:[0.84,0.92,1]},oe={day:[0.62,0.74,0.81],dawn:[0.5,0.6,0.78],dusk:[0.52,0.54,0.76],night:[0.5,0.62,0.78]},ce=[0.42,0.52,0.66],re=(e,i)=>N(N(N(e.day,e.dawn,i.dawn*0.85),e.dusk,i.dusk*0.85),e.night,i.night);class Y{scene;still;k;paper;shader=null;plain=null;image;view=[0,0,1,1];drift=[0,0,0,0];eye=[0,0,X];data=Array(j*4).fill(0);lit=se.day;shade=oe.day;hill=0;snow=0;land=null;sheet=[0,0,1,1];deep=1.15;was="";constructor(e,i,t,r,s){this.scene=e;this.still=i;this.k=r;this.paper=s;let a=`fx-fog-${e.sys.settings.key}`;if(jt(e)){this.shader=mr(e,"Fog",me,["uNoise","uLand","uPaper"],[yi(e),(this.land=new R(e,a+"-land")).key,s?.texture.key??a+"-land"],(n)=>{n("uView",this.view),n("uDrift",this.drift),n("uEye",this.eye),n("uLit",this.lit),n("uShade",this.shade),n("uFog",this.k),n("uHill",this.hill),n("uSpot[0]",this.data),n("uGrid",this.land.grid),n("uFrom",this.land.from),n("uSheet",this.sheet),n("uInk",this.paper?.alpha??0),n("uDeep",this.deep),n("uSnow",this.snow)},78,169),this.shader.setRenderToTexture(a);let{renderer:o}=e.sys,h=()=>{this.was=""};o.on("restorewebgl",h),e.events.once("shutdown",()=>{if(o.off("restorewebgl",h),this.shader?.destroy(),e.textures.exists(a))e.textures.remove(a)})}else{if(e.textures.exists(a))e.textures.remove(a);this.plain=e.textures.createCanvas(a,49,106)}this.image=e.add.image(0,0,a).setDepth(t).setScrollFactor(0)}update(e,i,t,r,{hill:s,eye:a,spots:o,height:h,snowy:n},u){if(this.k=this.k<0||this.still?t:this.k+(t-this.k)*Math.min(1,e/900),Math.abs(t-this.k)<0.004)this.k=t;let p=this.k>0.01,{image:c,shader:d,data:m}=this;if(c.setVisible(p),!p)return;let f=this.scene.cameras.main,x=f.worldView,y=f.width/f.zoom,b=f.height/f.zoom;if(!i&&!this.still){let S=Math.min(e,60)/1000,M=7+38*r.force*r.force,{drift:T}=this;T[0]-=S*(M*(r.dx||1)),T[1]-=S*M*0.35*r.dy,T[2]-=S*(M*2.6*(r.dx||1)),T[3]-=S*M*0.7*r.dy}if(this.view=[x.x,x.y,y,b],this.eye=[a.x-x.x,a.y-24-x.y,X],this.hill=s,this.lit=re(se,u),this.shade=re(oe,u),this.snow=n?1:0,n)this.shade=N(this.shade,ce,0.8);if(this.deep=(n?2.1:1.15)+0.55*Math.max(u.dawn,u.dusk)*(1-u.night),this.paper)this.sheet=[this.paper.x,this.paper.y,this.paper.displayWidth,this.paper.displayHeight];if(h)this.land?.look(h,a,x,e);let g="",k=0;for(let[S,M,T,A]of o()){if(k===j)break;if(S<x.x-T||S>x.right+T||M<x.y-T||M>x.bottom+T)continue;let E=k++*4;m[E]=S-x.x,m[E+1]=M-x.y,m[E+2]=T,m[E+3]=A,g+=`,${S>>2},${M>>2},${T|0}`}for(let S=k*4;S<m.length;S+=4)m[S+2]=1,m[S+3]=0;c.setPosition(f.width/2,f.height/2);let w=i||this.still?[x.x|0,x.y|0,y|0,b|0,a.x|0,a.y|0,...[this.k,s,this.paper?.alpha??0,this.land?.from??0,...this.lit,...this.shade].map((S)=>S.toFixed(2)),g].join():"";if(w&&w===this.was)return;if(this.was=w,!d){this.sweep(y,b,k),c.setDisplaySize(y+2,b+2).setAlpha(this.k);return}let P=Math.ceil(y/ie),G=Math.ceil(b/ie);if(Math.abs(P-d.width)>6||Math.abs(G-d.height)>6)d.setSize(P,G);c.setDisplaySize(y+2,b+2),d.renderImmediate()}sweep(e,i,t){let{plain:r,data:s,eye:a,lit:o}=this;if(!r)return;let n=Math.ceil(e/8),u=Math.ceil(i/8),p=r.context;if(n!==r.width||u!==r.height)r.setSize(n,u),this.image.setTexture(r.key);let c=o.map((f)=>Math.round(f*232)).join(),d=p.createLinearGradient(0,0,0,u);d.addColorStop(0,`rgba(${c},.92)`),d.addColorStop(1,`rgba(${c},.66)`),p.globalCompositeOperation="source-over",p.clearRect(0,0,n,u),p.fillStyle=d,p.fillRect(0,0,n,u),p.globalCompositeOperation="destination-out";let m=(f,x,y,b)=>{let g=p.createRadialGradient(f/8,x/8,0,f/8,x/8,y/8);for(let[k,w]of b)g.addColorStop(k,`rgba(0,0,0,${w})`);p.fillStyle=g,p.fillRect(0,0,n,u)};m(a[0],a[1],X*1.8,[[0,0.95],[0.56,0.66],[1,0]]);for(let f=0;f<t*4;f+=4)m(s[f],s[f+1],s[f+2],[[0,s[f+3]],[0.5,s[f+3]],[1,0]]);r.refresh()}}class R{key;static COLS=16;static ROWS=28;static SPAN=1280;grid=[0,0,1,1];from=-1;tex;base=0;z=NaN;was="";constructor(e,i){this.key=i;if(e.textures.exists(i))e.textures.remove(i);this.tex=e.textures.createCanvas(i,R.COLS,R.ROWS),e.events.once("shutdown",()=>{if(e.textures.exists(i))e.textures.remove(i)})}look({at:e,unit:i},t,r,s){let{COLS:a,ROWS:o,SPAN:h}=R,n=e(t.x/i,t.y/i);this.z=Number.isNaN(this.z)?n:this.z+(n-this.z)*Math.min(1,s/600);let u=Math.max(1,Math.ceil(Math.max(r.width/(a-5),r.height/(o-5))/i)),p=Math.floor(r.x/i/u/2)*2-1,c=Math.floor(r.y/i/u/2)*2-1,d=`${p},${c},${u}`;if(d!==this.was){this.was=d,this.base=Math.round(n/100)*100;let m=this.tex.context,f=m.createImageData(a,o);for(let x=0;x<o;x++)for(let y=0;y<a;y++){let b=(x*a+y)*4,g=Math.max(0,Math.min(255,128+(e((p+y+0.5)*u,(c+x+0.5)*u)-this.base)/h*255));f.data[b]=f.data[b+1]=f.data[b+2]=g,f.data[b+3]=255}m.putImageData(f,0,0),this.tex.refresh(),this.grid.splice(0,4,p*u*i,c*u*i,a*u*i,o*u*i)}this.from=Math.max(0,0.502+(this.z-this.base)/h)}}var fe=-3.5,ne=2,K=172.8,pe=`
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uNoise;
uniform sampler2D uDry;
uniform vec4 uView;
uniform vec2 uDrift;
uniform vec4 uGrid;
uniform vec3 uEye;
uniform vec3 uSun;
uniform vec3 uLit;
uniform vec3 uMid;
uniform vec3 uShade;
uniform float uSea;
varying vec2 outTexCoord;
const vec2 STEP = vec2(86.0, 35.0);
// 這一點有多少雲：路上、屋前和孩子身邊沒有
float much (vec2 c) {
  vec2 q = (c - uGrid.xy) / uGrid.zw;
  float dry = texture2D(uDry, vec2(q.x, 1.0 - q.y)).r;
  float n = texture2D(uNoise, (c + uDrift) / 1100.0).b - 0.5;
  float open = smoothstep(uEye.z * 0.66, uEye.z * 1.3, length((c - uEye.xy) * vec2(1.0, 1.12)) + n * 90.0);
  return clamp(1.18 - 1.3 * dry + n * 0.7, 0.0, 1.0) * open * uSea;
}
void main () {
  float down = 1.0 - outTexCoord.y;
  vec2 w = uView.xy + vec2(outTexCoord.x, down) * uView.zw, s = w + uDrift;
  vec3 big = texture2D(uNoise, s / 260.0).rgb - 0.5, fine = texture2D(uNoise, s / 92.0 + 0.31).rgb - 0.5;
  // 雲頂的鼓包
  float lump = big.b * 0.62 + fine.b * 0.34;
  vec2 slope = big.rg * 1.1 + fine.rg * 0.85;
  float here = much(w), thick = here + lump * 0.3, a = smoothstep(0.26, 0.70, thick) * 0.9;
  // 薄的地方是亮的，厚到看不見地面才有暗面。薄薄一層暗色蓋在草地上會像髒掉
  vec3 col = mix(uLit, mix(uShade, uMid, 0.35 + lump * 0.5), smoothstep(0.55, 0.95, thick));
  vec2 q = s / STEP;
  float row = floor(q.y);
  // 由遠到近一排一排疊上來，近的蓋住遠的
  for (int j = -2; j <= 2; j++) {
    // 每一排錯開多少不一定，才不會像排好的
    float r = row + float(j), shift = fract(sin(r * 12.9) * 43.7), c0 = floor(q.x - shift);
    for (int i = -1; i <= 1; i++) {
      vec2 id = vec2(c0 + float(i), r);
      vec3 h = fract(sin(vec3(dot(id, vec2(12.71, 31.17)), dot(id, vec2(26.95, 18.33)), dot(id, vec2(7.13, 45.21)))) * 4375.85);
      vec2 mid = (id + vec2(0.5 + shift, 0.5) + (h.xy - 0.5) * vec2(0.66, 0.8)) * STEP - uDrift, d = w - mid;
      if (abs(d.x) > 100.0 || d.y > 62.0 || d.y < -82.0) continue;
      // 大多是小朵，隔一陣子有一朵特別大的
      float size = (h.z > 0.9 ? 96.0 : mix(28.0, 66.0, h.z * h.z)) * smoothstep(0.10, 0.72, much(mid));
      if (size < 13.0) continue;
      // 一朵雲是三顆圓頂靠在一起，中間那顆最高
      vec2 v = d / size, one = v / 0.80, two = (v - vec2(0.47 + 0.12 * h.x, 0.16)) / (0.44 + 0.12 * h.y), three = (v + vec2(0.48 + 0.11 * h.y, -0.20)) / (0.42 + 0.13 * h.x);
      float far = dot(one, one), next = dot(two, two);
      if (next < far) { one = two; far = next; }
      next = dot(three, three);
      if (next < far) { one = three; far = next; }
      far = sqrt(far) + lump * 0.70;
      float cover = (1.0 - smoothstep(0.86, 0.99, far)) * (1.0 - smoothstep(0.12, 0.62, v.y)) * smoothstep(13.0, 24.0, size);
      if (cover <= 0.0) continue;
      vec3 n = normalize(vec3(one - slope * 1.5, sqrt(max(0.05, 1.0 - min(far * far, 1.0)))));
      // 迎光的圓頂亮，往下沉進前一朵的影子裡
      float lum = 0.5 + 0.5 * dot(n, uSun) - 0.42 * smoothstep(-0.45, 0.42, v.y) + lump * 0.16;
      vec3 tone = mix(mix(uShade, uMid, smoothstep(0.18, 0.56, lum)), uLit, smoothstep(0.50, 0.90, lum));
      col = mix(col, tone, cover);
      a = max(a, cover);
    }
  }
  // 越遠越淡，融進天光裡
  col = mix(col, mix(uMid, uLit, 0.55), 0.5 * (1.0 - smoothstep(0.02, 0.34, down)));
  a *= 0.97;
  gl_FragColor = vec4(col * a, a);
}`,he={day:[1,1,1],dawn:[1,0.95,0.88],dusk:[1,0.92,0.74],night:[0.86,0.91,1]},le={day:[0.86,0.91,0.985],dawn:[1,0.84,0.8],dusk:[1,0.72,0.7],night:[0.62,0.69,0.86]},ue={day:[0.6,0.69,0.89],dawn:[0.7,0.66,0.87],dusk:[0.62,0.5,0.82],night:[0.4,0.46,0.68]},V=(e,i,t)=>[e[0]+(i[0]-e[0])*t,e[1]+(i[1]-e[1])*t,e[2]+(i[2]-e[2])*t],U=(e,i)=>V(V(V(e.day,e.dawn,i.dawn),e.dusk,i.dusk),e.night,be(i)),be=(e)=>Math.max(0,Math.min(1,(e.night-0.45)/0.5));class J{scene;still;k;shader;image;puffs=[];dry;view=[0,0,1,1];drift=[0,0];eye=[0,0,K];sun=[0,-0.8,0.6];lit=he.day;mid=le.day;shade=ue.day;was="";constructor(e,i,t){this.scene=e;this.still=i;this.k=t;let r=`fx-sea-${e.sys.settings.key}`;this.dry=new F(e,r+"-dry"),this.shader=mr(e,"CloudSea",pe,["uNoise","uDry"],[yi(e),this.dry.key],(o)=>{o("uView",this.view),o("uDrift",this.drift),o("uGrid",this.dry.grid),o("uEye",this.eye),o("uSun",this.sun),o("uLit",this.lit),o("uMid",this.mid),o("uShade",this.shade),o("uSea",this.k)},195,422),this.shader.setRenderToTexture(r);let{renderer:s}=e.sys,a=()=>{this.was=""};s.on("restorewebgl",a),e.events.once("shutdown",()=>{if(s.off("restorewebgl",a),this.shader.destroy(),e.textures.exists(r))e.textures.remove(r)}),this.image=e.add.image(0,0,r).setDepth(fe).setScrollFactor(0)}tuck(e,i,t){let r=0;if(e&&i)for(let s of i.feet()){let a=Math.hypot(s.x-t.x,s.y-t.y),o=this.k*s.alpha*Math.min(1,Math.max(0,(a-K*0.9)/60))*Math.min(1,Math.max(0,1.1-1.5*i.at(s.x/i.unit,s.y/i.unit)));if(o<0.05||r===24)continue;let h=this.puffs[r++]??=this.scene.add.image(0,0,xe(this.scene)),n=Math.min(130,s.displayWidth*1.15),u=V(this.mid,this.lit,0.7).map((p)=>Math.round(p*255));h.setVisible(!0).setPosition(s.x,s.y-n*0.01).setDisplaySize(n,n*0.42).setDepth(s.depth+0.1).setAlpha(o*0.96).setTint(u[0]<<16|u[1]<<8|u[2]).setFlipX(s.flipX)}for(;r<this.puffs.length;r++)this.puffs[r].setVisible(!1)}update(e,i,t,r,{eye:s,shore:a},o){if(this.k=this.k<0||this.still?t:this.k+(t-this.k)*Math.min(1,e/1400),Math.abs(t-this.k)<0.004)this.k=t;let h=this.k>0.01&&!!a,{image:n,shader:u,drift:p}=this;if(n.setVisible(h),!h)return this.tuck(!1,a,s);let c=this.scene.cameras.main,d=c.worldView,m=c.width/c.zoom,f=c.height/c.zoom,x=i||this.still;if(!x){let M=Math.min(e,60)/1000*(5+16*r.force);p[0]-=M*(r.dx||1),p[1]-=M*0.3*r.dy}this.view=[d.x,d.y,m,f],this.eye=[s.x,s.y-14,K];let y=Math.max(o.dawn,o.dusk)*(1-o.night),b=-o.side*(0.25+0.5*y),g=-0.78+0.22*y,k=0.55,w=Math.hypot(b,g,k);this.sun=[b/w,g/w,k/w],this.lit=U(he,o),this.mid=U(le,o),this.shade=U(ue,o),this.dry.look(a,d),this.tuck(!0,a,s),n.setPosition(c.width/2,c.height/2).setDisplaySize(m+2,f+2);let P=x?[d.x|0,d.y|0,m|0,f|0,s.x|0,s.y|0,this.k.toFixed(2),...this.lit.map((M)=>M.toFixed(2))].join():"";if(P&&P===this.was)return;this.was=P;let G=Math.ceil(m/ne),S=Math.ceil(f/ne);if(Math.abs(G-u.width)>8||Math.abs(S-u.height)>8)u.setSize(G,S);u.renderImmediate()}}function xe(e){if(e.textures.exists("fx-sea-tuft"))return"fx-sea-tuft";let t=e.textures.createCanvas("fx-sea-tuft",192,80),r=t.context;for(let[a,o,h]of[[26,56,20],[58,42,32],[150,48,26],[174,58,15],[108,40,38]]){let n=r.createRadialGradient(a,o-h*0.3,h*0.1,a,o,h);n.addColorStop(0,"#fff"),n.addColorStop(0.62,"#f3f6ff"),n.addColorStop(0.86,"#e2e9fbe0"),n.addColorStop(1,"#dbe4fa00"),r.fillStyle=n,r.beginPath(),r.arc(a,o,h,0,7),r.fill()}let s=r.createLinearGradient(0,40,0,78);return s.addColorStop(0,"#0000"),s.addColorStop(1,"#000"),r.globalCompositeOperation="destination-out",r.fillStyle=s,r.fillRect(0,40,192,40),t.refresh(),"fx-sea-tuft"}class F{key;static COLS=20;static ROWS=32;grid=[0,0,1,1];tex;was="";constructor(e,i){this.key=i;if(e.textures.exists(i))e.textures.remove(i);this.tex=e.textures.createCanvas(i,F.COLS,F.ROWS),e.events.once("shutdown",()=>{if(e.textures.exists(i))e.textures.remove(i)})}look({at:e,unit:i},t){let{COLS:r,ROWS:s}=F,a=Math.max(1,Math.ceil(Math.max(t.width/(r-6),t.height/(s-6))/i)),o=Math.floor(t.x/i/a/2)*2-2,h=Math.floor(t.y/i/a/2)*2-2,n=`${o},${h},${a}`;if(n===this.was)return;this.was=n;let u=this.tex.context,p=u.createImageData(r,s);for(let c=0;c<s;c++)for(let d=0;d<r;d++){let m=(c*r+d)*4;p.data[m]=p.data[m+1]=p.data[m+2]=e((o+d+0.5)*a,(h+c+0.5)*a)*255,p.data[m+3]=255}u.putImageData(p,0,0),this.tex.refresh(),this.grid.splice(0,4,o*a*i,h*a*i,r*a*i,s*a*i)}}class de{fall=0;run=0;draw(e,i,t,r,s){let a=i.width+60,o=i.height+32,h=0.24*(1-Math.abs(s))+0.8*s,n=Math.min(t,60)*0.56;this.fall+=n,this.run+=n*h,e.fillStyle(1189948,0.19*r).fillRect(i.x,i.y,i.width,i.height);for(let[u,p,c,d,m]of[[1,13626100,0.4,0,44],[1.6,15662335,0.58,44,84]]){e.lineStyle(u,p,c*r).beginPath();for(let f=d;f<m;f++){let x=(d?0.86:0.56)+0.4*l(f,9,43),y=17*x,b=i.x-30+Zn(l(f,9,44)+this.run*x/a)*a,g=i.y-16+Zn(l(f,9,45)+this.fall*x/o)*o;e.moveTo(b,g).lineTo(b+h*y,g+y)}e.strokePath()}}}var W="fx-gale",ve=24,ye=14,ge=6;function we(e){if(e.textures.exists(W))return W;let i=e.textures.createCanvas(W,384,112),t=i.context;[["#b57f33","#6d4517"],["#8d9a4b","#4d5a25"],["#a5543a","#5e2718"]].forEach(([s,a],o)=>{t.save(),t.translate(20+o*40,18),t.beginPath(),t.moveTo(-15,1),t.quadraticCurveTo(-4,-13,15,-2),t.quadraticCurveTo(3,12,-15,1),t.closePath();let h=t.createLinearGradient(-8,-9,8,9);h.addColorStop(0,s),h.addColorStop(1,a),t.fillStyle=h,t.fill(),t.strokeStyle=a,t.lineWidth=1.4,t.stroke(),t.lineWidth=1,t.beginPath(),t.moveTo(-19,3),t.quadraticCurveTo(0,-2,13,-2),t.stroke(),t.restore(),i.add(`leaf${o}`,0,o*40,0,40,36)});for(let s=0;s<14;s++){let a=160+l(s,2,5)*96,o=20+(l(s,2,7)-0.5)*14,h=9+l(s,2,9)*11,n=t.createRadialGradient(a,o,0,a,o,h);n.addColorStop(0,"rgba(222,196,150,.4)"),n.addColorStop(1,"rgba(214,188,146,0)"),t.fillStyle=n,t.fillRect(a-h,o-h,h*2,h*2)}i.add("dust",0,136,0,144,40);let r=(s,a,o)=>{for(let h=0;h<s;h++){let n=h/(s-1),u=Math.min(1,n*2.2)*Math.min(1,(1-n)*3.4),[p,c]=a(n),d=(0.6+1.7*u)*o,m=t.createRadialGradient(p,c,0,p,c,d*1.7);m.addColorStop(0,`rgba(253,255,252,${0.5*u})`),m.addColorStop(0.5,`rgba(248,253,252,${0.3*u})`),m.addColorStop(1,"rgba(236,246,248,0)"),t.fillStyle=m,t.fillRect(p-6,c-6,12,12)}};return r(360,(s)=>{if(s<0.74){let h=s/0.74;return[14+276*h,88-Math.sin(h*Math.PI)*9]}let a=Math.PI/2-(s-0.74)/0.26*5.1,o=14-(s-0.74)/0.26*8;return[290+Math.cos(a)*o,74+Math.sin(a)*o]},1),r(170,(s)=>[90+150*s,64-Math.sin(s*Math.PI)*6],0.8),i.add("line",0,0,46,344,56),i.refresh(),W}class Q{scene;leaves=[];dust=[];lines=[];k=0;clock=0;pan=new oa;constructor(e,i){this.scene=e;let t=we(e),r=(s,a,o,h)=>Array.from({length:s},(n,u)=>({img:e.add.image(0,0,t,o(u)).setDepth(i).setVisible(!1),x:l(u,a,3),y:l(u,a,5),speed:h[0]+(h[1]-h[0])*l(u,a,7),seed:l(u,a,11)*6.3}));this.leaves=r(ve,21,(s)=>`leaf${s%3}`,[210,390]),this.dust=r(ye,31,()=>"dust",[170,290]),this.lines=r(ge,41,()=>"line",[430,560]);for(let s of this.leaves)s.img.setScale(0.32+0.3*l(s.speed,1,13))}update(e,i,t,r,s){this.k+=(t-this.k)*Math.min(1,e/700);let{k:a}=this,o=a>0.02,h=i?0:Math.min(e,60)/1000,n=r<0?-1:1,u=this.scene.cameras.main.worldView,[p,c]=this.pan.move(u);this.clock+=h;let d=this.clock,m=u.width+260,f=u.height+80,x=0.78+0.22*Math.sin(d*1.1)+0.12*Math.sin(d*2.7),y=(b,g,k)=>{for(let w of b){if(w.img.visible!==(o&&g))w.img.setVisible(o&&g);if(!o||!g)continue;w.x=Zn(w.x+(h*w.speed*x*r-p)/m),w.y=Zn(w.y-c/f);let P=w.x*m,G=w.y*f;k(w,u.x-130+P,u.y-40+G,Math.min(1,Math.min(P,m-P)/120))}};y(this.leaves,!s,(b,g,k)=>{b.y+=h*26*Math.sin(d*2.1+b.seed)/f,b.img.setPosition(g,k+Math.sin(d*3.4+b.seed)*13).setRotation(d*4.2*n*(b.seed>3?1:0.55)+b.seed).setAlpha(a*0.95),b.img.scaleY=b.img.scaleX*(0.45+0.55*Math.abs(Math.sin(d*5+b.seed)))}),y(this.dust,!s,(b,g,k,w)=>{b.img.setPosition(g,k).setFlipX(n<0).setScale(1.5,0.8).setAlpha(a*w*(0.55+0.25*Math.sin(d*1.9+b.seed)))}),y(this.lines,!0,(b,g,k,w)=>{b.img.setPosition(g,k+Math.sin(d*0.9+b.seed)*9).setFlipX(n<0).setScale(0.62,0.7).setAlpha(a*w*Math.min(1,0.35+Math.max(0,Math.sin(d*0.8+b.seed*2)))*0.85)})}}var I=[64,27,0.62,5,0.94],Z=[42,43,0.85,9,1],ee=[20,66,1.15,17,1.07],O=[150,430,128],q="fx-snow",H="fx-snow-far",_=72;function Se(e){if(e.textures.exists(q))return q;let i=e.textures.createCanvas(q,256,96),t=i.context,r=(s,a,o,h)=>{let n=t.createRadialGradient(s,a,0,s,a,o);n.addColorStop(0,"#fff"),n.addColorStop(h,"rgba(250,253,255,.96)"),n.addColorStop(h+(1-h)*0.45,"rgba(116,146,178,.42)"),n.addColorStop(1,"rgba(96,128,164,0)"),t.fillStyle=n,t.beginPath(),t.arc(s,a,o,0,7),t.fill()};return[[4,2.6,0.4],[14,3.4,0.45],[28,4.6,0.5],[46,6,0.52]].forEach(([s,a,o],h)=>{r(s,84,a,o),i.add(`s${h}`,0,s-a-1,84-a-1,a*2+2,a*2+2)}),[0,1].forEach((s)=>{let a=_*s+38;for(let[h,n,u]of[["rgba(86,118,156,.55)",6.4,3],["#fbfdff",3.4,0]]){t.save(),t.translate(a,38),t.strokeStyle=h,t.lineCap="round",t.shadowColor=h,t.shadowBlur=u;for(let p=0;p<6;p++){t.rotate(Math.PI/3),t.beginPath(),t.lineWidth=n,t.moveTo(0,0),t.lineTo(0,-26),t.stroke(),t.beginPath(),t.lineWidth=n*0.72;for(let[c,d]of s?[[0.42,8],[0.72,5]]:[[0.56,10],[0.82,4.6]])for(let m of[-1,1])t.moveTo(0,-26*c),t.lineTo(m*d*0.87,-26*c-d*0.55);t.stroke()}t.fillStyle=h,t.beginPath(),t.arc(0,0,n*1.15,0,7),t.fill(),t.restore()}i.add(`f${s}`,0,_*s+2,2,_,_)}),[[150,13,2.1],[190,21,2.9]].forEach(([s,a,o],h)=>{t.save(),t.translate(s,78),t.rotate(Math.atan2(O[2],O[1])),t.lineCap="round";for(let[n,u]of[["rgba(96,128,164,.34)",1.7],["rgba(250,253,255,.95)",0]])t.strokeStyle=n,t.lineWidth=o+u,t.beginPath(),t.moveTo(0,0),t.lineTo(a,0),t.stroke();t.restore(),i.add(`w${h}`,0,s-4,72,a+8,20)}),i.refresh(),q}function ke(e){if(e.textures.exists(H))return H;let i=e.textures.createCanvas(H,4,128),t=i.context,r=t.createLinearGradient(0,0,0,128);for(let[s,a]of[[0,0.86],[0.16,0.62],[0.42,0],[0.78,0],[1,0.34]])r.addColorStop(s,`rgba(222,232,241,${a})`);return t.fillStyle=r,t.fillRect(0,0,4,128),i.refresh(),H}var te=(e,i)=>({x:l(e,i,41),y:l(e,i,47),own:0.78+0.44*l(e,i,59),phase:l(e,i,53)*6.3,rank:l(e,i,67)});class ae{scene;still;k;specks;bobs=[];flakes=[];shade;white;sweep=[];small=Array.from({length:I[0]+Z[0]},(e,i)=>te(i,3));large=Array.from({length:ee[0]},(e,i)=>te(i,5));swept=[];clock=0;pan=new oa;was="";constructor(e,i,t,r){this.scene=e;this.still=i;this.k=r;let s=Se(e);this.shade=e.add.image(0,0,"__WHITE").setTint(2834780).setScrollFactor(0).setDepth(t),this.white=e.add.image(0,0,ke(e)).setScrollFactor(0).setDepth(t),this.specks=e.add.blitter(0,0,s).setDepth(t);for(let a=0;a<I[0]+Z[0];a++)this.bobs.push(this.specks.create(0,0,a<I[0]?`s${a%2}`:`s${2+a%2}`));for(let a=0;a<ee[0];a++)this.flakes.push(e.add.image(0,0,s,`f${a%2}`).setScale(0.15+0.13*l(a,5,71)).setDepth(t))}update(e,i,t,r,s,a,o){if(this.k=this.k<0||this.still?t:this.k+(t-this.k)*Math.min(1,e/900),Math.abs(t-this.k)<0.004)this.k=t;let{k:h,bobs:n,flakes:u,scene:p}=this,c=h>0.01,d=p.cameras.main,m=d.worldView,f=!i&&!this.still;for(let v of[this.shade,this.specks,...u])if(v.visible!==c)v.setVisible(c);if(this.white.setVisible(c&&a>0),!c){this.was="";return}let x=`${m.x|0},${m.y|0},${m.width|0},${m.height|0},${h.toFixed(2)},${a.toFixed(2)}`;if(!f&&x===this.was)return;this.was=x;let y=Math.min(1,h/0.7),b=1-s.night,g=f?Math.min(e,60)/1000:0,k=r.force*r.force;this.shade.setPosition(d.width/2,d.height/2).setDisplaySize(m.width+4,m.height+4).setAlpha((0.15*h+0.24*a*y)*b),this.white.setPosition(d.width/2,d.height/2).setDisplaySize(m.width+4,m.height+4).setAlpha(a*y*(0.55+0.45*b)),this.clock+=g;let w=m.width+70,P=m.height+50,{clock:G}=this,[S,M]=this.pan.move(m),T=r.dx*(1-a)+o*a,A=(v,C,D,L,z,B)=>{v.x=Zn(v.x+(C*v.own-S*z)/w),v.y=Zn(v.y+(D*v.own-M*z)/P),B.setPosition(m.x-35+v.x*w+Math.sin(G*(0.5+v.own*0.5)+v.phase)*L,m.y-30+v.y*P)},E=(v,[,C,D,L,z],B)=>A(v,g*250*k*T*D,g*(1+0.7*k)*C,L,z,B);if(n.forEach((v,C)=>{let D=this.small[C],L=C<I[0],z=D.rank<y;if(v.setAlpha(z?L?0.72:0.92:0),z)E(D,L?I:Z,v)}),u.forEach((v,C)=>{let D=this.large[C],L=D.rank<y;if(v.setAlpha(L?0.95:0),L)E(D,ee,v),v.setRotation(D.phase+G*(C%2?0.5:-0.38))}),a>0&&!this.sweep.length)for(let v=0;v<O[0];v++)this.sweep.push(this.specks.create(0,0,`w${v%3?0:1}`)),this.swept.push(te(v,13));this.sweep.forEach((v,C)=>{let D=this.swept[C],L=D.rank<y*a;if(v.setAlpha(L?C%3?0.74:0.9:0),L)A(D,g*O[1]*o,g*O[2],0,C%3?0.97:1.04,v),v.setFlipX(o<0)})}}class Me{scene;still;layer;fog=null;sea=null;snow=null;gale=null;way=0;constructor(e,i,t){this.scene=e;this.still=i;this.layer=t}update(e,i,t,r,s,a){let{scene:o,still:h,layer:n}=this,u=this.way?0:-1,p=e.wind.dx<0?-1:1;this.way=this.way&&!h?this.way+(p-this.way)*Math.min(1,i/1200):p;let c=a.shore&&jt(o)?a.shore.k:0,d=e.fog*(1-c);if(e.fog*c>0.01)this.sea??=new J(o,h,u);if(this.sea?.update(i,t,Math.min(1,e.fog*1.25)*c,e.wind,a,s),d>0.01)this.fog??=new Y(o,h,n.fog,u,a.paper);if(this.fog?.update(i,t,d,e.wind,a,s),e.snow>0.01)this.snow??=new ae(o,h,n.fall,u);if(this.snow?.update(i,t,e.snow,e.wind,s,r,this.way),r>0&&!h)this.gale??=new Q(o,n.fall);this.gale?.update(i,t,r,this.way,e.rain>0.05||e.snow>0.05||!a.leafy)}}export{de as Squall,Me as WeatherFx};

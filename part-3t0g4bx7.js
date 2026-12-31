import{dn}from"./part-1ah2zqfx.js";import{l}from"./game-wqt9ec15.js";import{Lr,Qi,za,gr}from"./part-6w33bevg.js";var it=5,j=12,X=240,mt=`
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
}`,N=(t,i,e)=>[t[0]+(i[0]-t[0])*e,t[1]+(i[1]-t[1])*e,t[2]+(i[2]-t[2])*e],ot={day:[.965,.99,1],dawn:[.8,.95,1],dusk:[.72,.9,1],night:[.84,.92,1]},st={day:[.62,.74,.81],dawn:[.5,.6,.78],dusk:[.52,.54,.76],night:[.5,.62,.78]},ct=[.42,.52,.66],rt=(t,i)=>N(N(N(t.day,t.dawn,i.dawn*.85),t.dusk,i.dusk*.85),t.night,i.night);class Y{scene;still;k;paper;shader=null;plain=null;image;view=[0,0,1,1];drift=[0,0,0,0];eye=[0,0,X];data=Array(j*4).fill(0);lit=ot.day;shade=st.day;hill=0;snow=0;land=null;sheet=[0,0,1,1];deep=1.15;was="";constructor(t,i,e,s,o){this.scene=t;this.still=i;this.k=s;this.paper=o;let a=`fx-fog-${t.sys.settings.key}`;if(dn(t)){this.shader=Lr(t,"Fog",mt,["uNoise","uLand","uPaper"],[Qi(t),(this.land=new R(t,a+"-land")).key,o?.texture.key??a+"-land"],(n)=>{n("uView",this.view),n("uDrift",this.drift),n("uEye",this.eye),n("uLit",this.lit),n("uShade",this.shade),n("uFog",this.k),n("uHill",this.hill),n("uSpot[0]",this.data),n("uGrid",this.land.grid),n("uFrom",this.land.from),n("uSheet",this.sheet),n("uInk",this.paper?.alpha??0),n("uDeep",this.deep),n("uSnow",this.snow)},78,169),this.shader.setRenderToTexture(a);let{renderer:r}=t.sys,h=()=>{this.was=""};r.on("restorewebgl",h),t.events.once("shutdown",()=>{if(r.off("restorewebgl",h),this.shader?.destroy(),t.textures.exists(a))t.textures.remove(a)})}else{if(t.textures.exists(a))t.textures.remove(a);this.plain=t.textures.createCanvas(a,49,106)}this.image=t.add.image(0,0,a).setDepth(e).setScrollFactor(0)}update(t,i,e,s,{hill:o,eye:a,spots:r,height:h,snowy:n},u){if(this.k=this.k<0||this.still?e:this.k+(e-this.k)*Math.min(1,t/900),Math.abs(e-this.k)<.004)this.k=e;let p=this.k>.01,{image:c,shader:d,data:m}=this;if(c.setVisible(p),!p)return;let f=this.scene.cameras.main,x=f.worldView,y=f.width/f.zoom,b=f.height/f.zoom;if(!i&&!this.still){let S=Math.min(t,60)/1e3,M=7+38*s.force*s.force,{drift:T}=this;T[0]-=S*(M*(s.dx||1)),T[1]-=S*M*.35*s.dy,T[2]-=S*(M*2.6*(s.dx||1)),T[3]-=S*M*.7*s.dy}if(this.view=[x.x,x.y,y,b],this.eye=[a.x-x.x,a.y-24-x.y,X],this.hill=o,this.lit=rt(ot,u),this.shade=rt(st,u),this.snow=n?1:0,n)this.shade=N(this.shade,ct,.8);if(this.deep=(n?2.1:1.15)+.55*Math.max(u.dawn,u.dusk)*(1-u.night),this.paper)this.sheet=[this.paper.x,this.paper.y,this.paper.displayWidth,this.paper.displayHeight];if(h)this.land?.look(h,a,x,t);let g="",k=0;for(let[S,M,T,A]of r()){if(k===j)break;if(S<x.x-T||S>x.right+T||M<x.y-T||M>x.bottom+T)continue;let E=k++*4;m[E]=S-x.x,m[E+1]=M-x.y,m[E+2]=T,m[E+3]=A,g+=`,${S>>2},${M>>2},${T|0}`}for(let S=k*4;S<m.length;S+=4)m[S+2]=1,m[S+3]=0;c.setPosition(f.width/2,f.height/2);let w=i||this.still?[x.x|0,x.y|0,y|0,b|0,a.x|0,a.y|0,...[this.k,o,this.paper?.alpha??0,this.land?.from??0,...this.lit,...this.shade].map((S)=>S.toFixed(2)),g].join():"";if(w&&w===this.was)return;if(this.was=w,!d){this.sweep(y,b,k),c.setDisplaySize(y+2,b+2).setAlpha(this.k);return}let P=Math.ceil(y/it),G=Math.ceil(b/it);if(Math.abs(P-d.width)>6||Math.abs(G-d.height)>6)d.setSize(P,G);c.setDisplaySize(y+2,b+2),d.renderImmediate()}sweep(t,i,e){let{plain:s,data:o,eye:a,lit:r}=this;if(!s)return;let n=Math.ceil(t/8),u=Math.ceil(i/8),p=s.context;if(n!==s.width||u!==s.height)s.setSize(n,u),this.image.setTexture(s.key);let c=r.map((f)=>Math.round(f*232)).join(),d=p.createLinearGradient(0,0,0,u);d.addColorStop(0,`rgba(${c},.92)`),d.addColorStop(1,`rgba(${c},.66)`),p.globalCompositeOperation="source-over",p.clearRect(0,0,n,u),p.fillStyle=d,p.fillRect(0,0,n,u),p.globalCompositeOperation="destination-out";let m=(f,x,y,b)=>{let g=p.createRadialGradient(f/8,x/8,0,f/8,x/8,y/8);for(let[k,w]of b)g.addColorStop(k,`rgba(0,0,0,${w})`);p.fillStyle=g,p.fillRect(0,0,n,u)};m(a[0],a[1],X*1.8,[[0,.95],[.56,.66],[1,0]]);for(let f=0;f<e*4;f+=4)m(o[f],o[f+1],o[f+2],[[0,o[f+3]],[.5,o[f+3]],[1,0]]);s.refresh()}}class R{key;static COLS=16;static ROWS=28;static SPAN=1280;grid=[0,0,1,1];from=-1;tex;base=0;z=NaN;was="";constructor(t,i){this.key=i;if(t.textures.exists(i))t.textures.remove(i);this.tex=t.textures.createCanvas(i,R.COLS,R.ROWS),t.events.once("shutdown",()=>{if(t.textures.exists(i))t.textures.remove(i)})}look({at:t,unit:i},e,s,o){let{COLS:a,ROWS:r,SPAN:h}=R,n=t(e.x/i,e.y/i);this.z=Number.isNaN(this.z)?n:this.z+(n-this.z)*Math.min(1,o/600);let u=Math.max(1,Math.ceil(Math.max(s.width/(a-5),s.height/(r-5))/i)),p=Math.floor(s.x/i/u/2)*2-1,c=Math.floor(s.y/i/u/2)*2-1,d=`${p},${c},${u}`;if(d!==this.was){this.was=d,this.base=Math.round(n/100)*100;let m=this.tex.context,f=m.createImageData(a,r);for(let x=0;x<r;x++)for(let y=0;y<a;y++){let b=(x*a+y)*4,g=Math.max(0,Math.min(255,128+(t((p+y+.5)*u,(c+x+.5)*u)-this.base)/h*255));f.data[b]=f.data[b+1]=f.data[b+2]=g,f.data[b+3]=255}m.putImageData(f,0,0),this.tex.refresh(),this.grid.splice(0,4,p*u*i,c*u*i,a*u*i,r*u*i)}this.from=Math.max(0,.502+(this.z-this.base)/h)}}var ft=-3.5,nt=2,K=172.8,pt=`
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
}`,ht={day:[1,1,1],dawn:[1,.95,.88],dusk:[1,.92,.74],night:[.86,.91,1]},lt={day:[.86,.91,.985],dawn:[1,.84,.8],dusk:[1,.72,.7],night:[.62,.69,.86]},ut={day:[.6,.69,.89],dawn:[.7,.66,.87],dusk:[.62,.5,.82],night:[.4,.46,.68]},V=(t,i,e)=>[t[0]+(i[0]-t[0])*e,t[1]+(i[1]-t[1])*e,t[2]+(i[2]-t[2])*e],U=(t,i)=>V(V(V(t.day,t.dawn,i.dawn),t.dusk,i.dusk),t.night,bt(i)),bt=(t)=>Math.max(0,Math.min(1,(t.night-.45)/.5));class J{scene;still;k;shader;image;puffs=[];dry;view=[0,0,1,1];drift=[0,0];eye=[0,0,K];sun=[0,-.8,.6];lit=ht.day;mid=lt.day;shade=ut.day;was="";constructor(t,i,e){this.scene=t;this.still=i;this.k=e;let s=`fx-sea-${t.sys.settings.key}`;this.dry=new F(t,s+"-dry"),this.shader=Lr(t,"CloudSea",pt,["uNoise","uDry"],[Qi(t),this.dry.key],(r)=>{r("uView",this.view),r("uDrift",this.drift),r("uGrid",this.dry.grid),r("uEye",this.eye),r("uSun",this.sun),r("uLit",this.lit),r("uMid",this.mid),r("uShade",this.shade),r("uSea",this.k)},195,422),this.shader.setRenderToTexture(s);let{renderer:o}=t.sys,a=()=>{this.was=""};o.on("restorewebgl",a),t.events.once("shutdown",()=>{if(o.off("restorewebgl",a),this.shader.destroy(),t.textures.exists(s))t.textures.remove(s)}),this.image=t.add.image(0,0,s).setDepth(ft).setScrollFactor(0)}tuck(t,i,e){let s=0;if(t&&i)for(let o of i.feet()){let a=Math.hypot(o.x-e.x,o.y-e.y),r=this.k*o.alpha*Math.min(1,Math.max(0,(a-K*.9)/60))*Math.min(1,Math.max(0,1.1-1.5*i.at(o.x/i.unit,o.y/i.unit)));if(r<.05||s===24)continue;let h=this.puffs[s++]??=this.scene.add.image(0,0,xt(this.scene)),n=Math.min(130,o.displayWidth*1.15),u=V(this.mid,this.lit,.7).map((p)=>Math.round(p*255));h.setVisible(!0).setPosition(o.x,o.y-n*.01).setDisplaySize(n,n*.42).setDepth(o.depth+.1).setAlpha(r*.96).setTint(u[0]<<16|u[1]<<8|u[2]).setFlipX(o.flipX)}for(;s<this.puffs.length;s++)this.puffs[s].setVisible(!1)}update(t,i,e,s,{eye:o,shore:a},r){if(this.k=this.k<0||this.still?e:this.k+(e-this.k)*Math.min(1,t/1400),Math.abs(e-this.k)<.004)this.k=e;let h=this.k>.01&&!!a,{image:n,shader:u,drift:p}=this;if(n.setVisible(h),!h)return this.tuck(!1,a,o);let c=this.scene.cameras.main,d=c.worldView,m=c.width/c.zoom,f=c.height/c.zoom,x=i||this.still;if(!x){let M=Math.min(t,60)/1e3*(5+16*s.force);p[0]-=M*(s.dx||1),p[1]-=M*.3*s.dy}this.view=[d.x,d.y,m,f],this.eye=[o.x,o.y-14,K];let y=Math.max(r.dawn,r.dusk)*(1-r.night),b=-r.side*(.25+.5*y),g=-.78+.22*y,k=.55,w=Math.hypot(b,g,k);this.sun=[b/w,g/w,k/w],this.lit=U(ht,r),this.mid=U(lt,r),this.shade=U(ut,r),this.dry.look(a,d),this.tuck(!0,a,o),n.setPosition(c.width/2,c.height/2).setDisplaySize(m+2,f+2);let P=x?[d.x|0,d.y|0,m|0,f|0,o.x|0,o.y|0,this.k.toFixed(2),...this.lit.map((M)=>M.toFixed(2))].join():"";if(P&&P===this.was)return;this.was=P;let G=Math.ceil(m/nt),S=Math.ceil(f/nt);if(Math.abs(G-u.width)>8||Math.abs(S-u.height)>8)u.setSize(G,S);u.renderImmediate()}}function xt(t){if(t.textures.exists("fx-sea-tuft"))return"fx-sea-tuft";let e=t.textures.createCanvas("fx-sea-tuft",192,80),s=e.context;for(let[a,r,h]of[[26,56,20],[58,42,32],[150,48,26],[174,58,15],[108,40,38]]){let n=s.createRadialGradient(a,r-h*.3,h*.1,a,r,h);n.addColorStop(0,"#fff"),n.addColorStop(.62,"#f3f6ff"),n.addColorStop(.86,"#e2e9fbe0"),n.addColorStop(1,"#dbe4fa00"),s.fillStyle=n,s.beginPath(),s.arc(a,r,h,0,7),s.fill()}let o=s.createLinearGradient(0,40,0,78);return o.addColorStop(0,"#0000"),o.addColorStop(1,"#000"),s.globalCompositeOperation="destination-out",s.fillStyle=o,s.fillRect(0,40,192,40),e.refresh(),"fx-sea-tuft"}class F{key;static COLS=20;static ROWS=32;grid=[0,0,1,1];tex;was="";constructor(t,i){this.key=i;if(t.textures.exists(i))t.textures.remove(i);this.tex=t.textures.createCanvas(i,F.COLS,F.ROWS),t.events.once("shutdown",()=>{if(t.textures.exists(i))t.textures.remove(i)})}look({at:t,unit:i},e){let{COLS:s,ROWS:o}=F,a=Math.max(1,Math.ceil(Math.max(e.width/(s-6),e.height/(o-6))/i)),r=Math.floor(e.x/i/a/2)*2-2,h=Math.floor(e.y/i/a/2)*2-2,n=`${r},${h},${a}`;if(n===this.was)return;this.was=n;let u=this.tex.context,p=u.createImageData(s,o);for(let c=0;c<o;c++)for(let d=0;d<s;d++){let m=(c*s+d)*4;p.data[m]=p.data[m+1]=p.data[m+2]=t((r+d+.5)*a,(h+c+.5)*a)*255,p.data[m+3]=255}u.putImageData(p,0,0),this.tex.refresh(),this.grid.splice(0,4,r*a*i,h*a*i,s*a*i,o*a*i)}}class dt{fall=0;run=0;draw(t,i,e,s,o){let a=i.width+60,r=i.height+32,h=.24*(1-Math.abs(o))+.8*o,n=Math.min(e,60)*.56;this.fall+=n,this.run+=n*h,t.fillStyle(1189948,.19*s).fillRect(i.x,i.y,i.width,i.height);for(let[u,p,c,d,m]of[[1,13626100,.4,0,44],[1.6,15662335,.58,44,84]]){t.lineStyle(u,p,c*s).beginPath();for(let f=d;f<m;f++){let x=(d?.86:.56)+.4*l(f,9,43),y=17*x,b=i.x-30+gr(l(f,9,44)+this.run*x/a)*a,g=i.y-16+gr(l(f,9,45)+this.fall*x/r)*r;t.moveTo(b,g).lineTo(b+h*y,g+y)}t.strokePath()}}}var W="fx-gale",vt=24,yt=14,gt=6;function wt(t){if(t.textures.exists(W))return W;let i=t.textures.createCanvas(W,384,112),e=i.context;[["#b57f33","#6d4517"],["#8d9a4b","#4d5a25"],["#a5543a","#5e2718"]].forEach(([o,a],r)=>{e.save(),e.translate(20+r*40,18),e.beginPath(),e.moveTo(-15,1),e.quadraticCurveTo(-4,-13,15,-2),e.quadraticCurveTo(3,12,-15,1),e.closePath();let h=e.createLinearGradient(-8,-9,8,9);h.addColorStop(0,o),h.addColorStop(1,a),e.fillStyle=h,e.fill(),e.strokeStyle=a,e.lineWidth=1.4,e.stroke(),e.lineWidth=1,e.beginPath(),e.moveTo(-19,3),e.quadraticCurveTo(0,-2,13,-2),e.stroke(),e.restore(),i.add(`leaf${r}`,0,r*40,0,40,36)});for(let o=0;o<14;o++){let a=160+l(o,2,5)*96,r=20+(l(o,2,7)-.5)*14,h=9+l(o,2,9)*11,n=e.createRadialGradient(a,r,0,a,r,h);n.addColorStop(0,"rgba(222,196,150,.4)"),n.addColorStop(1,"rgba(214,188,146,0)"),e.fillStyle=n,e.fillRect(a-h,r-h,h*2,h*2)}i.add("dust",0,136,0,144,40);let s=(o,a,r)=>{for(let h=0;h<o;h++){let n=h/(o-1),u=Math.min(1,n*2.2)*Math.min(1,(1-n)*3.4),[p,c]=a(n),d=(.6+1.7*u)*r,m=e.createRadialGradient(p,c,0,p,c,d*1.7);m.addColorStop(0,`rgba(253,255,252,${.5*u})`),m.addColorStop(.5,`rgba(248,253,252,${.3*u})`),m.addColorStop(1,"rgba(236,246,248,0)"),e.fillStyle=m,e.fillRect(p-6,c-6,12,12)}};return s(360,(o)=>{if(o<.74){let h=o/.74;return[14+276*h,88-Math.sin(h*Math.PI)*9]}let a=Math.PI/2-(o-.74)/.26*5.1,r=14-(o-.74)/.26*8;return[290+Math.cos(a)*r,74+Math.sin(a)*r]},1),s(170,(o)=>[90+150*o,64-Math.sin(o*Math.PI)*6],.8),i.add("line",0,0,46,344,56),i.refresh(),W}class Q{scene;leaves=[];dust=[];lines=[];k=0;clock=0;pan=new za;constructor(t,i){this.scene=t;let e=wt(t),s=(o,a,r,h)=>Array.from({length:o},(n,u)=>({img:t.add.image(0,0,e,r(u)).setDepth(i).setVisible(!1),x:l(u,a,3),y:l(u,a,5),speed:h[0]+(h[1]-h[0])*l(u,a,7),seed:l(u,a,11)*6.3}));this.leaves=s(vt,21,(o)=>`leaf${o%3}`,[210,390]),this.dust=s(yt,31,()=>"dust",[170,290]),this.lines=s(gt,41,()=>"line",[430,560]);for(let o of this.leaves)o.img.setScale(.32+.3*l(o.speed,1,13))}update(t,i,e,s,o){this.k+=(e-this.k)*Math.min(1,t/700);let{k:a}=this,r=a>.02,h=i?0:Math.min(t,60)/1e3,n=s<0?-1:1,u=this.scene.cameras.main.worldView,[p,c]=this.pan.move(u);this.clock+=h;let d=this.clock,m=u.width+260,f=u.height+80,x=.78+.22*Math.sin(d*1.1)+.12*Math.sin(d*2.7),y=(b,g,k)=>{for(let w of b){if(w.img.visible!==(r&&g))w.img.setVisible(r&&g);if(!r||!g)continue;w.x=gr(w.x+(h*w.speed*x*s-p)/m),w.y=gr(w.y-c/f);let P=w.x*m,G=w.y*f;k(w,u.x-130+P,u.y-40+G,Math.min(1,Math.min(P,m-P)/120))}};y(this.leaves,!o,(b,g,k)=>{b.y+=h*26*Math.sin(d*2.1+b.seed)/f,b.img.setPosition(g,k+Math.sin(d*3.4+b.seed)*13).setRotation(d*4.2*n*(b.seed>3?1:.55)+b.seed).setAlpha(a*.95),b.img.scaleY=b.img.scaleX*(.45+.55*Math.abs(Math.sin(d*5+b.seed)))}),y(this.dust,!o,(b,g,k,w)=>{b.img.setPosition(g,k).setFlipX(n<0).setScale(1.5,.8).setAlpha(a*w*(.55+.25*Math.sin(d*1.9+b.seed)))}),y(this.lines,!0,(b,g,k,w)=>{b.img.setPosition(g,k+Math.sin(d*.9+b.seed)*9).setFlipX(n<0).setScale(.62,.7).setAlpha(a*w*Math.min(1,.35+Math.max(0,Math.sin(d*.8+b.seed*2)))*.85)})}}var I=[64,27,.62,5,.94],Z=[42,43,.85,9,1],tt=[20,66,1.15,17,1.07],O=[150,430,128],q="fx-snow",H="fx-snow-far",_=72;function St(t){if(t.textures.exists(q))return q;let i=t.textures.createCanvas(q,256,96),e=i.context,s=(o,a,r,h)=>{let n=e.createRadialGradient(o,a,0,o,a,r);n.addColorStop(0,"#fff"),n.addColorStop(h,"rgba(250,253,255,.96)"),n.addColorStop(h+(1-h)*.45,"rgba(116,146,178,.42)"),n.addColorStop(1,"rgba(96,128,164,0)"),e.fillStyle=n,e.beginPath(),e.arc(o,a,r,0,7),e.fill()};return[[4,2.6,.4],[14,3.4,.45],[28,4.6,.5],[46,6,.52]].forEach(([o,a,r],h)=>{s(o,84,a,r),i.add(`s${h}`,0,o-a-1,84-a-1,a*2+2,a*2+2)}),[0,1].forEach((o)=>{let a=_*o+38;for(let[h,n,u]of[["rgba(86,118,156,.55)",6.4,3],["#fbfdff",3.4,0]]){e.save(),e.translate(a,38),e.strokeStyle=h,e.lineCap="round",e.shadowColor=h,e.shadowBlur=u;for(let p=0;p<6;p++){e.rotate(Math.PI/3),e.beginPath(),e.lineWidth=n,e.moveTo(0,0),e.lineTo(0,-26),e.stroke(),e.beginPath(),e.lineWidth=n*.72;for(let[c,d]of o?[[.42,8],[.72,5]]:[[.56,10],[.82,4.6]])for(let m of[-1,1])e.moveTo(0,-26*c),e.lineTo(m*d*.87,-26*c-d*.55);e.stroke()}e.fillStyle=h,e.beginPath(),e.arc(0,0,n*1.15,0,7),e.fill(),e.restore()}i.add(`f${o}`,0,_*o+2,2,_,_)}),[[150,13,2.1],[190,21,2.9]].forEach(([o,a,r],h)=>{e.save(),e.translate(o,78),e.rotate(Math.atan2(O[2],O[1])),e.lineCap="round";for(let[n,u]of[["rgba(96,128,164,.34)",1.7],["rgba(250,253,255,.95)",0]])e.strokeStyle=n,e.lineWidth=r+u,e.beginPath(),e.moveTo(0,0),e.lineTo(a,0),e.stroke();e.restore(),i.add(`w${h}`,0,o-4,72,a+8,20)}),i.refresh(),q}function kt(t){if(t.textures.exists(H))return H;let i=t.textures.createCanvas(H,4,128),e=i.context,s=e.createLinearGradient(0,0,0,128);for(let[o,a]of[[0,.86],[.16,.62],[.42,0],[.78,0],[1,.34]])s.addColorStop(o,`rgba(222,232,241,${a})`);return e.fillStyle=s,e.fillRect(0,0,4,128),i.refresh(),H}var et=(t,i)=>({x:l(t,i,41),y:l(t,i,47),own:.78+.44*l(t,i,59),phase:l(t,i,53)*6.3,rank:l(t,i,67)});class at{scene;still;k;specks;bobs=[];flakes=[];shade;white;sweep=[];small=Array.from({length:I[0]+Z[0]},(t,i)=>et(i,3));large=Array.from({length:tt[0]},(t,i)=>et(i,5));swept=[];clock=0;pan=new za;was="";constructor(t,i,e,s){this.scene=t;this.still=i;this.k=s;let o=St(t);this.shade=t.add.image(0,0,"__WHITE").setTint(2834780).setScrollFactor(0).setDepth(e),this.white=t.add.image(0,0,kt(t)).setScrollFactor(0).setDepth(e),this.specks=t.add.blitter(0,0,o).setDepth(e);for(let a=0;a<I[0]+Z[0];a++)this.bobs.push(this.specks.create(0,0,a<I[0]?`s${a%2}`:`s${2+a%2}`));for(let a=0;a<tt[0];a++)this.flakes.push(t.add.image(0,0,o,`f${a%2}`).setScale(.15+.13*l(a,5,71)).setDepth(e))}update(t,i,e,s,o,a,r){if(this.k=this.k<0||this.still?e:this.k+(e-this.k)*Math.min(1,t/900),Math.abs(e-this.k)<.004)this.k=e;let{k:h,bobs:n,flakes:u,scene:p}=this,c=h>.01,d=p.cameras.main,m=d.worldView,f=!i&&!this.still;for(let v of[this.shade,this.specks,...u])if(v.visible!==c)v.setVisible(c);if(this.white.setVisible(c&&a>0),!c){this.was="";return}let x=`${m.x|0},${m.y|0},${m.width|0},${m.height|0},${h.toFixed(2)},${a.toFixed(2)}`;if(!f&&x===this.was)return;this.was=x;let y=Math.min(1,h/.7),b=1-o.night,g=f?Math.min(t,60)/1e3:0,k=s.force*s.force;this.shade.setPosition(d.width/2,d.height/2).setDisplaySize(m.width+4,m.height+4).setAlpha((.15*h+.24*a*y)*b),this.white.setPosition(d.width/2,d.height/2).setDisplaySize(m.width+4,m.height+4).setAlpha(a*y*(.55+.45*b)),this.clock+=g;let w=m.width+70,P=m.height+50,{clock:G}=this,[S,M]=this.pan.move(m),T=s.dx*(1-a)+r*a,A=(v,C,D,L,z,B)=>{v.x=gr(v.x+(C*v.own-S*z)/w),v.y=gr(v.y+(D*v.own-M*z)/P),B.setPosition(m.x-35+v.x*w+Math.sin(G*(.5+v.own*.5)+v.phase)*L,m.y-30+v.y*P)},E=(v,[,C,D,L,z],B)=>A(v,g*250*k*T*D,g*(1+.7*k)*C,L,z,B);if(n.forEach((v,C)=>{let D=this.small[C],L=C<I[0],z=D.rank<y;if(v.setAlpha(z?L?.72:.92:0),z)E(D,L?I:Z,v)}),u.forEach((v,C)=>{let D=this.large[C],L=D.rank<y;if(v.setAlpha(L?.95:0),L)E(D,tt,v),v.setRotation(D.phase+G*(C%2?.5:-.38))}),a>0&&!this.sweep.length)for(let v=0;v<O[0];v++)this.sweep.push(this.specks.create(0,0,`w${v%3?0:1}`)),this.swept.push(et(v,13));this.sweep.forEach((v,C)=>{let D=this.swept[C],L=D.rank<y*a;if(v.setAlpha(L?C%3?.74:.9:0),L)A(D,g*O[1]*r,g*O[2],0,C%3?.97:1.04,v),v.setFlipX(r<0)})}}class Mt{scene;still;layer;fog=null;sea=null;snow=null;gale=null;way=0;constructor(t,i,e){this.scene=t;this.still=i;this.layer=e}update(t,i,e,s,o,a){let{scene:r,still:h,layer:n}=this,u=this.way?0:-1,p=t.wind.dx<0?-1:1;this.way=this.way&&!h?this.way+(p-this.way)*Math.min(1,i/1200):p;let c=a.shore&&dn(r)?a.shore.k:0,d=t.fog*(1-c);if(t.fog*c>.01)this.sea??=new J(r,h,u);if(this.sea?.update(i,e,Math.min(1,t.fog*1.25)*c,t.wind,a,o),d>.01)this.fog??=new Y(r,h,n.fog,u,a.paper);if(this.fog?.update(i,e,d,t.wind,a,o),t.snow>.01)this.snow??=new at(r,h,n.fall,u);if(this.snow?.update(i,e,t.snow,t.wind,o,s,this.way),s>0&&!h)this.gale??=new Q(r,n.fall);this.gale?.update(i,e,s,this.way,t.rain>.05||t.snow>.05||!a.leafy)}}export{dt as Squall,Mt as WeatherFx};

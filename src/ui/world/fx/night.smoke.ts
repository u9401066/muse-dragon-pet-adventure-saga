import { afterEach, expect, test } from 'bun:test';
import { EventEmitter } from 'node:events';
import type Phaser from 'phaser';
import { giveBack, lend } from '../../../../tests/kit/borrow.ts';
import { Outdoors } from '../../../../assets/map/daylight/outdoors.ts';
import { NightLight } from './night.ts';
import { rich, setRich } from './level.ts';

const choice = rich();
afterEach(() => { giveBack(); setRich(choice); });

test('手提燈跟人走，天色底圖只傳一次。靜止光源沿用前格，火苗、熄燈及背景喚回立即重畫', () => {
  lend('document', { hidden:false });
  setRich('full');
  const renderer = Object.assign(new EventEmitter(), {gl:{}}), events = new EventEmitter(), game = new EventEmitter();
  const view = {x:0,y:0,right:390,bottom:844};
  const main = {width:390,height:844,zoom:1,worldView:view};
  let drawn = 0, uploads = 0, expired = false;
  const shader = {
    width:98,height:211,setRenderToTexture(){}, setSize(w:number,h:number){this.width=w;this.height=h;},
    renderImmediate(){drawn++;}, destroy(){expired=true;},
  };
  const image = {
    alpha:1, setPosition(){return this;}, setDisplaySize(){return this;}, setScrollFactor(){return this;},
    setVisible(){return this;}, setDepth(){return this;}, setAlpha(a:number){this.alpha=a;return this;},
  };
  const scene = {
    cameras:{main}, time:{now:0}, events, sys:{renderer}, game:{events:game},
    make:{shader:()=>shader}, add:{image:()=>({...image})}, textures:{exists:()=>true,remove(){}},
  };
  const night = NightLight.make(scene as unknown as Phaser.Scene,'night-test',12)!;
  let fresh=false;
  const light={lamps:1,night:1,dawn:0,dusk:0};
  const glow={x:20,y:50,alpha:0,displayWidth:54,displayHeight:54,writes:0,setAlpha(a:number){this.writes++;this.alpha=a;}};
  const sky = Object.assign(Object.create(Outdoors.prototype), {
    scene, still:true, bodies:[], pools:new Map([[glow,undefined]]), last:{x:0,y:0,w:0,h:0},
    sky:{canvas:{},light,refresh:()=>fresh}, frame:{width:128,getContext:()=>({clearRect(){},drawImage(){}})},
    texture:{refresh(){uploads++;}}, tint:{...image}, torch:{...image}, rich:night, veil:1,
  }) as Outdoors;
  const party={x:50,y:300};
  const frame=()=>{scene.time.now+=16; sky.update(16,party,true);};
  for(let i=0;i<60;i++){party.x+=5;frame();}
  expect([drawn,uploads,glow.writes]).toEqual([60,1,1]);
  for(let i=0;i<60;i++) frame();
  expect([drawn,uploads]).toEqual([60,1]);
  fresh=true; frame(); fresh=false;
  expect([drawn,uploads]).toEqual([61,2]);
  view.x++; frame(); main.zoom=1.5; frame();
  expect(drawn).toBe(63);
  for(const [e,k] of [[renderer,'restorewebgl'],[game,'visible'],[events,'wake'],[events,'resume']] as const){
    const n=drawn; e.emit(k); frame(); frame(); expect(drawn-n).toBe(1);
  }
  Object.assign(sky,{still:false});
  const before=drawn;
  for(let i=0;i<60;i++) frame();
  expect(drawn-before).toBe(60);
  light.lamps=light.night=0;
  for(let i=0;i<60;i++) frame();
  expect([drawn-before,glow.alpha,glow.writes]).toEqual([60,0,2]);
  events.emit('shutdown');
  expect(expired).toBeTrue();
  expect([renderer,events,game].flatMap(e=>e.eventNames())).toEqual([]);
});

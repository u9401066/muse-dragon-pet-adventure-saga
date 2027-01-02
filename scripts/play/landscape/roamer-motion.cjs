// 實機繪製路徑，固定世界座標排演。每次都等大地圖畫出該方向才取景。
const assert=require('node:assert/strict');
module.exports=async function inspect(p,id,info,file){
  await p.evaluate(id=>{
    const b=window.wilds.roam.bodies.get('qa:');
    b.mood='wander'; b.dx=window.readHerd().actors.get('qa:'+id).walk.cycle*.295;b.x+=b.dx;
  },id);
  const key='map-motion-'+id;
  await p.waitForFunction(({id,key})=>window.readHerd().actors.get('qa:'+id)?.img.texture.key===key,{id,key},{timeout:8000});
  const headings=[];
  for(const [dir,dx,dy,row] of [['right',1,0,0],['left',-1,0,0],['front',0,1,1],['back',0,-1,2]]){
    const samples=await p.evaluate(async({id,dx,dy})=>{
      const h=window.readHerd(),a=h.actors.get('qa:'+id),b=window.wilds.roam.bodies.get('qa:');
      const data=[];
      for(let n=0;n<8;n++){
        b.dx=dx*a.walk.cycle/8;b.dy=dy*a.walk.cycle/8;
        b.x+=b.dx;b.y+=b.dy;
        await new Promise(ok=>h.stage.scene.game.events.once('postrender',ok));
        const i=a.img,c=h.stage.scene.cameras.main,v=c.worldView;
        data.push({frame:Number(i.frame.name),key:i.texture.key,mirror:i.flipX,
          shade:i.x===a.shade.x&&a.shade.visible,shown:c.renderList.includes(i)&&i.alpha>.95,
          px:(i.x-v.x)*390/v.width,py:(i.y-v.y)*844/v.height,
          height:i.displayHeight,width:i.displayWidth,ms:h.stage.scene.game.loop.rawDelta});
      }
      return data;
    },{id,dx,dy});
    assert(samples.every(s=>s.shade && s.shown && s.key===key && Math.floor(s.frame/8)===row),id+' '+dir+' '+JSON.stringify(samples));
    assert(new Set(samples.map(s=>s.frame)).size===8,id+' 步態停住');
    const last=samples.at(-1);
    assert(row===0||!last.mirror);
    const x=Math.min(190,Math.max(0,Math.round(last.px-100))),y=Math.min(680,Math.max(0,Math.round(last.py-125)));
    await p.screenshot({path:file(id+'-'+dir+'.jpg'),quality:94,clip:{x,y,width:200,height:164}});
    headings.push({dir,...last,frames:samples.map(s=>s.frame),times:samples.map(s=>s.ms)});
  }
  assert.notEqual(headings[0].mirror,headings[1].mirror);
  const stopped=await p.evaluate(async id=>{
    const h=window.readHerd(),a=h.actors.get('qa:'+id),b=window.wilds.roam.bodies.get('qa:');
    b.dx=b.dy=0;b.mood='asleep';
    await new Promise(ok=>h.stage.scene.game.events.once('postrender',ok));
    return [a.img.texture.key,Number(a.img.frame.name)];
  },id);
  assert.deepEqual(stopped,[key,16]);
  info.headings=headings;
  info.moved=true;
};

// 標桿以尖端為支點。飄帶分成兩段，布尾比結頭落後。
module.exports=require('./relic-kit.cjs')('snow-gauge',({side,mirrored,box,s,wave})=>{
  const high=side?807:822;
  mirrored('布尾',box(0,0,412,453),[412,282],wave(.21)*8,{parent:'紅巾'});
  mirrored('紅巾',box(0,0,high,453),[high,174],wave(.1)*6,{parent:'木桿',z:-1});
  mirrored('木桿',box(0,0,1000,877),[894,867],s*2.3);
},{side:879,front:893,back:103});

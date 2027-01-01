// 五塊踏石。底層先停穩，動量再向上一塊塊傳。
module.exports=require('./relic-kit.cjs')('loose-paver',({side,back,add,wave,box})=>{
  const edges=side?[188,367,528,699]:back?[263,435,620,805]:[178,341,518,715];
  for(const [i,y] of edges.entries()){
    const v=wave((3-i)*.105);
    add('踏石'+(5-i),box(0,0,1000,y),[side?746-i*122:500,y],v*1.25,
      {dx:(side?27:15)*v,dy:-(1-v)*3,z:5-i});
  }
});

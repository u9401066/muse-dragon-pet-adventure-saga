// 石斗落地，穗梢才反向擺回來。三座近腳和藏在斗下的遠腳分拍收攏。
module.exports=require('./relic-kit.cjs')('grain-measure',({s,side,add,wave,box})=>{
  const feet=side?[[0,254,174],[254,455,350],[455,671,603],[671,1000,765]]
    :[[0,318,236],[318,635,476],[635,1000,739]];
  for(const [i,[x,r,p]] of feet.entries()){
    const beat=(i%2?-1:1)*s;
    add('卷足'+(i+1), box(x,side?649:644,r,1000),[p,663],
      (side?7:3)*beat,{dy:-34*Math.max(0,beat),z:-1});
  }
  const hinge=side?268:305;
  add('左麥穗',[0,0,530,0,445,hinge,0,hinge],[370,hinge],wave(.18)*4,{z:-1});
  add('右麥穗',box(0,0,1000,hinge),[633,hinge],wave(.28)*5,{z:-2});
});

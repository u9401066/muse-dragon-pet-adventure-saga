// 汲水搖柄帶動懸桶。石砌井壁留在地面，屋頂輕晃，吊桶延後半拍。
module.exports=require('./relic-kit.cjs')('still-well',({s,side,add,wave,box,mirrored})=>{
  const x=side?489:441;
  add('吊桶',box(x-93,435,x+94,side?637:652),[x,428],wave(.18)*7,{dy:-15*(1-s),pad:.007});
  mirrored('搖柄',box(side?817:840,333,1000,579),[843,400],s*18);
  add('屋瓦',box(0,0,1000,293),[476,274],wave(.06)*1.4);
});

// 各自繞鐵釘擺，與根部錯開。背面能看見告示牌木條。
module.exports=require('./relic-kit.cjs')('blank-signpost',({side,mirrored,box,s,wave})=>{
  mirrored('木手',box(0,288,side?558:592,454),[492,362],s*6);
  mirrored('紙手',box(450,470,1000,604),[528,542],wave(.17)*-6);
  mirrored('木牌',[200,102,823,69,823,230,184,272],[537,167],wave(.13)*2.7,{z:-1});
  mirrored('樹根',box(0,838,1000,1000),[466,847],wave(.05)*2,{dx:13*s,z:-1});
});

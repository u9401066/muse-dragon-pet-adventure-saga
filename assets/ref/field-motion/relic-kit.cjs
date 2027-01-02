// 無足的器物也有自己的支點。正反面的機件按原圖決定是否對調，不能把整張圖翻作背面。
function relic(id,build,anchorX){
  return {id,anchorX,includes:['relic-kit.cjs'],rig(view,t){
    const side=view==='side',back=view==='back';
    const wave=(lag=0)=>Math.sin(2*Math.PI*(t-lag));
    const parts=[];
    function add(name,poly,pivot,angle,extra={}){
      parts.push({name,poly,pivot,angle,...extra});
    }
    function mirrored(name,poly,pivot,angle,extra={}){
      if(back){
        poly=poly.map((x,i)=>i%2?x:1000-x);
        pivot=[1000-pivot[0],pivot[1]];angle=-angle;
        if(extra.dx)extra.dx=-extra.dx;
      }
      add(name,poly,pivot,angle,extra);
    }
    const box=(x,y,r,b)=>[x,y,r,y,r,b,x,b];
    build({add,mirrored,box,wave,side,back,s:wave(),t});
    return parts;
  }};
}
module.exports=relic;

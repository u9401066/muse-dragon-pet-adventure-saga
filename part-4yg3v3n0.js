import{q,Te}from"./game-hnfzpk11.js";var qs="tip-dodge",Vs="牠過來了。想躲就往旁邊走，牠追不快。",r=({progress:{settled:o,flags:e},daily:{wild:t}})=>e.includes(qs)||Object.keys(o).length>0||t.right+t.wins+t.lost>0,fo=(o)=>{let{progress:e,dragon:t}=o;if(r(o)||Te(e))return null;return!q("sylvie",e)?"sylvie":t.stage!=="egg"&&!q("dragon",e)?"dragon":null};
export{qs,Vs,fo};

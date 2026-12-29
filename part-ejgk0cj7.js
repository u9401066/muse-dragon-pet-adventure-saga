import{Z,Se}from"./game-87shg48r.js";var y7="tip-dodge",x7="牠過來了。想躲就往旁邊走，牠追不快。",r=({progress:{settled:o,flags:e},daily:{wild:t}})=>e.includes(y7)||Object.keys(o).length>0||t.right+t.wins+t.lost>0,Fo=(o)=>{let{progress:e,dragon:t}=o;if(r(o)||Se(e))return null;return!Z("sylvie",e)?"sylvie":t.stage!=="egg"&&!Z("dragon",e)?"dragon":null};
export{y7,x7,Fo};

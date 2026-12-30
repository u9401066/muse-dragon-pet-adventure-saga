import{j,Se}from"./game-a955y2mt.js";var A7="tip-dodge",E7="牠過來了。想躲就往旁邊走，牠追不快。",r=({progress:{settled:o,flags:e},daily:{wild:t}})=>e.includes(A7)||Object.keys(o).length>0||t.right+t.wins+t.lost>0,Oo=(o)=>{let{progress:e,dragon:t}=o;if(r(o)||Se(e))return null;return!j("sylvie",e)?"sylvie":t.stage!=="egg"&&!j("dragon",e)?"dragon":null};
export{A7,E7,Oo};

import {readFileSync,writeFileSync} from 'node:fs';
const [, ,before,after,out]=process.argv;
if(!before||!after||!out)throw Error('請指定前後兩次取樣檔與輸出路徑');
const read=(file:string)=>JSON.parse(readFileSync(file,'utf8')) as {x:number;y:number}[];
const a=read(before),b=read(after);
if(a.length!==b.length||!a.length||a.some(({x,y},i)=>x!==b[i]!.x||y!==b[i]!.y))throw Error('兩次樣區座標不同');
const page=readFileSync(import.meta.dir+'/spacing-view.html','utf8');
writeFileSync(out,page.replace('/*樣區*/',()=>JSON.stringify([a,b]).replaceAll('<','\\u003c')));

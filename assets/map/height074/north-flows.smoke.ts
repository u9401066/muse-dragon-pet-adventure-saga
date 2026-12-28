import { expect, test } from 'bun:test';
import { easternPath } from '../../../src/engine/landform/eastern-bed.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import flows from '../../../scripts/maps/road-review/north-flows.json';

test('風切河源流至入王城河逐段下降，風切山溪不被河口沖積脊堵塞', () => {
  const z=heights().elevation;
  const stream=brooks.find(b=>b.name==='風切山溪')!;
  for(const path of [easternPath,stream.path]){
    let last=z(...path[0]!);
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1]!, [a,b]=path[i]!;
      for(let j=1;j<=32;j++){
        const h=z(x+(a-x)*j/32,y+(b-y)*j/32);
        expect(h).toBeLessThanOrEqual(last+1e-5);
        last=h;
      }
    }
  }
});

test('風切河、北海谷逐格集水且各有出口，選線表不包含主河其他來水', () => {
  expect(flows.map(f=>f.name)).toEqual(['風切河','北海谷']);
  const z=heights().elevation;
  for(const {path,flow,area,key,fill} of flows){
    expect(path.length).toBeGreaterThan(200);
    expect(flow.length).toBe(path.length);
    expect(area.length).toBe(path.length);
    expect(flow.at(-1)).toBe(flow.at(-2));
    expect(area.at(-1)).toBe(area.at(-2));
    expect(flow.at(-1)!).toBeGreaterThan(50);
    let level=0;
    for(let i=path.length-1;i>=0;i--){
      const [a,b]=path[i]!;
      const h=z(a!,b!);
      expect(h+fill+.051).toBeGreaterThanOrEqual(level);
      level=Math.max(level,h);
      if(!i)continue;
      const [x,y]=path[i-1]!;
      expect(Math.max(Math.abs(a!-x!),Math.abs(b!-y!))).toBe(1);
      expect(flow[i]!).toBeGreaterThanOrEqual(flow[i-1]!);
      expect(area[i]!).toBeGreaterThanOrEqual(area[i-1]!);
    }
    if(key==='east')expect(fill).toBeLessThanOrEqual(.051);
  }
});

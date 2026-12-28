import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ranges, reliefOf } from '../../../../src/engine/landform/mountains.ts';
import survey from '../../../../src/engine/landform/summits.json';
import { heights } from '../../../../src/engine/landform/index.ts';
import { defaultSave } from '../../../../src/save/types.ts';
import { realm } from '../../../../src/ui/realm.ts';
import { MountainChart, peakNote } from '../../../../src/ui/Mountains.tsx';
import { localSheet } from '../../../../src/ui/peak-survey.ts';
import { placeIndex } from '../../../../src/ui/place-index.ts';

test('千公尺以上依未取整的高程逐峰核對山名、地理誌舊稱與近看圖', async ()=>{
  const field=heights(), r=realm(), before=r.mistStep;
  const catalog=await Bun.file(new URL('./peak-names.md',import.meta.url)).text();
  const high=survey.filter(p=>field.elevation(p.at[0]!,p.at[1]!)>=1000);
  try{
    r.retreat(4);
    const peaks=placeIndex(defaultSave().progress,[]).filter(p=>p.kind==='山群');
    const names=new Set<string>();
    const chart=renderToStaticMarkup(createElement(MountainChart,{at:[465,375],level:1000}));
    for(const g of ranges)for(const [i,p] of g.peaks.entries()){
      const {altitude}=reliefOf(p);
      const [,,name,old,hint,alias]=g.points[i]!;
      if(altitude<1000)continue;
      expect(old,name).toBeTruthy();
      expect(hint,name).toBeTruthy();
      expect(names.has(name),name).toBeFalse();
      names.add(name);
      const found=peaks.filter(site=>site.name===name);
      expect(found).toHaveLength(1);
      const site=found[0]!;
      expect(site.id).toBe('peak:'+p.at.join());
      expect(site.at).toEqual(p.at);
      expect(site.keyword).toContain(g.name+'・'+old);
      if(alias)expect(site.keyword).toContain(alias);
      expect(site.note).toContain(hint!);
      expect(chart).toContain(g.name+'・'+name);
      expect(peakNote(p.at,1000)).toContain(name);
      expect(localSheet(p).name).toBe(name);
      expect(catalog).toContain('| '+[g.range,g.name,name,old,Math.round(altitude),p.at.join(', ')].join(' | ')+' |');
    }
    expect(names.size).toBe(high.length);
    expect(names.has('銀脊主峰')).toBeTrue();
    expect(names.has('冰斗北峰')).toBeTrue();
    expect(names.has('南嶺主峰')).toBeTrue();
  }finally{r.retreat(before);}
});

test('地理誌與山群圖同步隱藏霧後的山名',()=>{
  const r=realm(), before=r.mistStep;
  try{
    r.retreat(0);
    const byId=new Set(placeIndex(defaultSave().progress,[]).map(p=>p.id));
    const chart=renderToStaticMarkup(createElement(MountainChart,{at:[465,375],level:1000}));
    for(const g of ranges)for(const p of g.peaks){
      const visible=!r.fade(...p.at);
      expect(byId.has('peak:'+p.at.join())).toBe(visible);
      expect(chart.includes('<title>'+g.name+'・'+p.label+'</title>')).toBe(visible);
    }
  }finally{r.retreat(before);}
});

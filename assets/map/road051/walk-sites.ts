import type { Pt, Realm } from '../../../src/engine/realm.ts';
// 代號一經使用就保留。最後一段數字記最初測站的百公尺數，移位不改手札。
export type Halt={id:string;road:string;at:Pt;mark:Pt;key:string;h:number};
export const halts:readonly Halt[]=[
  {"id":"field-walk-mill-river-2-12","road":"mill-river-2","at":[619.7503,768.5814],"mark":[617.3331,768.1821],"key":"lily","h":34},
  {"id":"field-walk-mill-river-2-108","road":"mill-river-2","at":[613.2578,731.7383],"mark":[615.101,730.1242],"key":"reed","h":34},
  {"id":"field-walk-mill-river-2-218","road":"mill-river-2","at":[596.0643,693.1514],"mark":[593.6797,693.7139],"key":"reed","h":34},
  {"id":"field-walk-mines-237","road":"mines","at":[505.0598,575.1342],"mark":[504.1548,577.4109],"key":"reed","h":34},
  {"id":"field-walk-pass-west-205","road":"pass-west","at":[524.655,488.9836],"mark":[525.483,491.2894],"key":"fern","h":35},
  {"id":"field-walk-haul-road-2-93","road":"haul-road-2","at":[607.982,350.528],"mark":[605.6189,349.8813],"key":"reed","h":34},
  {"id":"field-walk-haul-road-2-285","road":"haul-road-2","at":[632.69,379.1],"mark":[635.1182,378.7743],"key":"rock-a","h":36},
  {"id":"field-walk-inn-east-120","road":"inn-east","at":[558.8335,775.9449],"mark":[558.0614,778.2701],"key":"lily","h":34},
  {"id":"field-walk-inn-east-216","road":"inn-east","at":[521.3137,770.5069],"mark":[521.3382,772.9567],"key":"rock-b","h":35},
  {"id":"field-walk-inn-west-1-293","road":"inn-west-1","at":[353.9767,703.7616],"mark":[351.7765,704.8393],"key":"rock-a","h":36},
  {"id":"field-walk-paper-library-174","road":"paper-library","at":[296.055,747.13],"mark":[294.3896,745.3331],"key":"rock-b","h":35},
  {"id":"field-walk-library-tower-187","road":"library-tower","at":[170.9519,836.8438],"mark":[169.1653,835.1673],"key":"fern","h":35},
  {"id":"field-walk-library-tower-255","road":"library-tower","at":[160.7561,861.5796],"mark":[158.8079,860.094],"key":"fern","h":35},
  {"id":"field-walk-tea-road-1-101","road":"tea-road-1","at":[653.5352,756.5],"mark":[653.5352,754.05],"key":"lily","h":34},
  {"id":"field-walk-tea-road-2a-83","road":"tea-road-2a","at":[719.3352,730.1842],"mark":[720.6078,732.2778],"key":"lily","h":34},
  {"id":"field-walk-tea-road-2b-12","road":"tea-road-2b","at":[749.8202,714.6237],"mark":[751.1755,716.6647],"key":"rock-a","h":36},
  {"id":"field-walk-cloud-road-4-12","road":"cloud-road-4","at":[861.9075,612.3913],"mark":[863.2655,614.4305],"key":"rock-a","h":36},
  {"id":"field-walk-pasture-cliff-215","road":"pasture-cliff","at":[964.9589,592.7567],"mark":[964.1094,590.4587],"key":"reed","h":34},
  {"id":"field-walk-cliff-star-2-77","road":"cliff-star-2","at":[1016.854,550.371],"mark":[1014.4281,550.0279],"key":"reed","h":34},
  {"id":"field-walk-post-road-46","road":"post-road","at":[645.1985,811.3391],"mark":[646.072,809.0501],"key":"reed","h":34},
  {"id":"field-walk-post-road-115","road":"post-road","at":[670.6967,821.9147],"mark":[671.6907,819.6754],"key":"reed","h":34},
  {"id":"field-walk-post-road-225","road":"post-road","at":[712.0149,836.9561],"mark":[712.5416,834.5634],"key":"reed","h":34},
  {"id":"field-walk-post-road-341","road":"post-road","at":[757.9621,840.7044],"mark":[757.9679,843.1544],"key":"lily","h":34},
  {"id":"field-walk-pass-bridge-122","road":"pass-bridge","at":[876.01,1046.93],"mark":[878.3868,1046.3358],"key":"reed","h":34},
  {"id":"field-walk-bridge-mill-85","road":"bridge-mill","at":[905.6784,1099.223],"mark":[903.5554,1100.446],"key":"reed","h":34},
  {"id":"field-walk-long-bend-107","road":"long-bend","at":[952.8356,1121.4324],"mark":[952.4726,1119.0094],"key":"reed","h":34},
  {"id":"field-walk-long-bend-203","road":"long-bend","at":[988.8143,1129.943],"mark":[988.5414,1132.3778],"key":"reed","h":34},
  {"id":"field-walk-long-bend-402","road":"long-bend","at":[966.81,1188.9857],"mark":[966.1948,1186.6142],"key":"rock-b","h":35},
  {"id":"field-walk-harbor-road-2-77","road":"harbor-road-2","at":[604.81,843.4],"mark":[607.1318,844.182],"key":"reed","h":34},
  {"id":"field-walk-harbor-road-3-11","road":"harbor-road-3","at":[602.048,876.9827],"mark":[604.4936,877.1299],"key":"reed","h":34},
  {"id":"field-walk-harbor-road-3-93","road":"harbor-road-3","at":[600.2603,909.5438],"mark":[602.6946,909.2662],"key":"rock-a","h":36},
  {"id":"field-walk-harbor-road-4-100","road":"harbor-road-4","at":[598.7295,998.3195],"mark":[596.2906,998.5524],"key":"lily","h":34},
  {"id":"field-walk-harbor-road-4-188","road":"harbor-road-4","at":[590.01,1030.8267],"mark":[587.5611,1030.7532],"key":"lily","h":34},
  {"id":"field-walk-harbor-road-4-276","road":"harbor-road-4","at":[592.6418,1065.5302],"mark":[595.0166,1066.1325],"key":"lily","h":34},
  {"id":"field-walk-apprentice-90","road":"apprentice","at":[646.5633,835.3267],"mark":[644.8205,837.0485],"key":"lily","h":34},
  {"id":"field-walk-foothill-97","road":"foothill","at":[552.119,676.7797],"mark":[554.2475,677.993],"key":"rock-b","h":35},
  {"id":"field-walk-foothill-193","road":"foothill","at":[525.6756,703.9037],"mark":[524.488,701.7608],"key":"fern","h":35},
  {"id":"field-walk-foothill-286","road":"foothill","at":[496.3673,725.2185],"mark":[494.2435,723.997],"key":"rock-a","h":36},
  {"id":"field-walk-inn-candle-103","road":"inn-candle","at":[451.2421,813.8067],"mark":[448.8932,813.1101],"key":"fern","h":35},
  {"id":"field-walk-inn-candle-194","road":"inn-candle","at":[448.925,849.69],"mark":[446.4751,849.711],"key":"tea","h":49},
  {"id":"field-walk-inn-candle-282","road":"inn-candle","at":[463.7136,880.7809],"mark":[465.8086,879.5106],"key":"fern","h":35},
  {"id":"field-walk-candle-market-170","road":"candle-market","at":[557.1635,954.1956],"mark":[556.5347,951.8277],"key":"rock-a","h":36},
  {"id":"field-walk-inn-mines-115","road":"inn-mines","at":[439.1131,729.1802],"mark":[436.6634,729.1459],"key":"fern","h":35},
  {"id":"field-walk-inn-mines-224","road":"inn-mines","at":[447.9227,687.1427],"mark":[450.3723,687.0975],"key":"fern","h":35},
  {"id":"field-walk-inn-mines-333","road":"inn-mines","at":[436.1655,645.8255],"mark":[438.6121,645.6975],"key":"tea","h":49},
  {"id":"field-walk-inn-mines-441","road":"inn-mines","at":[429.2388,605.1431],"mark":[426.9884,604.1745],"key":"reed","h":34},
  {"id":"field-walk-inn-mines-542","road":"inn-mines","at":[436.0284,566.2492],"mark":[438.256,567.2691],"key":"reed","h":34},
  {"id":"field-walk-fifth-road-1-40","road":"fifth-road-1","at":[465.9274,793.5324],"mark":[467.8373,791.9979],"key":"fern","h":35},
  {"id":"field-walk-fifth-road-1-104","road":"fifth-road-1","at":[486.2475,808.3567],"mark":[485.3588,810.6398],"key":"fern","h":35},
  {"id":"field-walk-fifth-road-1-215","road":"fifth-road-1","at":[526.09,827.6279],"mark":[527.0913,825.3918],"key":"reed","h":34},
  {"id":"field-walk-fifth-road-1-323","road":"fifth-road-1","at":[564.1124,848.3959],"mark":[562.7715,850.4464],"key":"lily","h":34},
  {"id":"field-walk-fifth-road-2-11","road":"fifth-road-2","at":[606.3645,873.9582],"mark":[607.1393,871.6339],"key":"reed","h":34},
  {"id":"field-walk-fifth-road-2-92","road":"fifth-road-2","at":[635.9638,886.9772],"mark":[634.8664,889.1677],"key":"reed","h":34},
  {"id":"field-walk-fifth-road-2-173","road":"fifth-road-2","at":[662.4426,905.2157],"mark":[661.1677,907.3078],"key":"reed","h":34},
  {"id":"field-walk-fifth-road-3-11","road":"fifth-road-3","at":[701.8072,929.176],"mark":[700.591,931.3029],"key":"lily","h":34},
  {"id":"field-walk-fifth-road-3-109","road":"fifth-road-3","at":[736.7033,946.8467],"mark":[735.5589,949.0129],"key":"reed","h":34},
  {"id":"field-walk-fifth-road-3-219","road":"fifth-road-3","at":[776.1753,966.0112],"mark":[775.1017,968.2135],"key":"reed","h":34},
  {"id":"field-walk-fifth-road-3-330","road":"fifth-road-3","at":[815.783,985.8142],"mark":[814.5015,987.9024],"key":"reed","h":34},
  {"id":"field-walk-fifth-road-3-416","road":"fifth-road-3","at":[846.447,1000.9913],"mark":[847.3738,998.7234],"key":"reed","h":34},
  {"id":"field-walk-candle-glass-118","road":"candle-glass","at":[462.6735,952.6261],"mark":[464.1678,954.5676],"key":"rock-a","h":36},
  {"id":"field-walk-candle-glass-226","road":"candle-glass","at":[429.118,979.015],"mark":[427.2788,977.3965],"key":"rock-a","h":36},
  {"id":"field-walk-candle-glass-335","road":"candle-glass","at":[398.3805,1008.3922],"mark":[399.8086,1010.383],"key":"reed","h":34},
  {"id":"field-walk-candle-glass-459","road":"candle-glass","at":[375.896,1051.496],"mark":[377.4205,1053.4139],"key":"reed","h":34},
  {"id":"field-walk-west-coast-1-322","road":"west-coast-1","at":[514.4071,1183.5317],"mark":[513.636,1181.2062],"key":"rock-a","h":36},
  {"id":"field-walk-west-coast-2-92","road":"west-coast-2","at":[470.0885,1240.9309],"mark":[468.4173,1239.1393],"key":"reed","h":34},
  {"id":"field-walk-west-coast-2-171","road":"west-coast-2","at":[441.4052,1247.5682],"mark":[440.05,1245.5272],"key":"reed","h":34},
  {"id":"field-walk-west-coast-2-520","road":"west-coast-2","at":[313.815,1260.1925],"mark":[314.2389,1257.7795],"key":"rock-a","h":36},
  {"id":"field-walk-west-coast-2-625","road":"west-coast-2","at":[282.8638,1245.7531],"mark":[285.0518,1244.6509],"key":"reed","h":34},
  {"id":"field-walk-coal-road-13","road":"coal-road","at":[747.7574,722.1161],"mark":[750.0751,721.3218],"key":"lily","h":34},
  {"id":"field-walk-coal-road-83","road":"coal-road","at":[751.6555,749.5605],"mark":[749.2074,749.4659],"key":"rock-a","h":36},
  {"id":"field-walk-coal-road-170","road":"coal-road","at":[761.2408,782.4464],"mark":[759.1136,783.6619],"key":"lily","h":34},
  {"id":"field-walk-coal-road-258","road":"coal-road","at":[785.292,807.5465],"mark":[786.7224,805.5574],"key":"reed","h":34},
  {"id":"field-walk-shore-1-14","road":"shore-1","at":[636.51,1123.68],"mark":[638.7268,1122.6368],"key":"rock-a","h":36},
  {"id":"field-walk-shore-1-77","road":"shore-1","at":[655.12,1140.03],"mark":[656.1713,1137.817],"key":"lily","h":34},
  {"id":"field-walk-shore-1-154","road":"shore-1","at":[683.9323,1137.5231],"mark":[684.7625,1135.218],"key":"rock-a","h":36},
  {"id":"field-walk-south-shore-4-11","road":"south-shore-4","at":[762.702,1155.7753],"mark":[764.6737,1154.3211],"key":"reed","h":34},
  {"id":"field-walk-south-shore-4-97","road":"south-shore-4","at":[788.7023,1178.2023],"mark":[790.4347,1176.4699],"key":"lily","h":34},
  {"id":"field-walk-south-shore-4-201","road":"south-shore-4","at":[823.12,1200.1988],"mark":[824.8184,1198.4329],"key":"lily","h":34},
  {"id":"field-walk-south-shore-4-300","road":"south-shore-4","at":[857.534,1209.386],"mark":[856.1599,1207.3576],"key":"rock-a","h":36},
  {"id":"field-walk-south-shore-4-401","road":"south-shore-4","at":[888.094,1188.5602],"mark":[888.8883,1186.2425],"key":"reed","h":34},
  {"id":"field-walk-south-shore-5-20","road":"south-shore-5","at":[932.135,1209.735],"mark":[931.3389,1212.0521],"key":"rock-b","h":35},
  {"id":"field-walk-south-shore-5-83","road":"south-shore-5","at":[953.1361,1223.4237],"mark":[951.7748,1225.4607],"key":"reed","h":34},
  {"id":"field-walk-dry-road-2-82","road":"dry-road-2","at":[677.4815,1089.1596],"mark":[678.3465,1091.4519],"key":"reed","h":34},
  {"id":"field-walk-dry-road-2-170","road":"dry-road-2","at":[711.3081,1080.0147],"mark":[711.36,1082.4641],"key":"lily","h":34},
  {"id":"field-walk-dry-road-2-340","road":"dry-road-2","at":[774.0331,1056.9031],"mark":[773.6912,1059.3291],"key":"lily","h":34},
  {"id":"field-walk-dry-road-2-428","road":"dry-road-2","at":[807.6349,1067.7228],"mark":[807.0204,1070.0945],"key":"reed","h":34},
  {"id":"field-walk-dry-road-2-516","road":"dry-road-2","at":[840.6671,1078.7539],"mark":[840.0404,1081.1224],"key":"rock-a","h":36},
  {"id":"field-walk-cloud-road-2-20","road":"cloud-road-2","at":[612.4109,626.9773],"mark":[612.275,629.4235],"key":"lily","h":34},
  {"id":"field-walk-cloud-road-2-101","road":"cloud-road-2","at":[644.6798,626.5143],"mark":[645.3529,628.8701],"key":"rock-b","h":35},
  {"id":"field-walk-cloud-road-2-215","road":"cloud-road-2","at":[689.5287,625.0191],"mark":[688.7948,622.6816],"key":"reed","h":34},
  {"id":"field-walk-cloud-road-2-316","road":"cloud-road-2","at":[729.3232,623.4026],"mark":[729.2298,625.8509],"key":"reed","h":34},
  {"id":"field-walk-cloud-road-2-416","road":"cloud-road-2","at":[767.8907,615.4236],"mark":[768.535,617.7874],"key":"reed","h":34},
  {"id":"field-walk-cloud-road-2-514","road":"cloud-road-2","at":[801.9467,616.613],"mark":[799.9449,618.0256],"key":"reed","h":34},
  {"id":"field-walk-cloud-road-2-576","road":"cloud-road-2","at":[820.33,630],"mark":[820.3548,627.5501],"key":"reed","h":34},
  {"id":"field-walk-pasture-ferry-102","road":"pasture-ferry","at":[854.735,653.96],"mark":[852.4499,654.8437],"key":"lily","h":34},
  {"id":"field-walk-pasture-ferry-197","road":"pasture-ferry","at":[869.6748,687.1848],"mark":[867.3106,686.542],"key":"tea","h":49},
  {"id":"field-walk-pasture-ferry-282","road":"pasture-ferry","at":[859.26,719.5],"mark":[856.8442,719.0919],"key":"reed","h":34},
  {"id":"field-walk-pasture-ferry-362","road":"pasture-ferry","at":[859.6333,750.6863],"mark":[857.1837,750.6454],"key":"fern","h":35},
  {"id":"field-walk-pasture-ferry-437","road":"pasture-ferry","at":[861.204,780.18],"mark":[858.9934,781.2362],"key":"rock-a","h":36},
  {"id":"field-walk-pasture-ferry-520","road":"pasture-ferry","at":[871.9133,810.5778],"mark":[869.4998,810.9987],"key":"rock-a","h":36},
  {"id":"field-walk-pasture-ferry-604","road":"pasture-ferry","at":[878.756,841.872],"mark":[876.4367,842.6615],"key":"reed","h":34},
  {"id":"field-walk-pasture-ferry-689","road":"pasture-ferry","at":[878.43,875],"mark":[876.0503,874.4174],"key":"lily","h":34},
  {"id":"field-walk-pasture-ferry-778","road":"pasture-ferry","at":[879.0781,907.9065],"mark":[881.436,907.2409],"key":"reed","h":34},
  {"id":"field-walk-gale-1-112","road":"gale-1","at":[690.6053,460.2165],"mark":[692.9267,459.4331],"key":"rock-a","h":36},
  {"id":"field-walk-gale-1-215","road":"gale-1","at":[726.04,472.64],"mark":[726.3748,470.213],"key":"rock-a","h":36},
  {"id":"field-walk-gale-1-316","road":"gale-1","at":[765.686,472.076],"mark":[765.4642,474.5159],"key":"rock-a","h":36},
  {"id":"field-walk-gale-1-418","road":"gale-1","at":[803.27,461.96],"mark":[801.5485,460.2167],"key":"rock-a","h":36},
  {"id":"field-walk-gale-2-13","road":"gale-2","at":[843.9117,473.435],"mark":[842.1933,475.1813],"key":"reed","h":34},
  {"id":"field-walk-gale-2-103","road":"gale-2","at":[873.0877,493.1844],"mark":[872.3198,495.511],"key":"reed","h":34},
  {"id":"field-walk-gale-2-215","road":"gale-2","at":[915.9,503.4033],"mark":[916.0753,500.9596],"key":"reed","h":34},
  {"id":"field-walk-gale-2-338","road":"gale-2","at":[960.2791,523.6827],"mark":[961.6381,521.6442],"key":"reed","h":34},
  {"id":"field-walk-gale-2-444","road":"gale-2","at":[988.475,554.7147],"mark":[986.4358,556.0727],"key":"reed","h":34},
  {"id":"field-walk-north-path-12","road":"north-path","at":[605.9775,622.6275],"mark":[603.636,621.9064],"key":"reed","h":34},
  {"id":"field-walk-north-path-100","road":"north-path","at":[617.3288,589.4941],"mark":[619.5724,590.4784],"key":"lily","h":34},
  {"id":"field-walk-north-path-209","road":"north-path","at":[634.3843,549.2143],"mark":[631.9534,548.9089],"key":"reed","h":34},
  {"id":"field-walk-north-path-317","road":"north-path","at":[627.7612,507.2646],"mark":[630.0862,506.4918],"key":"lily","h":34},
  {"id":"field-walk-scale-north-102","road":"scale-north","at":[612.284,418.026],"mark":[614.2302,416.5377],"key":"rock-b","h":35},
];

const cell=(x:number,y:number)=>Math.floor(y/10)*1024+Math.floor(x/10);
export function walking(r:Realm,roads?:ReadonlySet<string>){
  const stops=halts.filter(({road,at:[x,y],mark:[u,v]})=>{
    if(roads&&!roads.has(road)||r.fade(x,y)||r.fade(u,v)||r.verge(u,v)<1||!r.dryLand(u,v,.8))return false;
    // 舊王國的近鄰道路有時剛好經過物件旁。須貼在路心才開放。
    if(!(roads?.has(road)&&road==='pasture-ferry')&&!r.roads.near(x,y,.08)&&!r.trails.near(x,y,.08))return false;
    for(let i=0;i<=10;i++)if(!['.','t','='].includes(r.ground(x+(u-x)*i/10,y+(v-y)*i/10)))return false;
    return true;
  });
  const buckets=new Map<number,Halt[]>();
  for(const s of stops){
    const keys=new Set<number>();
    for(const [x,y] of [s.at,s.mark])for(const a of [x-1.5,x+1.5])for(const b of [y-1.5,y+1.5])keys.add(cell(a,b));
    for(const k of keys){
      if(!buckets.has(k))buckets.set(k,[]);
      buckets.get(k)!.push(s);
    }
  }
  function find(x:number,y:number){
    const near=buckets.get(cell(x,y));
    if(near)for(const p of near){
      if(Math.hypot(p.at[0]-x,p.at[1]-y)<1.4||Math.hypot(p.mark[0]-x,p.mark[1]-y)<1.5)return p.id;
    }
  }
  return {stops,find};
}

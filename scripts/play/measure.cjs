// 只在開發者的試玩程序執行。網址只保留相對檔名，不收錄網址參數、畫面或存檔。
const fs = require('node:fs');
const path = require('node:path');
function fileOf(raw) {
  const url = new URL(raw);
  if (!/^https?:$/.test(url.protocol)) return null;
  const key = url.pathname.match(/(?:^|\/)(img\/.*|packs\/.*|[^/]+\.(?:webp|png|jpe?g|avif|woff2|mp3))$/i);
  return key?.[1] ?? null;
}
function report(folder, config) {
  const rows = [];
  const seen = new Map();
  fs.mkdirSync(folder,{recursive:true});
  const start = (name) => {
    const row = {name, files:0, repeats:0, failed:[], cancelled:0, readyMs:null, longFrames:null, worstFrameMs:null, longestTaskMs:null, peakMiB:null, blackMs:null, ok:null};
    rows.push(row);
    return row;
  };
  let active = start('開啟網頁與讀檔前');
  const inFlight = new Map();
  function request(r) {
    const file = fileOf(r.url());
    if (!file) return;
    active.files++;
    if (seen.has(file)) active.repeats++;
    seen.set(file,(seen.get(file)||0)+1);
    inFlight.set(r,{file,row:active});
  }
  function finish(r,status) {
    const info = inFlight.get(r);
    if (!info) return;
    inFlight.delete(r);
    if (status==='net::ERR_ABORTED') { info.row.cancelled++; return; }
    if (typeof status==='number' && status<400) return;
    info.row.failed.push({file:info.file,status});
  }
  const save = (complete=false) => {
    const failed=rows.flatMap(r=>r.failed);
    const result={complete,config,pending:inFlight.size,failures:failed.length,rows};
    fs.writeFileSync(path.join(folder,'play.json'),JSON.stringify(result,null,2));
    const show=v=>v??'—';
    const body=rows.map(r=>[r.name,r.files,r.repeats,r.cancelled,r.failed.length,show(r.readyMs),r.readyMs===null?'—':config.readyLimit? (r.readyMs>config.readyLimit?'超標':'通過'):'未設',show(r.longFrames),show(r.worstFrameMs),show(r.longestTaskMs),show(r.blackMs),show(r.peakMiB),r.failed.length?'載入失敗':r.ok===null?'未量':r.ok?'三項通過':'超標']);
    fs.writeFileSync(path.join(folder,'play.md'),[
      '# 試玩紀錄', '', '390 × 844，像素比 '+config.dpr+'，CPU 降速 '+config.slow+' 倍。'+(config.readyLimit?'可操作上限 '+config.readyLimit+' ms。':'未設定可操作時間上限。')+(complete?'走完全部步驟。':'試玩未完成。')+'尚有 '+inFlight.size+' 筆未完成請求。',
      '', '|階段|素材請求|重複網址|取消|失敗|可操作 ms|等候|長幀數|最長幀 ms|最長工作 ms|全黑 ms|貼圖估計峰值 MiB|工作／全黑／貼圖|',
      '|---|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---|',...body.map(items=>'|'+items.join('|')+'|'),
      '', '請求按發起階段統計，含圖片、字型、音訊與資料包。重複網址可能命中快取。取消另列。只計瀏覽器可觀察到的請求與 HTTP 錯誤，圖包內缺圖和解碼失敗須另驗。長幀與長工作分開量測，門檻為 50 ms。破折號代表未量測。總等候時間包含自動操作與載入，和單次工作上限分開判斷。',
      ...failed.map(f=>'- '+f.file+'（'+f.status+'）'), '',
    ].join('\n'));
    return failed.length;
  };
  return {
    attach(p) {
      p.on('request',request);
      p.on('response',r=>{const i=inFlight.get(r.request());if(i)i.status=r.status();});
      p.on('requestfinished',r=>finish(r,inFlight.get(r)?.status??'缺回應'));
      p.on('requestfailed',r=>finish(r,r.failure()?.errorText||'網路錯誤'));
    },
    begin(name) { active=start(name);save(); },
    end(values) { Object.assign(active,values);save(); },
    close:save,
  };
}
module.exports={report,fileOf};

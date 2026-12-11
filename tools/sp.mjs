import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9901;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/sp','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<60;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();const errs=[];
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}
 if(m.method==='Runtime.exceptionThrown')errs.push((((m.params.exceptionDetails.exception)||{}).description||'').split('\n')[0]);};
await new Promise(r=>ws.onopen=r);
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:1600,deviceScaleFactor:2,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
for(const [h,label] of [['#/school/SCH01','[学校]'],['#/major/M02','[专业]'],['#/school/SCH10','[学校2]'],['#/major/M05','[专业2]']]){
  errs.length=0;
  await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html'+h});await sleep(2000);
  console.log(label, h, '|', await ev(`document.querySelector('.card h2')?.innerText`), '|',
    await ev(`JSON.stringify([...document.querySelectorAll('.sec h3')].map(x=>x.innerText.replace(/\\n/g,' ')))`),
    '| err:', errs.length?errs[0]:'ok');
}
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html#/school/SCH01'});await sleep(2200);
const r=await send('Page.captureScreenshot',{format:'png'});
if(r.result&&r.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/sp1.png',Buffer.from(r.result.data,'base64'));
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html#/major/M02'});await sleep(2200);
const r2=await send('Page.captureScreenshot',{format:'png'});
if(r2.result&&r2.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/sp2.png',Buffer.from(r2.result.data,'base64'));
ws.close();proc.kill();process.exit(0);

import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=10560;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/three','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<80;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();const errs=[];
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}
 if(m.method==='Runtime.exceptionThrown')errs.push((((m.params.exceptionDetails.exception)||{}).description||'').split('\n')[0]);};
await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=()=>rej(new Error('ws'));setTimeout(()=>rej(new Error('t')),9000);});
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:3,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
const pages=[['#/space/S01','student'],['#/teacher/T02','teacher'],['#/resume/S01','resume']];
for(const [h,n] of pages){
  errs.length=0;
  await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+h});await sleep(2400);
  console.log('【'+n+'】标题:', await ev(`document.querySelector('.hd__t, header .t, .hd b')?.innerText || document.title.split('·')[0]`));
  console.log('  头部行:', await ev(`(()=>{const h=document.querySelector('.me-hd__n')||document.querySelector('.g1');
    return JSON.stringify([...h.children].map(c=>c.innerText.replace(/\\n/g,' ')).filter(Boolean));})()`));
  console.log('  学校专业行:', await ev(`document.querySelector('.cv-org')?.innerText.replace(/\\n/g,' ') || '(无)'`));
  console.log('  评价单行:', await ev(`(()=>{const e=document.querySelector('.me-hd__one,.cv-one');if(!e)return '无';
    const r=document.createRange();r.selectNodeContents(e);return '行数'+r.getClientRects().length+' 溢出'+(e.scrollWidth>e.clientWidth)})()`));
  console.log('  err:', errs.length?errs[0]:'ok');
  const a=await send('Page.captureScreenshot',{format:'png'});
  if(a.result&&a.result.data) fs.writeFileSync(`C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/${n}.png`,Buffer.from(a.result.data,'base64'));
}
ws.close();proc.kill();process.exit(0);

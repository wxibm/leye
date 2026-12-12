import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=10360;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/mg2','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<80;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();const errs=[];
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}
 if(m.method==='Runtime.exceptionThrown')errs.push((((m.params.exceptionDetails.exception)||{}).description||'').split('\n')[0]);};
await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=()=>rej(new Error('ws'));setTimeout(()=>rej(new Error('t')),9000);});
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
const pages=[['#/me','我的'],['#/me/progress','能力画像'],['#/me/applications','投递'],['#/jobs','岗位'],['#/major/M02','专业'],['#/work/W01/detail','成果详情']];
for(const [h,n] of pages){
  errs.length=0;
  await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+h});await sleep(2200);
  console.log(n.padEnd(5), await ev(`(()=>{
    const cs=[...document.querySelectorAll('.card')].slice(0,3).map(c=>{const r=c.getBoundingClientRect();const s=getComputedStyle(c);
      return Math.round(r.left)+'/'+Math.round(window.innerWidth-r.right)+' pad'+s.padding.replace(/ /g,'_');});
    const sec=document.querySelector('.sec');
    return JSON.stringify({卡:cs,sec:sec?getComputedStyle(sec).padding:'无'});
  })()`), '| err:', errs.length?errs[0]:'ok');
}
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/me'});await sleep(2200);
const r=await send('Page.captureScreenshot',{format:'png'});
if(r.result&&r.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/mg2.png',Buffer.from(r.result.data,'base64'));
ws.close();proc.kill();process.exit(0);

import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9880;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/cp','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<60;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();const errs=[];
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}
 if(m.method==='Runtime.exceptionThrown')errs.push((((m.params.exceptionDetails.exception)||{}).description||'').split('\n')[0]);};
await new Promise(r=>ws.onopen=r);
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:1500,deviceScaleFactor:3,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html#/course/C104'});await sleep(3000);
console.log('合作企业数:', await ev(`document.querySelectorAll('.co-row').length`));
console.log('企业链接:', await ev(`JSON.stringify([...document.querySelectorAll('.co-row')].map(x=>x.getAttribute('href')))`));
console.log('企业名:', await ev(`JSON.stringify([...document.querySelectorAll('.co-row__b b')].map(x=>x.textContent))`));
console.log('教师链接数:', await ev(`document.querySelectorAll('.cw-tch--link').length`));
console.log('教师链接样例:', await ev(`JSON.stringify([...document.querySelectorAll('.cw-tch--link')].slice(0,3).map(x=>x.textContent+'→'+x.getAttribute('href')))`));
console.log('errs:', JSON.stringify([...new Set(errs)].slice(0,2)));
const r=await send('Page.captureScreenshot',{format:'png',fullPage:true});
if(r.result&&r.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/cp1.png',Buffer.from(r.result.data,'base64'));
// 点企业验证
await ev(`document.querySelector('.co-row').click()`);await sleep(1800);
console.log('跳转后URL:', await ev(`location.hash`));
console.log('企业页标题:', await ev(`document.querySelector('h1, .hd__t, .co__name')?.innerText || document.querySelector('main')?.innerText.slice(0,40)`));
ws.close();proc.kill();process.exit(0);

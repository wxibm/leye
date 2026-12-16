import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=10540;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/t1','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<80;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();const errs=[];
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}
 if(m.method==='Runtime.exceptionThrown')errs.push((((m.params.exceptionDetails.exception)||{}).description||'').split('\n')[0]);};
await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=()=>rej(new Error('ws'));setTimeout(()=>rej(new Error('t')),9000);});
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:1200,deviceScaleFactor:3,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
// 教师页
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/teacher/T02'});await sleep(2500);
console.log('表头:', await ev(`document.querySelector('.gt-hd')?.innerText.replace(/\\n/g,' | ')`));
console.log('首行:', await ev(`document.querySelector('.gt-row:not(.gt-hd)')?.innerText.replace(/\\n/g,' | ')`));
console.log('有状态行:', await ev(`document.querySelectorAll('.gt-stw').length`));
const a=await send('Page.captureScreenshot',{format:'png'});
if(a.result&&a.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/tch.png',Buffer.from(a.result.data,'base64'));
// 成果详情
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/work/W01/detail'});await sleep(2300);
console.log('三排字号:', await ev(`JSON.stringify([...document.querySelectorAll('.wd__hd .wd__line')].map(e=>getComputedStyle(e).fontSize))`));
console.log('三排内容:', await ev(`JSON.stringify([...document.querySelectorAll('.wd__hd .wd__line')].map(e=>e.innerText.replace(/\\n/g,' ')))`));
console.log('errs:', JSON.stringify([...new Set(errs)].slice(0,2)));
const b=await send('Page.captureScreenshot',{format:'png'});
if(b.result&&b.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/wdd.png',Buffer.from(b.result.data,'base64'));
ws.close();proc.kill();process.exit(0);

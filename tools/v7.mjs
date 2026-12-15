import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=10470;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/v7','about:blank'],{stdio:'ignore'});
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
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/rank'});await sleep(2800);
console.log('榜单行:', await ev(`JSON.stringify([...document.querySelectorAll('.rk--ava')].slice(0,1).map(e=>[...e.querySelectorAll('.rk__bd > div')].map(d=>d.innerText.replace(/\\n/g,' / '))))`));
console.log('对齐检测:', await ev(`(()=>{const r=document.querySelector('.rk--ava');const n=r.querySelector('.rk__n').getBoundingClientRect();const s=r.querySelector('.rk__sub').getBoundingClientRect();return '姓名右'+Math.round(n.right)+' 学校左'+Math.round(s.left)})()`));
const a=await send('Page.captureScreenshot',{format:'png'});
if(a.result&&a.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/r7.png',Buffer.from(a.result.data,'base64'));
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/jobs'});await sleep(2500);
console.log('岗位卡:', await ev(`(()=>{const j=document.querySelector('.job');return JSON.stringify({
 岗位:j.querySelector('.job__n')?.innerText.replace(/\\n/g,' '),
 企业:j.querySelector('.job__co--co')?.innerText,
 资质:(j.querySelector('.job__honors')?.innerText||'').replace(/\\n/g,'/')})})()`));
const b=await send('Page.captureScreenshot',{format:'png'});
if(b.result&&b.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/j7.png',Buffer.from(b.result.data,'base64'));
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/me'});await sleep(2400);
console.log('总达成度行:', await ev(`document.querySelector('.me-tbl tbody tr.sum')?.innerText.replace(/\\n/g,' | ')`));
console.log('errs:', JSON.stringify([...new Set(errs)].slice(0,2)));
ws.close();proc.kill();process.exit(0);

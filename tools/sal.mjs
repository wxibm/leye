import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=10380;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/sal','about:blank'],{stdio:'ignore'});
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
// 简历第三行
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/resume/S01'});await sleep(2100);
console.log('第三行:', await ev(`document.querySelector('.cv-line3')?.innerText.replace(/\\n/g,' ')`));
console.log('字号:', await ev(`(()=>{const l=document.querySelector('.cv-line2');const r=document.querySelector('.cv-line3');return '第二行'+getComputedStyle(l).fontSize+' 第三行'+getComputedStyle(r).fontSize})()`));
console.log('含圆点:', await ev(`document.querySelectorAll('.cv-line3 .sep').length`));
console.log('溢出:', await ev(`(()=>{const e=document.querySelector('.cv-line3');return e.scrollWidth>e.clientWidth})()`));
// 我的页
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/me'});await sleep(2100);
console.log('我的-薪资行:', await ev(`document.querySelector('#valSalary')?.innerText`));
console.log('点击打开面板:', await ev(`(()=>{document.querySelector('#pickSalary')?.click();return document.querySelectorAll('.pickitem').length})()`));
await sleep(900);
console.log('面板选项:', await ev(`JSON.stringify([...document.querySelectorAll('.pickitem')].map(b=>b.innerText.trim()))`));
await ev(`[...document.querySelectorAll('.pickitem')].find(b=>b.dataset.v==='15000')?.click()`);await sleep(700);
console.log('选15K后:', await ev(`document.querySelector('#valSalary')?.innerText`));
console.log('errs:', JSON.stringify([...new Set(errs)].slice(0,2)));
const r=await send('Page.captureScreenshot',{format:'png'});
if(r.result&&r.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/sal1.png',Buffer.from(r.result.data,'base64'));
ws.close();proc.kill();process.exit(0);

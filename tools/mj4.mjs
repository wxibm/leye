import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=10210;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/mj4','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<80;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();const errs=[];
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}
 if(m.method==='Runtime.exceptionThrown')errs.push((((m.params.exceptionDetails.exception)||{}).description||'').split('\n')[0]);};
await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=()=>rej(new Error('ws'));setTimeout(()=>rej(new Error('t')),9000);});
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:1600,deviceScaleFactor:3,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html#/major/M02'});await sleep(2400);
console.log('区块:', await ev(`JSON.stringify([...document.querySelectorAll('.sec h3')].map(x=>x.innerText.replace(/\\n/g,' ')))`));
console.log('课程行:', await ev(`document.querySelectorAll('.cls-row').length`),'| 示例:', await ev(`document.querySelector('.cls-row')?.innerText.replace(/\\n/g,' | ')`));
console.log('成果学期组:', await ev(`document.querySelectorAll('.msec').length`),'| 展开:', await ev(`document.querySelectorAll('.msec.on').length`));
console.log('成果行:', await ev(`document.querySelectorAll('.mg-row').length`),'| 示例:', await ev(`document.querySelector('.mg-row')?.innerText.replace(/\\n/g,' | ')`));
console.log('有表头?', await ev(`!!document.querySelector('.cw-th')`));
console.log('薪资居中:', await ev(`(()=>{const r=document.querySelector('.role').getBoundingClientRect();const s=document.querySelector('.role__s').getBoundingClientRect();return '上'+Math.round(s.top-r.top)+' 下'+Math.round(r.bottom-s.bottom)})()`));
// 折叠测试
await ev(`document.querySelectorAll('.msec__hd')[1].click()`);await sleep(500);
console.log('展开2组后可见行:', await ev(`[...document.querySelectorAll('.mg-row')].filter(r=>r.getBoundingClientRect().height>0).length`));
console.log('errs:', JSON.stringify([...new Set(errs)].slice(0,2)));
const r=await send('Page.captureScreenshot',{format:'png',fullPage:true});
if(r.result&&r.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/mj4.png',Buffer.from(r.result.data,'base64'));
ws.close();proc.kill();process.exit(0);

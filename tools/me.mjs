import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9808;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/me','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<60;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();const errs=[];
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}
 if(m.method==='Runtime.exceptionThrown')errs.push((((m.params.exceptionDetails.exception)||{}).description||'').split('\n')[0]);};
await new Promise(r=>ws.onopen=r);
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:3,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html#/me'});await sleep(3200);
console.log('双卡数量:', await ev(`document.querySelectorAll('.me-duo__i').length`),'(应2)');
console.log('卡片内容:', await ev(`JSON.stringify([...document.querySelectorAll('.me-duo__i')].map(x=>x.innerText.replace(/\\n/g,' / ')))`));
console.log('左右排列:', await ev(`(()=>{const a=[...document.querySelectorAll('.me-duo__i')];const r0=a[0].getBoundingClientRect(),r1=a[1].getBoundingClientRect();return '同排='+(Math.abs(r0.top-r1.top)<2)+' 左x='+Math.round(r0.left)+' 右x='+Math.round(r1.left)})()`));
console.log('列表残留能力画像:', await ev(`[...document.querySelectorAll('.cell__b b')].some(x=>x.textContent==='能力画像')`),'(应false)');
console.log('列表项:', await ev(`JSON.stringify([...document.querySelectorAll('.cell__b b')].map(x=>x.textContent))`));
console.log('errs:', JSON.stringify([...new Set(errs)].slice(0,2)));
const r=await send('Page.captureScreenshot',{format:'png'});
if(r.result&&r.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/me1.png',Buffer.from(r.result.data,'base64'));
ws.close();proc.kill();process.exit(0);

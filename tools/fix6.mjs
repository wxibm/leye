import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=10450;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/fix6','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<80;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();const errs=[];
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}
 if(m.method==='Runtime.exceptionThrown')errs.push((((m.params.exceptionDetails.exception)||{}).description||'').split('\n')[0]);};
await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=()=>rej(new Error('ws'));setTimeout(()=>rej(new Error('t')),9000);});
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:1300,deviceScaleFactor:3,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
const shots=[];
// 岗位
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/jobs'});await sleep(2300);
console.log('岗位卡三排:', await ev(`JSON.stringify([...document.querySelectorAll('.job')[0].querySelectorAll('.job__n,.job__co')].map(e=>e.innerText.replace(/\\n/g,' / ')))`));
console.log('含城市?', await ev(`document.querySelector('.job')?.innerText.includes('杭州')`));
console.log('荣誉数:', await ev(`document.querySelectorAll('.job .honor').length`));
shots.push(['jobs','http://127.0.0.1:8899/index.html#/jobs']);
// 简历
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/resume/S01'});await sleep(2200);
console.log('简历副行:', await ev(`document.querySelector('.cv-p__sub')?.innerText.replace(/\\n/g,' ')`));
console.log('副行圆点margin:', await ev(`(()=>{const s=document.querySelector('.cv-p__sub .sep');return s?getComputedStyle(s).marginLeft:'无'})()`));
// 我的
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/me'});await sleep(2300);
console.log('总达成度行:', await ev(`document.querySelector('.me-tbl tbody tr.sum')?.innerText.replace(/\\n/g,' | ')`));
// 成果详情
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/work/W01/detail'});await sleep(2200);
console.log('详情三排:', await ev(`JSON.stringify([...document.querySelectorAll('.wd__hd .wd__line')].map(e=>e.innerText.replace(/\\n/g,' ')))`));
console.log('详情含圆点:', await ev(`document.querySelectorAll('.wd__hd .sep').length`));
// 榜单
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/rank'});await sleep(2500);
console.log('榜单行:', await ev(`JSON.stringify([...document.querySelectorAll('.rk--ava')].slice(0,1).map(e=>e.innerText.replace(/\\n/g,' / ')))`));
console.log('头像数:', await ev(`document.querySelectorAll('.rk__av').length`));
console.log('errs:', JSON.stringify([...new Set(errs)].slice(0,2)));
for(const [name,url] of shots.slice(0,1)){
  await send('Page.navigate',{url});await sleep(2000);
  const r=await send('Page.captureScreenshot',{format:'png'});
  if(r.result&&r.result.data) fs.writeFileSync(`C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/${name}.png`,Buffer.from(r.result.data,'base64'));
}
const r2=await send('Page.captureScreenshot',{format:'png'});
if(r2.result&&r2.result.data) fs.writeFileSync('C:/Users/TJ/WorkBuddy/2026-12-05-10-11-47/tools/rank.png',Buffer.from(r2.result.data,'base64'));
ws.close();proc.kill();process.exit(0);

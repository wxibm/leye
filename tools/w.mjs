import { spawn } from 'node:child_process';
import http from 'node:http';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=10600;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/w','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<80;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}};
await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=()=>rej(new Error('ws'));setTimeout(()=>rej(new Error('t')),9000);});
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:800,deviceScaleFactor:2,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/space/S01'});await sleep(2400);
console.log(await ev(`(()=>{const top=document.querySelector('.me-hd__top');
 const n=document.querySelector('.me-hd__n');
 const one=document.querySelector('.me-hd__one');
 const btn=document.querySelector('#fbtn');
 return JSON.stringify({屏宽:innerWidth, top宽:Math.round(top.getBoundingClientRect().width),
   n宽:Math.round(n.getBoundingClientRect().width), 评价可视宽:Math.round(one.clientWidth),
   评价内容宽:Math.round(one.scrollWidth), 按钮宽:Math.round(btn.getBoundingClientRect().width),
   头像宽:Math.round(top.querySelector('img').getBoundingClientRect().width)});})()`));
console.log('注入长文本后:', await ev(`(()=>{const e=document.querySelector('.me-hd__one');
 e.textContent='逻辑清晰且工程习惯扎实，对性能优化有自己的方法论';
 const cs=getComputedStyle(e);
 return JSON.stringify({可视:Math.round(e.clientWidth), 内容:Math.round(e.scrollWidth),
  高:Math.round(e.getBoundingClientRect().height), 溢出:e.scrollWidth>e.clientWidth,
  行高:cs.lineHeight, display:cs.display, nowrap:cs.whiteSpace, ellipsis:cs.textOverflow});})()`));
ws.close();proc.kill();process.exit(0);

import { spawn } from 'node:child_process';
import http from 'node:http';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9881;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/dbg','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<60;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}};
await new Promise(r=>ws.onopen=r);
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:1500,deviceScaleFactor:2,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html#/course/C104'});await sleep(3000);
console.log('cw-sub HTML:', await ev(`document.querySelector('.cw-sub')?.innerHTML`));
console.log('教师对象:', await ev(`(()=>{const w=IDXWORK();return 'x'})()`).catch(()=>'skip'));
console.log('页面里IDX.teacher样本:', await ev(`JSON.stringify(Object.entries(window.IDX?.teacher||{}).slice(0,2))`));
ws.close();proc.kill();process.exit(0);

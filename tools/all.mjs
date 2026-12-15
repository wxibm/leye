import { spawn } from 'node:child_process';
import http from 'node:http';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=10530;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/all','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<80;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}};
await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=()=>rej(new Error('ws'));setTimeout(()=>rej(new Error('t')),9000);});
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:1200,deviceScaleFactor:2,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/rank'});await sleep(3000);
console.log(await ev(`(()=>{const rows=[...document.querySelectorAll('.rk--ava')];
 const txt=(el)=>{const g=document.createRange();g.selectNodeContents(el);const rc=g.getBoundingClientRect();return {l:Math.round(rc.left),r:Math.round(rc.right),t:Math.round(rc.top),b:Math.round(rc.bottom)};};
 return JSON.stringify(rows.slice(0,8).map(r=>{
  const n=txt(r.querySelector('.rk__n')), s=txt(r.querySelector('.rk__sub')), st=txt(r.querySelector('.rk__stc')), w=txt(r.querySelector('.rk__st'));
  const el=r.querySelector('.rk__stc');
  return {名:r.querySelector('.rk__n').innerText, 状态HTML:el.innerHTML.length, 状态类:el.className,
    名宽:n.r-n.l, 名右到校左:s.l-n.r, 状右到果左:(st.r?w.l-st.r:'无状态'), 名底到状顶:st.t-n.b, 状态矩形:[st.l,st.r,st.t]};
 }));})()`));
ws.close();proc.kill();process.exit(0);

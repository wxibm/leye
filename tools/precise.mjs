import { spawn } from 'node:child_process';
import http from 'node:http';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=10520;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/precise','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<80;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}};
await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=()=>rej(new Error('ws'));setTimeout(()=>rej(new Error('t')),9000);});
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:2,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+'#/rank'});await sleep(3000);
console.log(await ev(`(()=>{
 const r=document.querySelector('.rk--ava');
 const bd=r.querySelector('.rk__2c');
 const n=r.querySelector('.rk__n'), sub=r.querySelector('.rk__sub'), stc=r.querySelector('.rk__stc'), st=r.querySelector('.rk__st');
 // 用 Range 精确量文字实际边界
 const txt=(el)=>{const g=document.createRange();g.selectNodeContents(el);const rc=g.getBoundingClientRect();return {l:Math.round(rc.left),r:Math.round(rc.right),t:Math.round(rc.top),b:Math.round(rc.bottom)};};
 const N=txt(n), S=txt(sub), SC=txt(stc), W=txt(st);
 return JSON.stringify({
  bd字号:getComputedStyle(bd).fontSize,
  列宽:getComputedStyle(bd).gridTemplateColumns,
  列间距:getComputedStyle(bd).columnGap,
  行间距:getComputedStyle(bd).rowGap,
  姓名文字:[N.l,N.r], 姓名宽:N.r-N.l,
  学校文字左:S.l,
  '姓名右→学校左':S.l-N.r,
  姓名底:N.b, 状态顶:SC.t,
  '姓名底→状态顶':SC.t-N.b,
  状态文字:[SC.l,SC.r],
  成果文字左:W.l
 });})()`));
ws.close();proc.kill();process.exit(0);

import { spawn } from 'node:child_process';
import http from 'node:http';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=10350;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/mg','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<80;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}};
await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=()=>rej(new Error('ws'));setTimeout(()=>rej(new Error('t')),9000);});
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result&&r.result.result?r.result.result.value:null;};
const pages=[['#/me','我的'],['#/me/progress','能力画像'],['#/me/applications','我的投递'],['#/jobs','岗位'],['#/messages','消息'],['#/major/M02','专业简介']];
for(const [h,n] of pages){
  await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html?v='+Date.now()+h});await sleep(2100);
  console.log('【'+n+'】', await ev(`(()=>{
    const cards=[...document.querySelectorAll('.card')].slice(0,3);
    const out=cards.map(c=>{
      const cs=getComputedStyle(c);
      const r=c.getBoundingClientRect();
      // 左右外边距：相对视口
      return {左:Math.round(r.left),右:Math.round(window.innerWidth-r.right),
        padding:cs.padding, 高:Math.round(r.height)};
    });
    const sec=document.querySelector('.sec');
    return JSON.stringify({卡片:out, 区块头padding:sec?getComputedStyle(sec).padding:'无'});
  })()`));
}
ws.close();proc.kill();process.exit(0);

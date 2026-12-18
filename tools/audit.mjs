import { spawn } from 'node:child_process';
import http from 'node:http';
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9880;
const proc=spawn(CH,['--headless=new','--disable-gpu',`--remote-debugging-port=${PORT}`,'--user-data-dir=C:/tmp/au','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getWs(){for(let i=0;i<60;i++){try{const j=await new Promise((res,rej)=>{http.get(`http://127.0.0.1:${PORT}/json/list`,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)});const p=j.find(t=>t.type==='page');if(p)return p.webSocketDebuggerUrl;}catch(e){}await sleep(300);}throw 0;}
const ws=new WebSocket(await getWs());let id=0;const pend=new Map();let errs=[];
ws.onmessage=ev=>{const m=JSON.parse(ev.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);}
 if(m.method==='Runtime.exceptionThrown')errs.push((((m.params.exceptionDetails.exception)||{}).description||m.params.exceptionDetails.text||'').split('\n')[0]);};
await new Promise(r=>ws.onopen=r);
const send=(m,p={})=>new Promise(res=>{const i=++id;pend.set(i,res);ws.send(JSON.stringify({id:i,method:m,params:p}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true});return r.result.result.value;};
const routes=['','me','me/favs','me/follow','me/intent','me/major','me/progress','me/works','notifications','publish','rank','search','settings','space/S01','teacher/T01','resume/S01','jobs','job/JOB01','work/W01','work/W01/detail','company/COM01','policy/0','school/SCH01','school/SCH01/majors','school/SCH01/teachers','major/M02','course/C02'];
const bad=[];
for(const h of routes){
  errs=[];
  await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html#'+h});await sleep(1400);
  const len=await ev(`(document.querySelector('.main')||document.body).innerText.length`);
  const ov=await ev(`(()=>{
    if(document.body.scrollWidth>window.innerWidth+1) return 99;
    return [...document.querySelectorAll('body *')].filter(e=>{
      const r=e.getBoundingClientRect();
      if(r.width<=window.innerWidth+8) return false;
      let p=e.parentElement;
      while(p){const ox=getComputedStyle(p).overflowX;if(ox==='auto'||ox==='scroll')return false;p=p.parentElement;}
      return true;
    }).length;
  })()`);
  if(errs.length||len<40||ov>3) bad.push({r:h||'(home)',e:[...new Set(errs)].slice(0,1),len,ov});
}
console.log(JSON.stringify({total:routes.length,ok:routes.length-bad.length,bad},null,1));
ws.close();proc.kill();process.exit(0);

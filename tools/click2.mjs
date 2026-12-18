import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 10502;
const hash = process.argv[2] || '#/';
const out = process.argv[3] || 'C:/tmp/s.png';
const full = false;
const proc = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--user-data-dir=C:/tmp/shot2', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getWs() {
  for (let i = 0; i < 80; i++) {
    try {
      const j = await new Promise((res, rej) => {
        http.get(`http://127.0.0.1:${PORT}/json/list`, (r) => { let d = ''; r.on('data', (c) => d += c); r.on('end', () => res(JSON.parse(d))); }).on('error', rej);
      });
      const p = j.find((t) => t.type === 'page');
      if (p) return p.webSocketDebuggerUrl;
    } catch (e) {}
    await sleep(300);
  }
  throw 0;
}
const ws = new WebSocket(await getWs());
let id = 0; const pend = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('ws')); setTimeout(() => rej(new Error('t')), 9000); });
const send = (m, p = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?v=' + Date.now() + hash }); await sleep(3000); const idx=Number(process.argv[4]||0); await send('Runtime.evaluate',{expression:'document.querySelectorAll('.rgroup__hd')['+idx+'].click()'}); await sleep(700);
if (full) {
  const m = await send('Page.getLayoutMetrics');
  const h = Math.ceil(m.result.cssContentSize.height);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: Math.min(h, 4000), deviceScaleFactor: 2, mobile: true });
  await sleep(700);
}
const a = await send('Page.captureScreenshot', { format: 'png' });
if (a.result && a.result.data) fs.writeFileSync(out, Buffer.from(a.result.data, 'base64'));
ws.close(); proc.kill(); process.exit(0);

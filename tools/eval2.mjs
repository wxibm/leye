import { spawn } from 'node:child_process';
import http from 'node:http';
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 10503;
const hash = process.argv[2] || '#/';
const proc = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--user-data-dir=C:/tmp/shot3', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getWs() {
  for (let i = 0; i < 80; i++) {
    try {
      const j = await new Promise((res, rej) => { http.get(`http://127.0.0.1:${PORT}/json/list`, (r) => { let d = ''; r.on('data', (c) => d += c); r.on('end', () => res(JSON.parse(d))); }).on('error', rej); });
      const p = j.find((t) => t.type === 'page'); if (p) return p.webSocketDebuggerUrl;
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
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Page.navigate', { url: 'http://127.0.0.1:8899/index.html?v=' + Date.now() + hash }); await sleep(3200);
const exp = process.argv[3] || 'location.hash';
const r = await send('Runtime.evaluate', { expression: exp, returnByValue: true, awaitPromise: false });
console.log(JSON.stringify(r.result, null, 1));
ws.close(); proc.kill(); process.exit(0);

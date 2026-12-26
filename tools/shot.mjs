// Screenshot di una pagina del gioco in sviluppo con Edge headless, pilotato via DevTools Protocol (niente dipendenze).
// Uso: node tools/shot.mjs "<url>" <uscita.png> [attesa ms dopo il caricamento] [larghezza] [altezza] [attendiSelector]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const [url, out, wait = '9000', w = '1280', h = '720', expr = ''] = process.argv.slice(2);
if (!url || !out) {
  console.error('uso: node tools/shot.mjs "<url>" <uscita.png> [attesa ms] [w] [h] [espressione JS da attendere vera]');
  process.exit(1);
}
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9300 + Math.floor(Math.random() * 400);
const abs = resolve(out);
mkdirSync(dirname(abs), { recursive: true });
const profile = resolve(process.env.TEMP || '.', `edge-shot-${PORT}`);
spawn(
  EDGE,
  [
    '--headless=new',
    '--no-first-run',
    '--use-angle=d3d11',
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    `--window-size=${w},${h}`,
    'about:blank',
  ],
  { stdio: 'ignore', detached: true },
).unref();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function json(path) {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}${path}`);
      return await r.json();
    } catch {
      await sleep(250);
    }
  }
  throw new Error('Edge non risponde');
}
const ver = await json('/json/version');
const list = await json('/json/list');
let target = list.find((t) => t.type === 'page');
if (!target) {
  const created = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
  target = await created.json();
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r, j) => {
  ws.onopen = r;
  ws.onerror = j;
});
let id = 0;
const pending = new Map();
const errors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params?.exceptionDetails?.text ?? 'exception');
  if (m.method === 'Runtime.consoleAPICalled' && m.params?.type === 'error') errors.push((m.params.args ?? []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 200));
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
};
const send = (method, params = {}) =>
  new Promise((r) => {
    const n = ++id;
    pending.set(n, r);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
await send('Emulation.setDeviceMetricsOverride', { width: Number(w), height: Number(h), deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
await send('Runtime.enable');
await send('Page.navigate', { url });
// Wait until the page has loaded and the game has had real time to load models (poll an expression if given).
const t0 = Date.now();
let ready = !expr;
while (Date.now() - t0 < Number(wait) + 30000) {
  if (ready && Date.now() - t0 >= Number(wait)) break;
  if (!ready) {
    const r = await send('Runtime.evaluate', { expression: `(() => { try { return !!(${expr}); } catch { return false; } })()`, returnByValue: true });
    if (r.result?.result?.value) {
      ready = true;
      await sleep(Number(wait));
      break;
    }
  }
  await sleep(300);
}
const shot = await send('Page.captureScreenshot', { format: 'png' });
if (shot.result?.data) {
  writeFileSync(abs, Buffer.from(shot.result.data, 'base64'));
  console.log('scritto', out, 'errori pagina:', errors.length ? errors.join(' | ') : 'nessuno');
} else {
  console.log('nessuna immagine', JSON.stringify(shot).slice(0, 300));
}
try {
  await send('Browser.close'); // chiude anche i processi figli di Edge
} catch {}
ws.close();
await sleep(500);
process.exit(0);

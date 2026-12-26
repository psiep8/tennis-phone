// Misura fps, costo CPU, chiamate, triangoli, texture, programmi, heap e MB scaricati di una pagina del gioco
// in sviluppo, con Edge headless pilotato via DevTools Protocol (niente dipendenze).
// Uso: node tools/measure.mjs "<url>" [attesa ms dopo il caricamento] [file JSON di uscita]
// Stesse condizioni delle misure di docs/REALISMO-TAPPE.md: finestra 1280x720, pixelRatio 1, pannello telefono
// chiuso, 2 serie da 120 fotogrammi requestAnimationFrame, 2 serie da 22 giri post.render() + gl.finish().
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const [url, wait = '5000', out = ''] = process.argv.slice(2);
if (!url) {
  console.error('uso: node tools/measure.mjs "<url>" [attesa ms] [uscita.json]');
  process.exit(1);
}
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9300 + Math.floor(Math.random() * 400);
const profile = resolve(process.env.TEMP || '.', `edge-measure-${PORT}`);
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
    '--remote-debugging-port=' + PORT,
    '--user-data-dir=' + profile,
    '--window-size=1280,720',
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
await json('/json/version');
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
  if (m.method === 'Runtime.consoleAPICalled' && m.params?.type === 'error')
    errors.push((m.params.args ?? []).map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 200));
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
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text + ' ' + (r.result.exceptionDetails.exception?.description ?? ''));
  return r.result?.result?.value;
};
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
await send('Runtime.enable');
await send('Page.navigate', { url });

// Wait until the game is up (no start menu), then let all async assets load and settle.
const t0 = Date.now();
while (Date.now() - t0 < 45000) {
  const ok = await evaluate(
    `(() => { try { return !!(window.renderer && window.scene && window.post && window.surface && !/Avvio/.test(document.querySelector('#pair-status')?.textContent || 'Avvio')); } catch { return false; } })()`,
  ).catch(() => false);
  if (ok) break;
  await sleep(300);
}
await sleep(Number(wait));
// Same conditions as the earlier tables: phone panel closed, 1280x720, pixel ratio 1.
await evaluate(`(() => { document.querySelector('#pair')?.classList.add('collapsed'); window.renderer.setPixelRatio(1); return true; })()`);
await sleep(400);

const result = await evaluate(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const renderer = window.renderer;
  const scene = window.scene;
  const camera = window.camera;
  const post = window.post;
  const gl = renderer.getContext();

  const fpsSeries = [];
  for (let s = 0; s < 2; s++) {
    await sleep(250);
    const n = await new Promise((resolve) => {
      let k = 0;
      const start = performance.now();
      const step = () => {
        k++;
        if (k >= 120) resolve(performance.now() - start);
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      void start;
    });
    fpsSeries.push(n);
  }
  const fps = fpsSeries.map((ms) => (120 * 1000) / ms);

  const cpuSeries = [];
  for (let s = 0; s < 2; s++) {
    post.render();
    gl.finish();
    const start = performance.now();
    for (let i = 0; i < 22; i++) {
      post.render();
      gl.finish();
    }
    cpuSeries.push((performance.now() - start) / 22);
  }

  // Own draws of the scene (same reading as the earlier tables): one direct render, then renderer.info.
  renderer.render(scene, camera);
  const calls = renderer.info.render.calls;
  const triangles = renderer.info.render.triangles;
  const textures = renderer.info.memory.textures;
  const geometries = renderer.info.memory.geometries;
  const programs = renderer.info.programs ? renderer.info.programs.length : 0;

  // Downloaded bytes of this page (navigation + every resource, dev modules included).
  const res = performance.getEntriesByType('resource');
  const nav = performance.getEntriesByType('navigation')[0];
  let bytes = nav ? nav.transferSize || nav.decodedBodySize || 0 : 0;
  for (const e of res) bytes += e.transferSize || e.decodedBodySize || 0;
  const heap = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null;
  const largest = res
    .map((e) => ({ url: e.name.replace(location.origin + '/', ''), kb: Math.round((e.transferSize || e.decodedBodySize || 0) / 102.4) / 10 }))
    .sort((a, b) => b.kb - a.kb)
    .slice(0, 14);
  return {
    surface: window.surface,
    fpsSeries: fps,
    cpuSeries,
    calls, triangles, textures, geometries, programs,
    heapMB: heap,
    downloadedMB: bytes / 1048576,
    resources: res.length,
    largest,
    all: ${process.env.MEASURE_ALL ? 'res.map((e) => ({ url: e.name.replace(location.origin + \'/\', \'\'), kb: Math.round((e.transferSize || e.decodedBodySize || 0) / 102.4) / 10 }))' : 'undefined'},
    drawSize: [renderer.domElement.width, renderer.domElement.height],
  };
})()`);
result.pageErrors = errors;
console.log(JSON.stringify(result, null, 2));
if (out) {
  const abs = resolve(out);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, JSON.stringify(result, null, 2));
}
try {
  await send('Browser.close');
} catch {}
ws.close();
await sleep(500);
process.exit(0);

// Esporta un albero dal sito di EZ-Tree (MIT, https://github.com/dgreenheck/ez-tree) con Edge headless e DevTools
// Protocol: sceglie il preset, apre la scheda Export e clicca "Export GLB (Full Detail)". Poi:
//   npx gltfpack -i <out>/tree.glb -o public/models/nature/<nome>.glb -cc -kn -si 1 -se 1
// Uso: node tools/ez-export.mjs "<preset>" <cartella uscita> [url ez-tree]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, statSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const [preset = 'Pine Large', outDir = '.', url = 'http://127.0.0.1:5199/'] = process.argv.slice(2);
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9700 + Math.floor(Math.random() * 200);
const abs = resolve(outDir);
mkdirSync(abs, { recursive: true });
const glb = resolve(abs, 'tree.glb');
if (existsSync(glb)) rmSync(glb);

spawn(
  EDGE,
  [
    '--headless=new', '--no-first-run', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist',
    '--window-size=1280,800', `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${resolve(process.env.TEMP || '.', `edge-ez-${PORT}`)}`, 'about:blank',
  ],
  { stdio: 'ignore', detached: true },
).unref();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function json(path, opts) {
  for (let i = 0; i < 80; i++) {
    try {
      return await (await fetch(`http://127.0.0.1:${PORT}${path}`, opts)).json();
    } catch {
      await sleep(250);
    }
  }
  throw new Error('Edge non risponde');
}
await json('/json/version');
let target = (await json('/json/list')).find((t) => t.type === 'page');
if (!target) target = await json('/json/new?about:blank', { method: 'PUT' });
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0;
const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}) => new Promise((r) => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};
await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: abs });
await send('Page.enable');
await send('Runtime.enable');
await send('Page.navigate', { url });
for (let i = 0; i < 120; i++) {
  if (await evaluate(`!!document.querySelector('.tab-button[data-tab="export"]')`)) break;
  await sleep(500);
}
// Preset: find the select whose options include the requested preset name.
const picked = await evaluate(`(() => {
  for (const s of document.querySelectorAll('select')) {
    if ([...s.options].some((o) => o.text === ${JSON.stringify(preset)})) {
      s.value = [...s.options].find((o) => o.text === ${JSON.stringify(preset)}).value;
      s.dispatchEvent(new Event('change', { bubbles: true }));
      return s.value;
    }
  }
  return null;
})()`);
console.log('preset:', picked);
await sleep(4000);
await evaluate(`document.querySelector('.tab-button[data-tab="export"]').click()`);
await sleep(500);
const clicked = await evaluate(`(() => {
  const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('Export GLB (Full Detail)'));
  if (!b) return 'bottone non trovato: ' + [...document.querySelectorAll('button')].map((x) => x.textContent.trim()).join(' | ').slice(0, 300);
  b.click();
  return 'cliccato';
})()`);
console.log(clicked);
for (let i = 0; i < 180; i++) {
  if (existsSync(glb) && statSync(glb).size > 1000) break;
  await sleep(500);
}
if (existsSync(glb)) console.log('scritto', glb, (statSync(glb).size / 1048576).toFixed(2), 'MB');
else console.log('nessun file esportato');
ws.close();
process.exit(0);

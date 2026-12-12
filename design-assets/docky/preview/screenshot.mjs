// Screenshots the Docky preview grid (preview/page.tsx.example, served by `npm run dev`) into a WebP.
// With reduced motion on, every mood shows its settled face and extra, so sheets compare cleanly.
//   node design-assets/docky/preview/screenshot.mjs [url] [out.webp]
//   defaults: http://localhost:3000/docky-preview  design-assets/docky/reference/moods.webp
// Needs Google Chrome; set CHROME to its path if it is not in the usual place.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const [url = "http://localhost:3000/docky-preview", out = "design-assets/docky/reference/moods.webp"] = process.argv.slice(2);
const chromePath = process.env.CHROME || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find(p => existsSync(p));
if (!chromePath) throw new Error("Chrome not found: set CHROME to its path");

const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 120; i++) { try { if ((await fetch(url)).ok) break; } catch {} await sleep(1000); }

const port = 9690;
const chrome = spawn(chromePath, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "docky-"))}`, "--hide-scrollbars", "about:blank"]);
let target;
for (let i = 0; i < 120 && !target; i++) { await sleep(250); try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === "page"); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); pending.get(m.id)?.(m); };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expression => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.result?.value;

try {
  await send("Emulation.setDeviceMetricsOverride", { width: 1400, height: 900, deviceScaleFactor: 2, mobile: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url }); await sleep(6000);
  await evaluate(`document.querySelectorAll('nextjs-portal').forEach(n => n.remove())`);
  const clip = await evaluate(`(() => { const r = document.getElementById('sheet').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height, scale: 1 }; })()`);
  const shot = await send("Page.captureScreenshot", { format: "png", clip });
  const info = await sharp(Buffer.from(shot.result.data, "base64")).resize({ width: 1600 }).webp({ quality: 84 }).toFile(out);
  console.log("saved", out, `${info.width}x${info.height}`);
} finally {
  ws.close(); chrome.kill();
}

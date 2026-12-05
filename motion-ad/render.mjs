// Frame-accurate renderer: drives index.html with window.__render(t) in headless Chromium
// and pipes JPEG frames into ffmpeg.
//   node render.mjs stills 1080x1920 0,1.5,3.4 out_dir
//   node render.mjs video  1080x1920 out.mp4 [fps=30] [from=0] [to=30] [subframes=1]
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const [mode, size, a3, a4, fpsArg, fromArg, toArg, subArg] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };

const server = http.createServer((q, res) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--force-color-profile=srgb'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://localhost:${port}/index.html?w=${W}&h=${H}&capture=1`);
await page.waitForFunction('window.__ready === true', null, { timeout: 120000 });
const cdp = await page.context().newCDPSession(page);
const shot = async () => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true })).data, 'base64');

if (mode === 'stills') {
  const times = a3.split(',').map(Number); const out = a4; fs.mkdirSync(out, { recursive: true });
  for (const t of times) { await page.evaluate(t => window.__render(t), t); fs.writeFileSync(path.join(out, `${W}x${H}_${t.toFixed(2)}.jpg`), await shot()); process.stdout.write(`${t} `); }
  console.log();
} else {
  const out = a3, fps = +(a4 || 30), from = +(fpsArg || 0), to = +(fromArg || 30), sub = +(toArg || 1);
  const n = Math.round((to - from) * fps);
  const tmp = out.replace(/\.mp4$/, '.tmp.mp4');
  const vf = sub > 1 ? `tmix=frames=${sub}:weights='${Array(sub).fill(1).join(' ')}',select='not(mod(n\\,${sub}))',setpts=N/(${fps}*TB),` : '';
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps * sub), '-c:v', 'mjpeg', '-i', '-',
    '-vf', `${vf}format=yuv420p`, '-r', String(fps), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < n * sub; i++) {
    const t = from + i / (fps * sub);
    await page.evaluate(t => window.__render(t), t);
    const buf = await shot();
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 30 === 0) process.stdout.write(`\r${out}: ${i}/${n * sub} frames · ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  const code = await new Promise(r => ff.on('close', r));
  if (code !== 0) { console.error('ffmpeg failed', code); process.exit(1); }
  fs.renameSync(tmp, out);
  console.log(`\ndone ${out} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
await browser.close(); server.close();

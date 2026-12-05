// Render frames deterministically with Playwright and pipe them to ffmpeg.
// Usage: node render.js <V|S|L> [out.mp4]        -> full video (no audio)
//        node render.js <V|S|L> --stills 0,1.6,... -> PNG stills in ./stills
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const SIZES = { V: [1080, 1920], S: [1080, 1080], L: [1920, 1080] };
const FPS = 30;

(async () => {
  const fmt = (process.argv[2] || 'V').toUpperCase();
  const [W, H] = SIZES[fmt];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(__dirname, 'index.html') + '?f=' + fmt);
  await page.waitForFunction('window.READY === true', null, { timeout: 30000 });

  if (process.argv[3] === '--stills') {
    const times = process.argv[4].split(',').map(Number);
    fs.mkdirSync(path.join(__dirname, 'stills'), { recursive: true });
    for (const t of times) {
      await page.evaluate(([t, f]) => window.render(t, f), [t, Math.round(t * FPS)]);
      await page.screenshot({ path: path.join(__dirname, 'stills', `${fmt}_${t.toFixed(2)}.png`) });
    }
    await browser.close();
    return;
  }

  const out = process.argv[3] || path.join(__dirname, `out_${fmt}.mp4`);
  const tmp = out.replace(/\.mp4$/, '.tmp.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', tmp],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const DUR = await page.evaluate(() => window.DUR);
  const N = Math.round(FPS * DUR);
  for (let i = 0; i < N; i++) {
    const t = i / FPS;
    await page.evaluate(([t, f]) => window.render(t, f), [t, i]);
    const buf = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 60 === 0) process.stdout.write(`${fmt} ${i}/${N}\n`);
  }
  ff.stdin.end();
  const code = await new Promise(r => ff.on('close', r));
  await browser.close();
  if (code !== 0) { console.error('ffmpeg failed', code); process.exit(1); }
  fs.renameSync(tmp, out);
  console.log('done', out);
})();

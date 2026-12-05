import { createRequire } from 'module'; const require=createRequire('/opt/node22/lib/node_modules/'); const { chromium } = require('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
const dir = path.dirname(new URL(import.meta.url).pathname);
const [,, fmt='169', mode='stills', arg=''] = process.argv;
const types={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png'};
const srv=http.createServer((q,r)=>{const p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'});r.end(d);});});
await new Promise(r=>srv.listen(0,r)); const port=srv.address().port;
const [W,H]={169:[1920,1080],916:[1080,1920],11:[1080,1080]}[fmt];
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
page.on('console',m=>{if(m.type()==='error')console.log('PAGE',m.text())}); page.on('pageerror',e=>console.log('ERR',e.message));
await page.goto(`http://localhost:${port}/index.html?f=${fmt}`);
await page.waitForFunction('window.READY===true',null,{timeout:120000});
if(mode==='stills'){
  fs.mkdirSync(path.join(dir,'stills'),{recursive:true});
  for(const t of arg.split(',').map(Number)){
    await page.evaluate(t=>window.renderAt(t),t);
    await page.screenshot({path:path.join(dir,'stills',`${fmt}_${t.toFixed(2)}.jpg`),type:'jpeg',quality:88});
  }
} else {
  const fps=30; const dur=await page.evaluate('window.DUR'); const N=Math.round(dur*fps);
  const out=arg; const tmp=out.replace(/\.mp4$/,'.tmp.mp4');
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r',String(fps),'-movflags','+faststart',tmp],{stdio:['pipe','inherit','inherit']});
  const t0=Date.now();
  for(let i=0;i<N;i++){
    await page.evaluate(t=>window.renderAt(t),i/fps);
    const buf=await page.screenshot({type:'jpeg',quality:94});
    if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r));
    if(i%60===0) console.log(fmt,i,'/',N,((Date.now()-t0)/1000).toFixed(0)+'s');
  }
  ff.stdin.end(); const code=await new Promise(r=>ff.on('close',r));
  if(code===0) fs.renameSync(tmp,out); console.log('done',fmt,code);
}
await browser.close(); srv.close();

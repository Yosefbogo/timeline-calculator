// Renders media/source/iphone-export.html to media/iphone-export.mp4 and its poster.
// Needs Playwright (Chromium), ffmpeg and the Inter font. Run: node media/source/render.js
const {chromium}=require('playwright');const {execFileSync}=require('child_process');const fs=require('fs'),path=require('path'),os=require('os');
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'frames-'));const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800}});
await p.goto('file://'+path.join(__dirname,'iphone-export.html'));await p.evaluate(()=>document.fonts.ready);
const FPS=30,N=20*FPS;for(let i=0;i<N;i++){await p.evaluate(t=>render(t),i/FPS);await p.screenshot({path:path.join(dir,String(i).padStart(4,'0')+'.png')})}
await p.evaluate(()=>render(17.5));await p.screenshot({path:path.join(dir,'poster.png')});await b.close();
const out=path.join(__dirname,'..');
execFileSync('ffmpeg',['-loglevel','error','-y','-framerate',String(FPS),'-i',path.join(dir,'%04d.png'),'-c:v','libx264','-pix_fmt','yuv420p','-crf','26','-preset','slow','-movflags','+faststart','-an',path.join(out,'iphone-export.mp4')]);
execFileSync('ffmpeg',['-loglevel','error','-y','-i',path.join(dir,'poster.png'),'-q:v','4',path.join(out,'iphone-export-poster.jpg')]);
fs.rmSync(dir,{recursive:true});console.log('done')})();

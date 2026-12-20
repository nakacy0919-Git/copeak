'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const dir=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
 const p=await browser.newPage({viewport:{width:900,height:700}});
 const words='When I was walking to school one morning, I noticed a small bird sitting beside the road. It could not fly, so I decided to stop and help it. I carefully picked it up and called a local animal shelter. A volunteer told me how to keep the bird safe until someone arrived.'.split(' ');
 const tokens=cls=>words.map(w=>'<span class="'+cls+'">'+w+'</span>').join(' ');
 const html=`<!doctype html><meta charset=utf-8><link rel="stylesheet" href="/copeak-reading-beat.css"><style>body{font:16px Arial}#engContainer,#fsEngContainer{font:24px/1.6 Georgia;width:620px;max-width:90vw;height:260px;overflow:auto;transition:all 200ms ease;padding:4px;border:1px solid #ccc}#fullscreenPreviewOverlay{position:fixed;inset:0;background:#fff}#fsEngContainer{font-size:34px}</style><button id="cpBeatToggle" hidden>Rhythm</button><label id="cpBeatColorControl" hidden><input id="cpBeatColor" type="color"></label><div id="cpBeatLegend" hidden></div><div id="engContainer">${tokens('pace-word')}</div><script>let currentMode='reading',currentCustomLesson={lang:'en-US'};window.openFull=()=>{const v=document.createElement('div');v.id='fullscreenPreviewOverlay';v.innerHTML='<header>Preview</header><main><div id="fsEngContainer">${tokens('fs-pronounce-word')}</div></main>';document.body.append(v)};</script><script src="/copeak-reading-beat.js"></script>`;
 await p.route('http://copeak.test/**',async r=>{const f=new URL(r.request().url()).pathname.slice(1);if(!f)return r.fulfill({contentType:'text/html',body:html});const file=path.join(dir,f);if(!fs.existsSync(file))return r.abort();return r.fulfill({contentType:f.endsWith('css')?'text/css':'application/javascript',body:fs.readFileSync(file)})});
 await p.goto('http://copeak.test/');await p.locator('#cpBeatToggle').click();await p.locator('#engContainer .cp-beat-layer path').first().waitFor();
 // The path endpoint of the first visible row must follow the left edge and baseline of its first word.
 // Also compare every visible line's start and end against actual rendered word rects.
 async function check(id,cls){
  const result=await p.locator('#'+id).evaluate((host,cls)=>{
    const layer=host.querySelector('.cp-beat-layer'),paths=[...layer.querySelectorAll('path')],rows=[];
    const rects=[...host.querySelectorAll(cls)].map(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()});
    for(const r of rects){let row=rows.find(x=>Math.abs(x.top-r.top)<4);if(!row){row={top:r.top,left:r.left,right:r.right,baseline:r.top+r.height*.83};rows.push(row)}row.left=Math.min(row.left,r.left);row.right=Math.max(row.right,r.right)}
    const starts=paths.map(e=>e.getPointAtLength(0).matrixTransform(e.getScreenCTM())),ends=paths.map(e=>e.getPointAtLength(e.getTotalLength()).matrixTransform(e.getScreenCTM()));
    const diffs=rows.map(r=>({start:Math.min(...starts.map(p=>Math.hypot(p.x-r.left,p.y-r.baseline))),end:Math.min(...ends.map(p=>Math.hypot(p.x-r.right,p.y-r.baseline)))}));
    return {font:getComputedStyle(host).fontSize,rows:rows.length,diffs,worst:Math.max(...diffs.flatMap(d=>[d.start,d.end]))};
  },cls);
  assert.ok(result.worst<3.5,JSON.stringify({id,...result}));return result;
 }
 await check('engContainer','.pace-word');
 for(const size of [30,38,48,22,34]){
   await p.locator('#engContainer').evaluate((e,s)=>e.style.fontSize=s+'px',size);await p.waitForTimeout(350);await check('engContainer','.pace-word');
 }
 await p.locator('#engContainer').evaluate(e=>e.scrollTop=170);await check('engContainer','.pace-word');
 await p.setViewportSize({width:390,height:700});await p.waitForTimeout(350);await check('engContainer','.pace-word');
 await p.evaluate(()=>openFull());await p.locator('#fsEngContainer .cp-beat-layer path').first().waitFor();await check('fsEngContainer','.fs-pronounce-word');
 for(const size of [40,28,36]){await p.locator('#fsEngContainer').evaluate((e,s)=>e.style.fontSize=s+'px',size);await p.waitForTimeout(350);await check('fsEngContainer','.fs-pronounce-word')}
 console.log('Rhythm geometry: font sizes, row wrapping, scroll, mobile and fullscreen aligned to actual text coordinates.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

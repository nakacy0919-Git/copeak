'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright');
const dir=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1100,height:700}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 const words=['I','want','to','learn','English.'];
 const html=words.map(w=>'<span class="pace-word">'+w+'</span>').join(' ');
 await page.route('http://copeak.test/**',async route=>{
 const file=new URL(route.request().url()).pathname.slice(1);
 if(!file)return route.fulfill({contentType:'text/html',body:`<!doctype html><link rel="stylesheet" href="/copeak-reading-beat.css"><style>body{font:16px Arial}#engContainer,#fsEngContainer{font:24px/1.6 Georgia;width:650px;max-width:95vw;min-height:35px;overflow:auto}.text-transparent{color:transparent;background:#ccc}#fullscreenPreviewOverlay{position:fixed;inset:0;background:white;display:flex;flex-direction:column}#fsEngContainer{font-size:34px}.recording-layout-active #engContainer{width:400px}</style><button id="tabReading">READ</button><button id="tabPaced">PACED</button><button id="tabMemo">VANISH</button><button id="tabShadowing">SHADOW</button><button id="cpBeatToggle" hidden>Rhythm</button><label id="cpBeatColorControl" hidden><input id="cpBeatColor" type="color"></label><div id="cpBeatLegend" hidden></div><div id="engContainer">${html}</div><script>let currentMode='reading',currentCustomLesson={lang:'en-US'};window.openFull=()=>{const v=document.createElement('div');v.id='fullscreenPreviewOverlay';v.innerHTML='<header>Preview</header><main><div id="fsEngContainer">${words.map(w=>'<span class="fs-pronounce-word">'+w+'</span>').join(' ')}</div></main>';document.body.append(v)};window.changeMode=m=>{currentMode=m;document.getElementById('tabReading').className=m;document.getElementById('engContainer').innerHTML=m==='memo'?${JSON.stringify(html.replace('>want<','><span class="text-transparent">want</span><'))}:${JSON.stringify(html)}};</script><script src="/copeak-reading-beat.js"></script>`});
 const p=path.join(dir,file);if(!fs.existsSync(p))return route.abort();return route.fulfill({contentType:file.endsWith('.css')?'text/css':'application/javascript',body:fs.readFileSync(p)});
 });
 await page.goto('http://copeak.test/');
 const main=page.locator('#cpBeatToggle'),layer=page.locator('#engContainer > .cp-beat-layer');
 await main.waitFor({state:'visible'});assert.equal(await layer.count(),0);
 await main.click();await layer.locator('path').first().waitFor();
 const mainPathCount=await layer.locator('path').count();assert.ok(mainPathCount>5);
 assert.equal(await page.locator('#engContainer').textContent(),words.join(' '));
 assert.equal(await layer.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
 // Recording resize does not replace words or remove the toggle.
 await page.evaluate(()=>document.body.classList.add('recording-layout-active'));
 await page.waitForTimeout(120);assert.equal(await main.getAttribute('aria-pressed'),'true');assert.ok(await layer.count());
 await main.click();await layer.waitFor({state:'detached'});await main.click();await layer.waitFor();
 await page.evaluate(()=>openFull());const full=page.locator('#cpFsRhythmToggle'),fl=page.locator('#fsEngContainer > .cp-beat-layer');
 await fl.waitFor();assert.equal(await full.getAttribute('aria-pressed'),'true');
 await page.locator('#cpFsRhythmColor').evaluate(e=>{e.value='#5577aa';e.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.waitForTimeout(80);
 assert.equal(await page.locator('#cpBeatColor').inputValue(),'#5577aa');
 await full.click();await fl.waitFor({state:'detached'});await layer.waitFor({state:'detached'});
 await full.click();await fl.waitFor();await page.evaluate(()=>document.getElementById('fullscreenPreviewOverlay').remove());await layer.waitFor();
 await page.evaluate(()=>openFull());await fl.waitFor();assert.equal(await full.count(),1);
 await page.evaluate(()=>document.getElementById('fullscreenPreviewOverlay').remove());
 await page.evaluate(()=>changeMode('paced'));await layer.waitFor();assert.equal(await main.getAttribute('aria-pressed'),'true');
 await page.evaluate(()=>changeMode('memo'));await page.waitForTimeout(100);
 assert.ok(await layer.locator('path').count()>0);
 // Every drawn path stays outside the rectangular extent of the hidden word.
 assert.ok(await page.locator('#engContainer').evaluate(h=>{let hidden=h.querySelector('.text-transparent').getBoundingClientRect(),r=h.getBoundingClientRect();return [...h.querySelectorAll('.cp-beat-layer path')].every(p=>{let b=p.getBBox();return b.x+b.width<=hidden.left-r.left+1||b.x>=hidden.right-r.left-1})}));
 await page.evaluate(()=>{currentCustomLesson.lang='ja-JP';changeMode('reading')});await main.waitFor({state:'hidden'});assert.equal(await layer.count(),0);
 assert.deepEqual(errors,[]);
 console.log('Rhythm integration: shared toggle, color, recording layout, fullscreen reopen, paced, Vanish no leaks, English-only, unchanged text, pointer transparency passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:850,height:400}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const text='I am honored to be with you today.';
  const tokens=cls=>text.split(' ').map(w=>'<span class="'+cls+'">'+w+'</span>').join(' ');
  const html=`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/copeak-audio-sync.css"><link rel="stylesheet" href="/copeak-reading-beat.css"><style>body{font:18px Arial;padding:24px}#engContainer,#fsEngContainer{font:30px/1.6 Georgia;width:700px;position:relative}#fullscreenPreviewOverlay{margin-top:30px}</style><div id="audioContainer"><audio id="audioPlayer" src="data:audio/wav;base64,"></audio></div><button id="cpBeatToggle" hidden>Rhythm</button><label id="cpBeatColorControl" hidden><input id="cpBeatColor" type="color"></label><div id="cpBeatLegend" hidden></div><div id="engContainer">${tokens('pace-word')}</div><div><input type="file" id="customAudio"></div><textarea id="customEng">${text}</textarea><select id="customLang"><option value="en-US">English</option></select><button id="saveMaterialBtn">Save</button><script>let currentCustomLesson={lang:'en-US',eng:${JSON.stringify(text)},type:'standard'},currentMode='reading',isMainRecording=false;const a=document.getElementById('audioPlayer');let clock=0;Object.defineProperty(a,'currentTime',{get:()=>clock,set:v=>clock=v});window.seek=v=>{clock=v;a.dispatchEvent(new Event('seeked'))};window.openFull=()=>{const e=document.createElement('div');e.id='fullscreenPreviewOverlay';e.innerHTML='<header>Preview</header><div id="fsEngContainer">${tokens('fs-pronounce-word')}</div>';document.body.append(e)};window.showMsg=()=>{window.toastCount=(window.toastCount||0)+1};</script><script src="/copeak-audio-sync.js"></script><script>window.prepareCalls=0;CopeakAudioSync.prepare=async()=>{window.prepareCalls++;return {times:Array.from({length:8},(_,i)=>[i,i+1])}};</script><script src="/copeak-reading-beat.js"></script><script src="/copeak-audio-sync-reader.js"></script>`;
  await page.route('http://copeak.test/**',r=>{const file=new URL(r.request().url()).pathname.slice(1);if(!file)return r.fulfill({contentType:'text/html',body:html});return r.fulfill({contentType:file.endsWith('.css')?'text/css':'application/javascript',body:fs.readFileSync(path.join(base,file))});});
  await page.goto('http://copeak.test/');await page.locator('#cpBeatToggle').click();
  await page.locator('#engContainer .cp-beat-layer path').first().waitFor();
  await page.evaluate(()=>{document.getElementById('audioPlayer').dispatchEvent(new Event('loadedmetadata'));seek(2.5)});
  await page.locator('#engContainer .cp-sync-now').waitFor();
  const style=await page.locator('#engContainer .cp-sync-now').evaluate(e=>{const s=getComputedStyle(e);return {text:e.textContent,background:s.backgroundImage,shade:s.boxShadow,decoration:s.textDecorationLine,bg:s.backgroundColor,progress:e.style.getPropertyValue('--cp-sync-progress')}});
  assert.equal(style.text,'honored');assert.equal(style.shade,'none');assert.equal(style.decoration,'none');assert.equal(style.bg,'rgba(0, 0, 0, 0)');assert.match(style.background,/124, 58, 237/);assert.equal(style.progress,'50%');
  assert.equal(await page.locator('#engContainer .cp-sync-past').first().evaluate(e=>getComputedStyle(e).color),'rgb(124, 58, 237)');
  assert.equal(await page.locator('.cp-sync-controls,.cp-sync-indicator').count(),0);
  assert.equal(await page.evaluate(()=>prepareCalls),1);
  await page.evaluate(()=>window.initialLayer=document.querySelector('#engContainer .cp-beat-layer'));
  for(const t of [2.55,2.62,2.75,2.99,3.01,3.4]){await page.evaluate(v=>seek(v),t);await page.waitForTimeout(50)}
  assert.equal(await page.evaluate(()=>window.initialLayer===document.querySelector('#engContainer .cp-beat-layer')),true,'paint-only updates must not rebuild rhythm');
  assert.equal(await page.locator('#engContainer .cp-sync-now').textContent(),'to');
  await page.evaluate(()=>{openFull();seek(4.35)});await page.locator('#fsEngContainer .cp-sync-now').waitFor();
  assert.equal(await page.locator('#fsEngContainer .cp-sync-now').textContent(),'be');
  assert.equal(await page.locator('#fsEngContainer .fs-pronounce-word').count(),8);
  assert.equal(await page.locator('#fsEngContainer .cp-sync-fs-word').count(),0);
  await page.locator('#fsEngContainer .cp-beat-layer').waitFor();
  await page.screenshot({path:process.env.CP_SYNC_SCREENSHOT||'/tmp/copeak-audio-sync-test.png'});
  await page.locator('#customAudio').setInputFiles({name:'sample.wav',mimeType:'audio/wav',buffer:Buffer.from('fixture')});
  await page.locator('#saveMaterialBtn').click();await page.waitForTimeout(80);
  assert.equal(await page.evaluate(()=>prepareCalls),2);assert.equal(await page.evaluate(()=>window.toastCount||0),0);
  assert.equal(await page.locator('.cp-sync-controls,.cp-sync-indicator').count(),0);
  assert.deepEqual(errors,[]);
  console.log('Audio Sync visual test passed: silent analysis/save, purple feather gradient, no underline/shadow, no rhythm rebuild, fullscreen tokens reused.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

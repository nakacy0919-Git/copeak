/* Automatic local audio synchronization, without status UI. Existing scoring/Paced are untouched. */
(()=>{
'use strict';
const api=window.CopeakAudioSync,audio=document.getElementById('audioPlayer'),container=document.getElementById('engContainer');
if(!api||!audio||!container)return;
let scope=null,data=null,busy=false,checked=false,epoch=0,raf=0,speech=null;
function snapshot(){
 try{const l=currentCustomLesson;if(!l||!/^en(?:-|$)/i.test(l.lang||'en-US')||l.type==='dialogue'||!audio.getAttribute('src'))return null;
 return {lesson:l,text:l.eng,source:audio.src,blob:l.audioBlob||null,shared:l.audioSync||null};}catch{return null}
}
function reset(){
 epoch++;scope=snapshot();data=null;checked=false;busy=false;api.clear(container.querySelectorAll('.pace-word'));
}
function refresh(){const s=snapshot();if(!s&&!scope)return;if(!s||!scope||s.lesson!==scope.lesson||s.source!==scope.source||s.text!==scope.text||s.shared!==scope.shared)reset()}
function eligible(){try{return ['reading','shadowing'].includes(currentMode)&&!(typeof isMainRecording!=='undefined'&&isMainRecording)&&!document.body.classList.contains('recording-layout-active')}catch{return false}}
function speechPaint(els,expected){
 if(!speech)return false;
 if(!window.speechSynthesis.speaking&&!speech.pending){speech=null;api.clear(els);return false}
 if(speech.pending)return true;
 const elapsed=(performance.now()-speech.at)/1000;
 let index=speech.index,progress=Math.min(.96,elapsed/speech.duration);
 if(!speech.boundaries){const t=(performance.now()-speech.started)/1000;index=Math.min(expected.length-1,Math.floor(t/speech.duration));progress=Math.min(.96,(t/speech.duration)%1)}
 for(let i=0;i<els.length;i++){const el=els[i];el.classList.toggle('cp-sync-past',i<index);el.classList.toggle('cp-sync-now',i===index);if(i===index)el.style.setProperty('--cp-sync-progress',progress*100+'%');else el.style.removeProperty('--cp-sync-progress')}
 return true;
}
function bindSpeech(utterance){
 if(!utterance||!/^en(?:-|$)/i.test(utterance.lang||'en-US'))return;
 const text=utterance.text, offsets=Array.from(text.matchAll(/\S+/g),m=>m.index);const state={text,index:0,at:0,started:0,duration:.38/Math.max(.25,utterance.rate||1),boundaries:false,pending:true};
 speech=state;audio.pause();try{audio.currentTime=0}catch{};setTimeout(()=>{if(speech===state&&state.pending){speech=null;update()}},10000);
 utterance.addEventListener('start',()=>{if(speech!==state)return;state.pending=false;state.at=state.started=performance.now();update()});
 utterance.addEventListener('boundary',e=>{if(speech!==state||e.name==='sentence')return;let i=0;while(i+1<offsets.length&&offsets[i+1]<=e.charIndex)i++;const now=performance.now();if(state.boundaries&&i>state.index){const d=(now-state.at)/1000/(i-state.index);if(d>.05&&d<3)state.duration=.65*state.duration+.35*d}state.index=i;state.at=now;state.boundaries=true;update()});
 const stop=()=>{if(speech===state){speech=null;update()}};
 utterance.addEventListener('end',stop);utterance.addEventListener('error',stop);update();
}
window.CopeakAudioSync.bindSpeech=bindSpeech;
function frame(){
 raf=0;refresh();const els=Array.from(container.querySelectorAll('.pace-word'));
 const text=speech?.text||scope?.text||'',expected=api.words(text);
 const match=nodes=>nodes.length===expected.length&&nodes.every((el,i)=>api.keyWord(el.textContent)===api.keyWord(expected[i]));
 // Reuse pronunciation tokens so the rhythm overlay, word clicks and translation stay intact.
 const fs=document.getElementById('fsEngContainer');
 const fsWords=fs?Array.from(fs.querySelectorAll('.fs-pronounce-word')).filter(el=>!el.parentElement.closest('[title].truncate,[lang="ja"],.spLine')):[];
 const paintOne=(nodes,allow)=>{if(allow&&match(nodes)){if(speech&&speechPaint(nodes,expected))return;if(data)api.paint(nodes,data.times,audio.currentTime,audio.currentTime>0||!audio.paused);else api.clear(nodes)}else api.clear(nodes)};
 paintOne(els,eligible());paintOne(fsWords,!!fs&&!document.body.classList.contains('recording-layout-active'));
 if(!audio.paused&&!audio.ended||speech)raf=requestAnimationFrame(frame);
}
function update(){if(!raf)raf=requestAnimationFrame(frame)}
async function start(){
 refresh();if(!scope||busy||data||checked)return;
 const token=epoch,s=scope;busy=true;checked=true;
 try{const r=await api.prepare({...s,analyze:true});
 if(epoch!==token)return;
 if(r){data=r;update()}
 }catch(e){if(epoch===token)console.debug('[Copeak] Audio sync unavailable; normal playback continues.',e?.message||e)}
 finally{if(epoch===token)busy=false}
}
audio.addEventListener('play',()=>{if(speech){window.speechSynthesis.cancel();speech=null}start();update()});
for(const event of ['loadedmetadata','emptied','pause','ended','seeked','timeupdate'])audio.addEventListener(event,()=>{refresh();if(event==='loadedmetadata')start();update()});
new MutationObserver(()=>{refresh();update()}).observe(audio,{attributes:true,attributeFilter:['src']});
new MutationObserver(update).observe(container,{childList:true,subtree:true});
// Existing lessons automatically synchronize on first playback. New uploads are
// analyzed after the existing save action is invoked, without blocking registration.
const save=document.getElementById('saveMaterialBtn'),file=document.getElementById('customAudio'),eng=document.getElementById('customEng'),lang=document.getElementById('customLang');
if(save&&file&&eng){
 save.addEventListener('click',()=>{
   const blob=file.files?.[0],text=eng.value.trim();
   if(!blob||!text||!/^en(?:-|$)/i.test(lang?.value||'en-US')||(window.currentMaterialType||'standard')!=='standard')return;
   api.prepare({blob,text,analyze:true}).catch(e=>console.debug('[Copeak] Audio sync unavailable; normal playback continues.',e?.message||e));
 },true);
}
reset();
})();

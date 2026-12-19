/* Standard Copeak reader integration, intentionally isolated from scoring/Paced. */
(()=>{
'use strict';
const api=window.CopeakAudioSync,audio=document.getElementById('audioPlayer'),container=document.getElementById('engContainer'),host=document.getElementById('audioContainer');
if(!api||!audio||!container||!host)return;
const row=document.createElement('div');row.className='cp-sync-controls';
const button=document.createElement('button');button.type='button';button.className='cp-sync-button';button.textContent='✦ Audio Sync';button.title='端末内AIで単語タイミングを作成（初回モデル取得）';
const message=document.createElement('span');message.setAttribute('role','status');row.append(button,message);host.append(row);
let scope=null,data=null,enabled=false,busy=false,checked=false,epoch=0,raf=0;
function snapshot(){
 try{const l=currentCustomLesson;if(!l||!/^en(?:-|$)/i.test(l.lang||'en-US')||l.type==='dialogue'||!audio.getAttribute('src'))return null;
 return {lesson:l,text:l.eng,source:audio.src,blob:l.audioBlob||null};}catch{return null}
}
function reset(){
 epoch++;scope=snapshot();data=null;enabled=false;checked=false;busy=false;button.disabled=false;button.setAttribute('aria-pressed','false');button.textContent='✦ Audio Sync';row.hidden=!scope;message.textContent=scope?'初回だけ端末内で分析（無料）':'';api.clear(container.querySelectorAll('.pace-word'));
}
function refresh(){const s=snapshot();if(!s&&!scope)return;if(!s||!scope||s.lesson!==scope.lesson||s.source!==scope.source||s.text!==scope.text)reset()}
function eligible(){try{return ['reading','shadowing'].includes(currentMode)&&!(typeof isMainRecording!=='undefined'&&isMainRecording)&&!document.body.classList.contains('recording-layout-active')}catch{return false}}
function frame(){
 raf=0;refresh();const els=Array.from(container.querySelectorAll('.pace-word'));
 const expected=scope?api.words(scope.text):[];const matching=scope&&els.length===expected.length&&els.every((el,i)=>api.keyWord(el.textContent)===api.keyWord(expected[i]));
 if(enabled&&data&&eligible()&&matching)api.paint(els,data.times,audio.currentTime,audio.currentTime>0||!audio.paused);else api.clear(els);
 if(!audio.paused&&!audio.ended)raf=requestAnimationFrame(frame);
}
function update(){if(!raf)raf=requestAnimationFrame(frame)}
async function start(analyze){
 refresh();if(!scope||busy||data)return;
 const token=epoch,s=scope;busy=true;button.disabled=true;checked=true;
 try{const r=await api.prepare({...s,analyze,onStatus:m=>{if(epoch===token)message.textContent=m}});
 if(epoch!==token)return;
 if(r){data=r;enabled=true;button.setAttribute('aria-pressed','true');message.textContent='同期済み · 端末保存';update()}else message.textContent='初回のみ「Audio Sync」で分析';
 }catch(e){if(epoch===token)message.textContent=e.message||'同期できません。通常再生をご利用ください。'}
 finally{if(epoch===token){busy=false;button.disabled=false}}
}
button.onclick=()=>{refresh();if(!scope)return;if(data){enabled=!enabled;button.setAttribute('aria-pressed',String(enabled));message.textContent=enabled?'同期済み · 端末保存':'同期表示 OFF';update()}else start(true)};
audio.addEventListener('play',()=>{refresh();if(scope&&!checked)start(false);update()});
for(const event of ['loadedmetadata','emptied','pause','ended','seeked','timeupdate'])audio.addEventListener(event,()=>{refresh();update()});
new MutationObserver(()=>{refresh();update()}).observe(audio,{attributes:true,attributeFilter:['src']});
new MutationObserver(update).observe(container,{childList:true,subtree:true});
const save=document.getElementById('saveMaterialBtn'),file=document.getElementById('customAudio'),eng=document.getElementById('customEng'),lang=document.getElementById('customLang');
if(save&&file&&eng){
 const label=document.createElement('label');label.className='cp-sync-controls';const checkbox=document.createElement('input');checkbox.type='checkbox';label.append(checkbox,document.createTextNode('保存時にAudio Syncを自動作成（端末内AI・初回モデル取得）'));
 file.parentElement.append(label);
 save.addEventListener('click',()=>{
   const blob=file.files?.[0],text=eng.value.trim();
   if(!checkbox.checked||!blob||!text||!/^en(?:-|$)/i.test(lang?.value||'en-US')||(window.currentMaterialType||'standard')!=='standard')return;
   api.prepare({blob,text,analyze:true,onStatus:m=>{message.textContent=m}}).then(()=>{if(typeof showMsg==='function')showMsg('Audio Sync：同期データを端末に保存しました')}).catch(e=>{if(typeof showMsg==='function')showMsg('Audio Sync：'+e.message)});
 },true);
}
reset();
})();

/* Copeak V26: shared, optional Rhythm Guide across reading and fullscreen.
 * Never changes .pace-word text, recognition targets, microphone, or score. */
(function(root){'use strict';
const NS='http://www.w3.org/2000/svg',script=document.currentScript;
const base=new URL('.',script?.src||location.href);
const $=id=>document.getElementById(id);
const svg=(name,attrs)=>{const n=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
let enginePromise;
function scriptLoad(path){return new Promise((resolve,reject)=>{const x=document.createElement('script');x.src=new URL(path,base).href;x.onload=resolve;x.onerror=()=>{x.remove();reject(Error('辞書の読み込みに失敗しました。'));};document.head.append(x);});}
function engine(){if(root.CopeakBeat&&root.CopeakBeatLexicon)return Promise.resolve(root.CopeakBeat);
 return enginePromise||=(async()=>{if(!root.CopeakBeatLexicon)await scriptLoad('copeak-prosody-lexicon.js?v=23-0');if(!root.CopeakBeat)await scriptLoad('copeak-prosody-beat.js?v=25-0');return root.CopeakBeat;})().catch(e=>{enginePromise=null;throw e;});}
function rectFor(el,start,end){
 const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n,offset=0,a=null,b=null;
 while((n=walker.nextNode())){const next=offset+n.length;
  if(!a&&start<next)a=[n,Math.max(0,start-offset)];
  if(a&&end<=next){b=[n,Math.max(0,end-offset)];break;}offset=next;
 }
 if(!a||!b)return el.getBoundingClientRect();
 const range=document.createRange();range.setStart(...a);range.setEnd(...b);return range.getBoundingClientRect();
}
function makePlan(B,words){
 const rows=[];let start=0;
 function add(end){const ws=words.slice(start,end),last=ws.map((w,i)=>B.roles(ws,i)==='content'?i:-1).filter(i=>i>=0).at(-1);
  rows.push({start,end,words:ws,em:last==null?[]:[last],breaks:ws.map((w,i)=>/[,;:]$/.test(w)?i:-1).filter(i=>i>=0),direction:''});start=end;}
 for(let i=0;i<words.length;i++)if(/[.!?]["'’”)]*$/.test(words[i]))add(i+1);
 if(start<words.length)add(words.length);
 return B.plan({words,rows},{imported:true}).flatMap(row=>row.items);
}
const colorKey='copeak-beat-color-v25',defaultColor='#d7788a';
function color(v){return /^#[0-9a-f]{6}$/i.test(v||'')?v:defaultColor;}
function createState(startOn=false){
 let chosen=defaultColor;try{chosen=color(localStorage.getItem(colorKey));}catch(_){}
 const listeners=new Set();
 const state={wanted:!!startOn,color:chosen,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},
 setEnabled(v){state.wanted=!!v;listeners.forEach(fn=>fn());},
 setColor(v){state.color=color(v);try{localStorage.setItem(colorKey,state.color);}catch(_){}listeners.forEach(fn=>fn());}};
 return state;
}
function mount({host,button,status,colorInput=$('cpBeatColor'),colorControl=$('cpBeatColorControl'),audit=$('cpBeatAudit'),available=()=>true,startOn=false,state=createState(startOn),selector='.pace-word'}){
 let active=false,loading=false,raf=0,layer=null,signature='',plan=[],B=null,dead=false,transitionUntil=0;
 const applyColor=()=>state.setColor(colorInput?.value);
 colorInput?.addEventListener('input',applyColor);
 const unsub=state.subscribe(queue);
 function syncColor(){if(colorInput&&colorInput.value!==state.color)colorInput.value=state.color;
 if(host.style.getPropertyValue('--cp-beat-color')!==state.color)host.style.setProperty('--cp-beat-color',state.color);}

 function clear(){layer?.remove();layer=null;}
 function queue(){if(dead||raf)return;raf=requestAnimationFrame(()=>{raf=0;sync();if(active&&performance.now()<transitionUntil)queue();});}
 function sync(){
  const allow=available();button.hidden=!allow;syncColor();
  if(!allow||!state.wanted){active=false;if(colorControl)colorControl.hidden=true;if(audit)audit.hidden=true;clear();host.classList.remove('cp-beat-active');button.setAttribute('aria-pressed','false');if(status)status.hidden=true;return;}
  if(!B){if(loading)return;loading=true;button.disabled=true;if(status){status.hidden=false;status.textContent='強勢辞書を読み込み中…';}
   engine().then(x=>{if(dead)return;B=x;loading=false;button.disabled=false;queue();}).catch(e=>{loading=false;state.setEnabled(false);button.disabled=false;if(status){status.hidden=false;status.textContent=e.message;} });return;}
  active=true;if(colorControl)colorControl.hidden=false;if(audit)audit.hidden=false;host.classList.add('cp-beat-active');button.setAttribute('aria-pressed','true');
  draw();
 }
 function draw(){
  clear();const els=[...host.querySelectorAll(selector)].filter(e=>!e.parentElement.closest('[title].truncate'));
  if(!els.length||!host.clientWidth||!host.getClientRects().length)return;
  const words=els.map(x=>x.textContent.trim()),key=JSON.stringify(words);
  if(key!==signature){signature=key;plan=makePlan(B,words);if(audit){const list=audit.querySelector('.cp-audit-words');const count=audit.querySelector('.cp-audit-count');const content=plan.filter(w=>w.role==='content').length;count.textContent='内容語 '+content+' / 機能語 '+(plan.length-content);list.replaceChildren();for(const w of plan){const node=document.createElement('span');node.className='cp-audit-word cp-audit-'+w.role;node.textContent=w.text;node.title=(w.role==='content'?'内容語':'機能語')+' · '+w.kind+(w.accent?' · 強勢あり':' · 弱勢');if(w.role==='function'&&w.accent)node.classList.add('cp-audit-accent');list.append(node);}}}
  const bounds=host.getBoundingClientRect(),font=parseFloat(getComputedStyle(host).fontSize)||24,lines=[];let seq=0;
  for(let i=0;i<els.length;i++){
   const el=els[i],w=plan[i];if(!w)continue;
   // Vanish blanks must never reveal syllable stress or connect through a concealed word.
   if(el.querySelector('.text-transparent')||el.classList.contains('text-transparent')){seq+=w.segments.length;continue;}
   let at=0;
   for(const [j,s] of w.segments.entries()){
    const order=seq++,end=at+s.text.length,r=rectFor(el,at,end),n=s.nucleus?rectFor(el,at+s.nucleus[0],at+s.nucleus[1]):r;at=end;
    if(!r.width||!r.height)continue;
    const y=r.top-bounds.top-host.clientTop+host.scrollTop,baseY=y+r.height*.83,peak=(s.height??.1)*r.height*.73;
    let row=lines.find(l=>Math.abs(l.top-y)<4);if(!row){row={top:y,items:[]};lines.push(row);}
    const item={order,x:(n.left+n.right)/2-bounds.left-host.clientLeft+host.scrollLeft,y:baseY-peak,baseline:baseY,left:r.left-bounds.left-host.clientLeft+host.scrollLeft,right:r.right-bounds.left-host.clientLeft+host.scrollLeft,height:s.height??.1,estimated:!!s.estimated||!w.known,breakAfter:j===w.segments.length-1&&/[,;:.!?]["'’”)]*$/.test(w.text)};
    row.items.push(item);
   }
  }
  const width=host.clientWidth,height=Math.max(host.clientHeight,host.scrollHeight);
  layer=svg('svg',{class:'cp-beat-layer',width,height,viewBox:'0 0 '+width+' '+height,'aria-hidden':'true',focusable:'false'});
  for(const row of lines){const groups=[];for(const q of row.items.sort((x,y)=>x.x-y.x)){const last=groups.at(-1);if(!last||q.order!==last.at(-1).order+1)groups.push([q]);else last.push(q);}
   for(const a of groups){if(!a.length)continue;
   const pts=[{x:a[0].left,y:a[0].baseline}];
   for(let i=0;i<a.length;i++){
    const q=a[i],p=a[i-1];if(p&&q.x-p.x>font*.29&&(p.breakAfter||p.height>=.5&&q.height>=.5)){
      pts.push({x:(p.x+q.x)/2,y:p.breakAfter?Math.max(p.baseline,q.baseline):Math.min(p.baseline,q.baseline)-font*.16,estimated:p.estimated||q.estimated});
    }pts.push(q);
   }
   pts.push({x:a.at(-1).right,y:a.at(-1).baseline});
   for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i];if(q.x<=p.x)continue;
    layer.append(svg('path',{d:B.curve([p,q]),class:'cp-beat-path'+(p.estimated||q.estimated?' cp-beat-estimated':'')}));
   }
   }
  }
  host.append(layer);
  if(status){status.hidden=false;status.textContent='高い山：強く・長めに　低い部分：軽く・短めに　（点線＝推定／採点対象外）';}
 }
 const onClick=()=>state.setEnabled(!state.wanted);button.addEventListener('click',onClick);
 // Audio Sync updates only a paint variable on each animation frame. Do not
 // rebuild the measured rhythm geometry for those paint-only changes.
 const geometryStyle=value=>String(value||'').split(';').map(x=>x.trim()).filter(x=>x&&!/^--cp-sync-progress\s*:/.test(x)).join(';');
 const change=new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'?geometryStyle(r.oldValue)!==geometryStyle(r.target.getAttribute('style')):r.type==='characterData'||[...r.addedNodes,...r.removedNodes].some(n=>!(n.nodeType===1&&n.classList.contains('cp-beat-layer')))))queue();});
 change.observe(host,{childList:true,subtree:true,characterData:true,attributes:true,attributeOldValue:true,attributeFilter:['style']});
 const tabObs=new MutationObserver(queue);for(const id of ['tabReading','tabPaced','tabMemo','tabShadowing']){const tab=$(id);if(tab)tabObs.observe(tab,{attributes:true,attributeFilter:['class','aria-pressed']});}if(document.body)tabObs.observe(document.body,{attributes:true,attributeFilter:['class']});
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(queue):null;resize?.observe(host);
 // Ancestor transitions (e.g. the fullscreen pane resizing) can change line
 // wrapping even when the reader has a fixed client height. Follow those
 // geometry changes, then measure once more on the final animation frame.
 const geometryProperty=/^(font-size|font-family|font-weight|line-height|letter-spacing|word-spacing|width|height|min-width|max-width|min-height|max-height|padding(?:-.+)?|margin(?:-.+)?|gap|row-gap|column-gap|flex(?:-.+)?|grid-template-.+|transform)$/;
 const relatedTransition=e=>e.target instanceof Element&&(e.target===host||e.target.contains(host)||host.contains(e.target))&&geometryProperty.test(e.propertyName);
 const millis=value=>String(value).split(',').map(v=>{v=v.trim();return (parseFloat(v)||0)*(v.endsWith('ms')?1:1000)});
 const transitionRun=e=>{if(!state.wanted||!relatedTransition(e))return;const cs=getComputedStyle(e.target),duration=Math.max(0,...millis(cs.transitionDuration)),delay=Math.max(0,...millis(cs.transitionDelay));transitionUntil=Math.max(transitionUntil,performance.now()+Math.min(2000,duration+delay+50));queue();};
 const transitionDone=e=>{if(state.wanted&&relatedTransition(e))queue();};
 document.addEventListener('transitionrun',transitionRun,true);document.addEventListener('transitionend',transitionDone,true);document.addEventListener('transitioncancel',transitionDone,true);
 root.addEventListener('resize',queue);document.fonts?.ready.then(queue);queue();
 return {refresh:queue,enabled:()=>active,setEnabled:v=>state.setEnabled(v),destroy(){dead=true;unsub();cancelAnimationFrame(raf);change.disconnect();tabObs.disconnect();resize?.disconnect();root.removeEventListener('resize',queue);document.removeEventListener('transitionrun',transitionRun,true);document.removeEventListener('transitionend',transitionDone,true);document.removeEventListener('transitioncancel',transitionDone,true);button.removeEventListener('click',onClick);colorInput?.removeEventListener('input',applyColor);clear();host.classList.remove('cp-beat-active');}};
}
root.CopeakReadingBeat={mount,makePlan,createState};
function isEnglish(){if(typeof currentCustomLesson==='undefined'||!currentCustomLesson)return false;
 return /^en(?:[-_]|$)/i.test(String(currentCustomLesson.lang||(!currentCustomLesson.langName?'en-US':'')))||/^english$/i.test(String(currentCustomLesson.langName||''));}
// Keep help inside the existing Rhythm control footprint; the modal is shared
// by the ordinary reader and the fullscreen practice toolbar.
let helpDialog,helpTrigger;
function openRhythmHelp(trigger){
 if(!helpDialog){
  const dialog=document.createElement('dialog');dialog.className='cp-rhythm-help-dialog';dialog.id='cpRhythmHelpDialog';dialog.setAttribute('aria-labelledby','cpRhythmHelpTitle');
  dialog.innerHTML='<div class="cp-rhythm-help-head"><h2 id="cpRhythmHelpTitle">Rhythm Guideとは？</h2><button type="button" class="cp-rhythm-help-zoom" aria-pressed="false">拡大</button><button type="button" class="cp-rhythm-help-close" aria-label="閉じる" autofocus>×</button></div><div class="cp-rhythm-help-image"><img alt="高い山は強く長めに、低い部分は軽く短めに。強弱に気づき、自然な音読から弱く発音される音の聞き取りにつなげます。曲線は音読の目安です。" width="1672" height="941"></div>';
  const img=dialog.querySelector('img'),box=dialog.querySelector('.cp-rhythm-help-image'),zoom=dialog.querySelector('.cp-rhythm-help-zoom');
  img.src=new URL('copeak-rhythm-guide.webp?v=30-0',base).href;
  zoom.addEventListener('click',()=>{const enlarged=box.classList.toggle('is-zoomed');zoom.setAttribute('aria-pressed',String(enlarged));zoom.textContent=enlarged?'全体表示':'拡大';if(!enlarged){box.scrollLeft=0;box.scrollTop=0;}});
  dialog.querySelector('.cp-rhythm-help-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}e.stopPropagation();});
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();dialog.close();}});
  dialog.addEventListener('close',()=>{box.classList.remove('is-zoomed');zoom.setAttribute('aria-pressed','false');zoom.textContent='拡大';box.scrollLeft=0;box.scrollTop=0;if(helpTrigger?.isConnected)helpTrigger.focus({preventScroll:true});});
  document.body.append(dialog);helpDialog=dialog;
 }
 helpTrigger=trigger;if(!helpDialog.open)helpDialog.showModal();
}
function rhythmHelpGroup(button){
 const group=document.createElement('span');group.className='cp-rhythm-control-group';
 button.before(group);group.append(button);
 const help=document.createElement('button');help.type='button';help.className='cp-rhythm-help-trigger';help.title='Rhythm Guideとは？';help.setAttribute('aria-label','Rhythm Guideとは？');help.setAttribute('aria-haspopup','dialog');help.textContent='?';
 help.addEventListener('click',e=>{e.stopPropagation();openRhythmHelp(help);});group.append(help);return group;
}
function init(){const host=$('engContainer'),button=$('cpBeatToggle');if(!host||!button)return;
 rhythmHelpGroup(button);
 const preview=button.dataset.preview==='true',state=createState(button.dataset.startOn==='true');
 root.CopeakReadingBeat.instance=mount({host,button,status:$('cpBeatLegend'),state,available:()=>preview||isEnglish()});
 if(preview)return;
 let full=null,fullHost=null;
 function reconcile(){
  const next=$('fsEngContainer'),overlay=$('fullscreenPreviewOverlay');
  if(next===fullHost)return;
  full?.destroy();full=null;fullHost=next;
  if(!next||!overlay)return;
  // The real fullscreen overlay is recreated on every opening. Its independent toolbar
  // is mounted once and uses the same session state as the normal reader.
  const bar=document.createElement('div');bar.className='cp-rhythm-fs-bar';
  const btn=button.cloneNode(true);btn.id='cpFsRhythmToggle';btn.hidden=true;btn.disabled=false;
  const colorControl=$('cpBeatColorControl').cloneNode(true);colorControl.id='cpFsRhythmColorControl';colorControl.hidden=true;
  const input=colorControl.querySelector('input');input.id='cpFsRhythmColor';
  const status=document.createElement('span');status.className='cp-rhythm-fs-legend';status.hidden=true;status.setAttribute('aria-live','polite');
  bar.append(btn,colorControl,status);rhythmHelpGroup(btn);overlay.firstElementChild.after(bar);
  full=mount({host:next,button:btn,status,colorInput:input,colorControl,audit:null,state,selector:'.fs-pronounce-word',available:isEnglish});
 }
 const observer=new MutationObserver(reconcile);observer.observe(document.body,{childList:true});reconcile();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(window);


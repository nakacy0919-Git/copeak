/* Copeak V24: optional text-only rhythm overlay for the existing Read mode.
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
function mount({host,button,status,colorInput=$('cpBeatColor'),colorControl=$('cpBeatColorControl'),audit=$('cpBeatAudit'),available=()=>true,startOn=false}){
 let wanted=startOn,active=false,loading=false,raf=0,layer=null,signature='',plan=[],B=null,dead=false;
 const colorKey='copeak-beat-color-v25',defaultColor='#d7788a';
 function color(v){return /^#[0-9a-f]{6}$/i.test(v||'')?v:defaultColor;}
 let chosen=defaultColor;try{chosen=color(localStorage.getItem(colorKey));}catch(_){}if(colorInput)colorInput.value=chosen;
 const applyColor=()=>{chosen=color(colorInput?.value);host.style.setProperty('--cp-beat-color',chosen);try{localStorage.setItem(colorKey,chosen);}catch(_){}};
 colorInput?.addEventListener('input',applyColor);host.style.setProperty('--cp-beat-color',chosen);
 function clear(){layer?.remove();layer=null;}
 function queue(){if(dead||raf)return;raf=requestAnimationFrame(()=>{raf=0;sync();});}
 function sync(){
  const allow=available();button.hidden=!allow;
  if(!allow||!wanted){active=false;if(colorControl)colorControl.hidden=true;if(audit)audit.hidden=true;clear();host.classList.remove('cp-beat-active');button.setAttribute('aria-pressed','false');if(status)status.hidden=true;return;}
  if(!B){if(loading)return;loading=true;button.disabled=true;if(status){status.hidden=false;status.textContent='強勢辞書を読み込み中…';}
   engine().then(x=>{if(dead)return;B=x;loading=false;button.disabled=false;queue();}).catch(e=>{loading=false;wanted=false;button.disabled=false;if(status){status.hidden=false;status.textContent=e.message;} });return;}
  active=true;if(colorControl)colorControl.hidden=false;if(audit)audit.hidden=false;host.classList.add('cp-beat-active');button.setAttribute('aria-pressed','true');
  draw();
 }
 function draw(){
  clear();const els=[...host.querySelectorAll('.pace-word')];
  if(!els.length||!host.clientWidth||!host.getClientRects().length)return;
  const words=els.map(x=>x.textContent.trim()),key=JSON.stringify(words);
  if(key!==signature){signature=key;plan=makePlan(B,words);if(audit){const list=audit.querySelector('.cp-audit-words');const count=audit.querySelector('.cp-audit-count');const content=plan.filter(w=>w.role==='content').length;count.textContent='内容語 '+content+' / 機能語 '+(plan.length-content);list.replaceChildren();for(const w of plan){const node=document.createElement('span');node.className='cp-audit-word cp-audit-'+w.role;node.textContent=w.text;node.title=(w.role==='content'?'内容語':'機能語')+' · '+w.kind+(w.accent?' · 強勢あり':' · 弱勢');if(w.role==='function'&&w.accent)node.classList.add('cp-audit-accent');list.append(node);}}}
  const bounds=host.getBoundingClientRect(),font=parseFloat(getComputedStyle(host).fontSize)||24,lines=[];
  for(let i=0;i<els.length;i++){
   const el=els[i],w=plan[i];if(!w)continue;
   let at=0;
   for(const [j,s] of w.segments.entries()){
    const end=at+s.text.length,r=rectFor(el,at,end),n=s.nucleus?rectFor(el,at+s.nucleus[0],at+s.nucleus[1]):r;at=end;
    if(!r.width||!r.height)continue;
    const y=r.top-bounds.top+host.scrollTop,baseY=y+r.height*.83,peak=(s.height??.1)*r.height*.73;
    let row=lines.find(l=>Math.abs(l.top-y)<4);if(!row){row={top:y,items:[]};lines.push(row);}
    const item={x:(n.left+n.right)/2-bounds.left+host.scrollLeft,y:baseY-peak,baseline:baseY,left:r.left-bounds.left+host.scrollLeft,right:r.right-bounds.left+host.scrollLeft,height:s.height??.1,estimated:!!s.estimated||!w.known,breakAfter:j===w.segments.length-1&&/[,;:.!?]["'’”)]*$/.test(w.text)};
    row.items.push(item);
   }
  }
  const width=host.clientWidth,height=Math.max(host.clientHeight,host.scrollHeight);
  layer=svg('svg',{class:'cp-beat-layer',width,height,viewBox:'0 0 '+width+' '+height,'aria-hidden':'true',focusable:'false'});
  for(const row of lines){const a=row.items.sort((x,y)=>x.x-y.x);if(!a.length)continue;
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
  host.append(layer);
  if(status){status.hidden=false;status.textContent='高い山＝第一強勢　中くらい＝第二強勢　低い線＝弱勢　点線＝推定（採点対象外）';}
 }
 const onClick=()=>{wanted=!wanted;queue();};button.addEventListener('click',onClick);
 const change=new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'||r.type==='characterData'||[...r.addedNodes,...r.removedNodes].some(n=>!(n.nodeType===1&&n.classList.contains('cp-beat-layer')))))queue();});
 change.observe(host,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['style']});
 const tab=$('tabReading');const tabObs=new MutationObserver(queue);if(tab)tabObs.observe(tab,{attributes:true,attributeFilter:['class','aria-pressed']});
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(queue):null;resize?.observe(host);
 root.addEventListener('resize',queue);document.fonts?.ready.then(queue);queue();
 return {refresh:queue,enabled:()=>active,setEnabled:v=>{wanted=!!v;queue();},destroy(){dead=true;cancelAnimationFrame(raf);change.disconnect();tabObs.disconnect();resize?.disconnect();root.removeEventListener('resize',queue);button.removeEventListener('click',onClick);colorInput?.removeEventListener('input',applyColor);clear();host.classList.remove('cp-beat-active');}};
}
root.CopeakReadingBeat={mount,makePlan};
function init(){const host=$('engContainer'),button=$('cpBeatToggle');if(!host||!button)return;
 root.CopeakReadingBeat.instance=mount({host,button,status:$('cpBeatLegend'),startOn:button.dataset.startOn==='true',available:()=>{
 if(button.dataset.preview==='true')return true;
 if(typeof currentMode==='undefined'||currentMode!=='reading'||typeof currentCustomLesson==='undefined'||!currentCustomLesson)return false;
 return /^en(?:[-_]|$)/i.test(String(currentCustomLesson.lang||(!currentCustomLesson.langName?'en-US':'')))||/^english$/i.test(String(currentCustomLesson.langName||''));}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(window);

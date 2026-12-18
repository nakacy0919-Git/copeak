(function(){
'use strict';
const {pair,node,button}=CopeakPairs;
const $=id=>document.getElementById(id);
function paint(full=false){
 const box=$(full?'fsEngContainer':'engContainer'),legacy=$(full?'fsJpnContainer':'jpnWrapper'),l=currentCustomLesson;
 if(!box||!legacy)return;
 legacy.classList.remove('spReplaced');
 box.classList.remove('spPaired','spShown');
 if(!l?.jpn?.trim()||l.writingCycle||box.querySelector('.wc-paragraph'))return;
 const {english,japanese,matched}=pair(l.eng,l.jpn);
 const tokens=[...box.querySelectorAll(full?'.fs-pronounce-word':'.pace-word')];
 const ends=[];let offset=0;
 const valid=matched&&l.type!=='dialogue'&&english.every(line=>{
   for(const w of line.split(/\s+/))if(tokens[offset++]?.textContent!==w)return false;
   ends.push(tokens[offset-1]);return true;
 })&&offset===tokens.length;
 function translation(text){
   const t=node('span','spLine');t.lang='ja';t.dataset.jp=text;
   t.setAttribute('aria-label',text);return t;
 }
 if(valid)ends.forEach((last,i)=>last.after(translation(japanese[i])));
 else if(!matched||l.type==='dialogue'){
   box.append(translation(l.jpn));
 }else if(!full&&currentMode==='memo'){
   const br=[...box.querySelectorAll('br + br')];
   if(br.length===english.length-1){
     br.forEach((b,i)=>b.before(translation(japanese[i])));
     box.append(translation(japanese.at(-1)));
   }else box.append(translation(l.jpn));
 }else box.append(translation(l.jpn));
 box.classList.add('spPaired');
 legacy.classList.add('spReplaced');
 if(full){
   let shown=!$('jpnWrapper').classList.contains('hidden');
   const toggle=button('',()=>{shown=!shown;sync()});
   function sync(){box.classList.toggle('spShown',shown);toggle.textContent=shown?'訳を隠す':'訳を表示';toggle.setAttribute('aria-pressed',String(shown))}
   box.before(toggle);sync();
 }else syncMain();
}
function syncMain(){
 const shown=!$('jpnWrapper').classList.contains('hidden');
 $('engContainer').classList.toggle('spShown',shown);
 $('toggleJpnBtn').setAttribute('aria-pressed',String(shown));
}
new MutationObserver(syncMain).observe($('jpnWrapper'),{attributes:true,attributeFilter:['class']});
const render=renderTargetText;
renderTargetText=function(){const r=render.apply(this,arguments);paint();return r};
const fullscreen=openFullscreenPreview;
openFullscreenPreview=function(){const r=fullscreen.apply(this,arguments);paint(true);return r};

let active=null,showJa=true;
function close(restore=false){
 if(!active)return;
 const {panel,holder,trigger}=active;active=null;
 panel.remove();holder.closest('.cpr-main')?.classList.remove('spViewing');
 holder.querySelector('.spSelected')?.classList.remove('spSelected');
 if(restore&&trigger.isConnected)trigger.focus({preventScroll:true});
}
function show(holder,index){
 const cards=[...holder.querySelectorAll('.cpr-lesson')],card=cards[index];
 if(!card?.spLesson)return;
 const l=card.spLesson,mission=l.writingCycleMission;
 const host=holder.closest('dialog')||holder.closest('.cpr-main');
 if(active&&active.holder!==holder)close();
 const panel=active?.panel||node('section','spPreview');
 panel.setAttribute('aria-label','教材プレビュー');
 const first=!active;active={panel,holder,trigger:card.querySelector('.cpr-title')};
 if(!host.matches('dialog'))host.classList.add('spViewing');
 holder.querySelector('.spSelected')?.classList.remove('spSelected');
 card.classList.add('spSelected');
 const top=node('div','spTop'),text=node('div','spText'),foot=node('div','spActions');
 const quit=button('閉じる ×',()=>close(true));
 top.append(node('small','','PREVIEW　'+(index+1)+' / '+cards.length),quit);
 const title=node('h3','spHeading',mission?'Writing Cycle':l.title);
 title.setAttribute('aria-live','polite');
 const hasJa=!!(mission||l.jpn?.trim());
 function line(en,ja){
   const row=node('div','spUnit');row.append(node('p','spEnglish',en));
   if(ja)row.append(node('p','spJapanese',ja));text.append(row);
 }
 if(mission){
   for(const a of mission.articles){
     text.append(node('h4','',a.title));
     for(const p of a.paragraphs)line(p.base.en,p.base.ja);
   }
 }else{
   const en=l.type==='dialogue'&&l.dialogue?.length?l.dialogue.map(d=>(d.speaker?d.speaker+': ':'')+d.text).join('\n'):l.eng;
   const data=pair(en,l.jpn);
   if(data.matched)data.english.forEach((s,i)=>line(s,data.japanese[i]));
   else line(en,l.jpn);
 }
 const toggle=button('',()=>{showJa=!showJa;update()});
 function update(){
   text.classList.toggle('spNoJa',!showJa);
   toggle.textContent=showJa?'訳を隠す':'訳を表示';
   toggle.setAttribute('aria-pressed',String(showJa));
 }
 update();if(hasJa)top.insertBefore(toggle,quit);
 function step(delta){
   show(holder,index+delta);
   cards[index+delta].scrollIntoView({block:'nearest'});
   panel.querySelector(delta>0?'.spNext':'.spPrev')?.focus({preventScroll:true});
 }
 const prev=button('← 前へ',()=>step(-1)),next=button('次へ →',()=>step(1));
 prev.classList.add('spPrev');next.classList.add('spNext');prev.disabled=!index;next.disabled=index===cards.length-1;
 const go=card.querySelector('.cpr-open');
 foot.append(prev,next,button(go.textContent,()=>go.click()));
 panel.replaceChildren(top,title,text,foot);
 if(first){host.append(panel);if(matchMedia('(max-width:700px)').matches)quit.focus({preventScroll:true})}
}
function bind(holder,item,l,title,open){
 item.spLesson=l;
 const launch=open.onclick;
 open.onclick=()=>{close();launch()};
 title.title='本文をプレビュー';title.onclick=()=>show(holder,[...holder.children].indexOf(item));
 item.onclick=e=>{if(!e.target.closest('button,a,input,select'))title.click()};
}
document.addEventListener('keydown',e=>{
 if(active&&e.key==='Escape'){e.preventDefault();close(true)}
});
document.addEventListener('close',e=>{if(e.target.id==='cprFolderDialog')close()},true);
window.CopeakPreview={bind,close};
})();

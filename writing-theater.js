/* Writing Theater: preserve native word nodes, scoring and Classroom bridge. */
(function(){
'use strict';
const lib=window.CopeakWritingModels;
if(!lib)return;
const norm=s=>String(s||'').trim().replace(/\s+/g,' ');
function decorate(id,selector){
 const container=document.getElementById(id);
 if(!container)return;
 const lesson=typeof currentCustomLesson!=='undefined'?currentCustomLesson:null;
 const model=lesson&&lesson.type!=='dialogue'&&lib.models.find(m=>norm(m.zones.map(z=>z.text).join(' '))===norm(lesson.eng));
 container.classList.remove('wt-reader');
 if(!model)return;
 const words=Array.from(container.querySelectorAll(selector));
 const expected=model.zones.flatMap(z=>z.text.split(/\s+/));
 // Keep native word boundaries and events intact in both reading views.
 if(words.length!==expected.length||words.some((w,i)=>w.textContent!==expected[i]))return;
 const fragment=document.createDocumentFragment();
 let offset=0;
 model.zones.forEach((z,i)=>{
  const role=lib.roles[z.role], box=document.createElement('section');
  box.className='wt-zone wt-'+role[2];
  box.dataset.label=String(i+1).padStart(2,'0')+'  '+role[0]+'  /  '+role[1];
  box.setAttribute('aria-label',role[0]+' '+role[1]);
  // Generated display text is outside native English word nodes and textContent.
  if(z.ja){box.dataset.ja=z.ja;box.setAttribute('aria-description',z.ja);}
  const n=z.text.split(/\s+/).length;
  for(let j=0;j<n;j++){if(j)box.append(document.createTextNode(' '));box.append(words[offset++]);}
  fragment.append(box);
 });
 container.replaceChildren(fragment);container.classList.add('wt-reader');
}
if(typeof renderTargetText==='function'){
 const original=renderTargetText;
 renderTargetText=function(){const result=original.apply(this,arguments);decorate('engContainer','.pace-word');return result;};
}
if(typeof openFullscreenPreview==='function'){
 const original=openFullscreenPreview;
 openFullscreenPreview=function(){const result=original.apply(this,arguments);decorate('fsEngContainer','.fs-pronounce-word');return result;};
}
})();

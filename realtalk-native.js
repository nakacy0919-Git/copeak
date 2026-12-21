/* RealTalk catalog adapter. Reading, microphone, scoring and history are owned by Copeak. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 root.CopeakRealTalkNative=api;api.install();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const levels={e:'小学生',j:'中学生',h:'高校生'};
 const folderId='__copeak_realtalk__';
 function lessonFromScene(scene,role='all'){
  if(!scene||!levels[scene.level]||!Array.isArray(scene.turns)||!['all','A','B'].includes(role))throw Error('Invalid scene');
  const selected=scene.turns.filter(t=>role==='all'||t.speakerId===role);
  if(!selected.length)throw Error('No utterances');
  const dialogue=selected.map(t=>({speaker:scene.roles.find(r=>r.id===t.speakerId).label,speakerId:t.speakerId,text:t.en,focusRanges:(t.targetRanges||[]).map(([a,b])=>[a,b,-1,0,1])}));
  const eng=dialogue.map(t=>t.text).join('\n');
  return {sourceId:'realtalk-native-'+scene.id+'-'+role,realtalkSceneId:scene.id,realtalkRole:role,
   title:'RealTalk｜'+scene.title+(role==='all'?'':'（'+scene.roles.find(r=>r.id===role).label+'）'),
   type:'dialogue',dialogue,eng,jpn:selected.map(t=>scene.roles.find(r=>r.id===t.speakerId).label+'：'+t.ja).join('\n'),
   lang:'en-US',langName:'🇺🇸 English (US)',folderId,copeakLibrary:true,isPreset:true,schoolLevel:levels[scene.level],levelLabel:scene.levelLabel,tags:['RealTalk',scene.category],
   wordCount:eng.trim().split(/\s+/).length,scoreExclusions:[],history:[],createdAt:Date.now()};
 }
 let dialog,manifest,catalog,level='j',category='all',page=0,term='',selected=null,packCache=new Map(),busy=false,selection=0;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
 const $=id=>document.getElementById(id);
 const btn=(text,action,cls='rt-native-button')=>{const b=el('button',cls,text);b.type='button';b.onclick=action;return b};
 function status(text){$('rtn-status').textContent=text}
 async function json(path){const res=await fetch('./data/realtalk/'+path,{cache:'force-cache'});if(!res.ok)throw Error('教材を取得できません');return res.json()}
 function mount(){
  if(dialog)return;
  dialog=el('dialog','rt-native-dialog');dialog.id='rtNativeDialog';dialog.setAttribute('aria-label','RealTalk 教材ライブラリ');
  dialog.innerHTML='<header class="rt-native-head"><div><strong>Copeak RealTalk</strong><small>会話教材ライブラリ</small></div><button type="button" id="rtn-close" aria-label="閉じる">×</button></header><div class="rt-native-body"><aside class="rt-native-filter"><div id="rtn-levels" class="rt-native-levels"></div><input id="rtn-search" type="search" placeholder="場面・表現を検索" aria-label="場面・表現を検索"><div id="rtn-categories"></div></aside><section class="rt-native-main"><div id="rtn-status" role="status"></div><div id="rtn-list"></div><div id="rtn-pages"></div><section id="rtn-preview" hidden></section></section></div>';
  document.body.append(dialog);$('rtn-close').onclick=()=>dialog.close();$('rtn-search').oninput=e=>{term=e.target.value;page=0;selected=null;selection++;render()};
  dialog.addEventListener('close',()=>{selection++});
 }
 function filters(){
  $('rtn-levels').replaceChildren(...Object.entries(levels).map(([id,name])=>{const b=btn(name,()=>{level=id;category='all';page=0;selected=null;selection++;filters();render()});b.setAttribute('aria-pressed',String(level===id));return b}));
  $('rtn-categories').replaceChildren(...[{category:'all',label:'すべて',count:manifest.levels[level]},...manifest.packs.map(p=>({category:p.category,label:p.category,count:p.levels[level]}))].map(p=>{const b=btn(p.label+' '+p.count,()=>{category=p.category;page=0;selected=null;selection++;filters();render()});b.setAttribute('aria-pressed',String(category===p.category));return b}));
 }
 function render(){
  if(!catalog)return;
  $('rtn-preview').hidden=true;$('rtn-list').hidden=false;$('rtn-pages').hidden=false;
  const q=term.trim().toLowerCase();const rows=catalog.filter(s=>s.level===level&&(category==='all'||s.category===category)&&(!q||[s.title,s.setting,s.category,s.targetExpression].join(' ').toLowerCase().includes(q)));
  const pages=Math.max(1,Math.ceil(rows.length/8));page=Math.min(page,pages-1);status(rows.length+' 教材 / 全 '+catalog.length+' 教材');
  $('rtn-list').replaceChildren(...rows.slice(page*8,page*8+8).map(s=>{const b=btn('',()=>preview(s),'rt-native-scene');b.append(el('small','',s.setting+' · '+s.turnCount+'発話'),el('strong','',s.title),el('span','',s.targetExpression));return b}));
  if(!rows.length)$('rtn-list').append(el('p','','該当する会話教材がありません。'));
  const prev=btn('‹ 前へ',()=>{page--;render()}),next=btn('次へ ›',()=>{page++;render()});prev.disabled=page===0;next.disabled=page>=pages-1;$('rtn-pages').replaceChildren(prev,el('span','',(page+1)+' / '+pages),next);
 }
 function highlight(parent,t){let pos=0;for(const [a,b] of t.targetRanges||[]){parent.append(document.createTextNode(t.en.slice(pos,a)),el('mark','',t.en.slice(a,b)));pos=b}parent.append(document.createTextNode(t.en.slice(pos)))}
 async function preview(entry){
  const token=++selection;status('会話を取得中…');
  try{
   if(!manifest.packs.some(p=>p.file===entry.file))throw Error('Invalid pack');
   if(!packCache.has(entry.file))packCache.set(entry.file,await json(entry.file));
   const scene=packCache.get(entry.file).scenes.find(s=>s.id===entry.id);if(!scene)throw Error('Missing scene');
   if(token!==selection||!dialog.open)return;
   selected=scene;status('');$('rtn-list').hidden=true;$('rtn-pages').hidden=true;
   const section=$('rtn-preview');section.hidden=false;section.replaceChildren();
   const head=el('div','rt-native-preview-head');head.append(btn('‹ 一覧',()=>{selected=null;render()}),el('h2','',scene.title),el('span','',scene.turns.length+' 発話'));
   const list=el('div','rt-native-turns');
   for(const t of scene.turns){const row=el('div','rt-native-turn '+(t.speakerId==='A'?'rt-native-a':'rt-native-b'));const en=el('p','rt-native-en');highlight(en,t);const text=el('div','');text.append(en,el('p','rt-native-ja',t.ja));row.append(el('span','rt-native-speaker',scene.roles.find(r=>r.id===t.speakerId).label),text);list.append(row)}
   const actions=el('div','rt-native-actions');actions.append(btn('二役を通しで音読する',()=>launch(scene,'all'),'rt-native-primary'));
   for(const role of scene.roles)actions.append(btn(role.label+'だけ音読',()=>launch(scene,role.id)));
   const transfer=catalog.find(e=>e.level===scene.level&&e.coreSceneId!==scene.coreSceneId&&e.targetExpression.toLowerCase()===scene.targetExpression.toLowerCase());if(transfer)actions.append(btn('同じ表現を別の場面で',()=>preview(transfer)));
   const note=el('small','rt-native-note','Copeak標準のRead・Paced・Vanish、Accuracy・WPMを利用します。片役音読は選んだ役の英文だけを採点します。');
   section.append(head,list,actions,note);
  }catch(err){if(token===selection)status('教材を読み込めませんでした。再度選択してください。')}
 }
 function persist(lesson){
  return new Promise((resolve,reject)=>{
   if(typeof db==='undefined'||!db){reject(Error('教材保存領域の準備中です。'));return}
   const tx=db.transaction('CustomLessons','readwrite'),store=tx.objectStore('CustomLessons'),req=store.getAll();let saved;
   req.onsuccess=()=>{const old=req.result.find(l=>l.sourceId===lesson.sourceId);saved=old?{...old,...lesson,id:old.id,history:old.history||[],lastPracticed:old.lastPracticed||null,createdAt:old.createdAt||lesson.createdAt}:lesson;
    const put=old?store.put(saved):store.add(saved);put.onsuccess=()=>{saved.id=put.result}};
   tx.oncomplete=()=>resolve(saved);tx.onerror=tx.onabort=()=>reject(Error('教材を保存できませんでした。'));
  });
 }
 async function launch(scene,role){
  if(busy)return;if(typeof isMainRecording!=='undefined'&&isMainRecording){status('録音を終了してから教材を選んでください。');return}
  busy=true;const buttons=[...$('rtn-preview').querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  try{
   const lesson=await persist(lessonFromScene(scene,role));
   if(typeof getLibraryFolders==='function'&&typeof saveLibraryFolders==='function'){const folders=getLibraryFolders();if(!folders.some(f=>f.id===folderId))saveLibraryFolders([...folders,{id:folderId,name:'RealTalk',system:true}])}
   if(typeof startCustomLesson!=='function')throw Error('Copeakの音読画面を起動できません。');
   dialog.close();startCustomLesson(lesson);
  }catch(e){status(e.message||'教材の起動に失敗しました。')}
  finally{busy=false;buttons.forEach(b=>b.disabled=false)}
 }
 async function open(){
  if(typeof isMainRecording!=='undefined'&&isMainRecording){if(typeof showMsg==='function')showMsg('録音を終了してから教材を選択してください。');return}
  mount();if(!dialog.open)dialog.showModal();if(catalog){filters();if(selected){const e=catalog.find(s=>s.id===selected.id);if(e)preview(e);else render()}else render();return}
  status('教材を読み込み中…');
  try{manifest=await json('manifest.json');if(manifest.catalog!=='catalog-v1.json'||!Array.isArray(manifest.packs))throw Error('Invalid manifest');catalog=await json(manifest.catalog);if(catalog.length!==manifest.totalScenes)throw Error('Invalid catalog');filters();render()}
  catch(e){status('教材一覧を取得できませんでした。閉じてもう一度開いてください。')}
 }
 function install(){
  function ready(){
   const header=$('learningHeader'),title=$('learningTitle');
   if(header&&!$('rtn-learning-back')){const b=btn('RealTalk 教材',open,'rt-native-learning-back');b.id='rtn-learning-back';b.hidden=true;title?.insertAdjacentElement('beforebegin',b);
    const refresh=()=>{b.hidden=!(typeof currentCustomLesson!=='undefined'&&currentCustomLesson?.realtalkSceneId)};
    if(title)new MutationObserver(refresh).observe(title,{childList:true,characterData:true,subtree:true});refresh();
   }
   if(new URLSearchParams(location.search).get('realtalk')==='1'){const url=new URL(location.href);url.searchParams.delete('realtalk');history.replaceState(null,'',url.pathname+url.search+url.hash);open()}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
 }
 return {lessonFromScene,open,install};
});

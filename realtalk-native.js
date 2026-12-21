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
  const dialogue=selected.map(t=>({speaker:scene.roles.find(r=>r.id===t.speakerId).label,speakerId:t.speakerId,ja:t.ja,text:t.en,focusRanges:(t.targetRanges||[]).map(([a,b])=>[a,b,-1,0,1])}));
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
 const portraits={
  '客':[1,7,4,14],'店員':[0,12,6,6],'販売員':[6,5],'道を尋ねる人':[9,15],'案内する人':[8,5],
  '友達A':[3,1,14,7],'友達B':[4,15,5,11],'お願いする人':[3,4,7],'相手':[2,5,13],
  '探す人':[7,1,14],'係員・友人':[8,5],'拾った人':[13,15],'予約する人':[1,9],'受付担当':[2,10],
  '日本の生徒':[3,1],'交流相手':[14,15,4],'困っている人':[11,3],'サポート担当':[10]
 };
 function icon(index,person=false){
  const n=el('i',person?'rt-icon rt-face':'rt-icon');n.setAttribute('aria-hidden','true');
  n.style.backgroundPosition=(index%4*100/3)+'% '+(Math.floor(index/4)*100/3)+'%';return n;
 }
 const extraFile='encounters-v2.json';
 const genres=['yoga','gym','phone','family','club','airport','exchange'];
 const latest=['library', 'bike', 'salon', 'post', 'radio', 'garden', 'film', 'clay'], specialists=['司書', '整備士', '美容師', '郵便局員', '司会者', '栽培担当', '監督', '陶芸家'];
 let fresh=true;
 function newIcon(i,person=false){
  const n=icon(i%16,person);n.classList.add(i>=16?'rt-cast3':'rt-cast2');return n;
 }
 function avatar(id,label){
  if(specialists.includes(label))return newIcon(16+specialists.indexOf(label),true);
  if(latest.includes(id.split('-')[1]))return icon([1,3,14,7,4,15,11,9][latest.indexOf(id.split('-')[1])],true);
  const cast={'ヨガ講師':0,'トレーナー':1,'受付':2,'電話をかける人':3,'保護者':4,'キャプテン':5,'空港職員':6,'留学生':7};
  if(Object.hasOwn(cast,label))return newIcon(cast[label],true);
  const people={'受講生':[7,3,14,5],'利用者':[4,7,5,14],'担任':[2],'部員':[1,4,11,3],'パートリーダー':[14],'チームメイト':[15],'旅行者':[1,9,5,7]};
  if(people[label])return icon(people[label][(Number(id.split('-')[2])-1)%people[label].length],true);
  const pool=portraits[label]||[5],i=Number(id.split('-')[2]||1)-1;
  return icon(pool[i%pool.length]??pool[0],true);
 }
 function sceneIcon(s){
  if(latest.includes(s.id.split('-')[1]))return newIcon(24+latest.indexOf(s.id.split('-')[1]));
  if(genres.includes(s.id.split('-')[1])){
   if(s.title.includes('スーツケース'))return newIcon(15);
   if(/吹奏楽|バスケ/.test(s.title))return icon(8);
   return newIcon(8+genres.indexOf(s.id.split('-')[1]));
  }
  const match=[[/パン屋/,10],[/アイス/,11],[/映画/,12],[/傘/,13],[/水筒/,14],[/写真/,15],[/サッカー|バスケ/,8],[/パソコン|ゲーム/,9],[/買い物/,4],[/図書館|講義室/,3]].find(([re])=>re.test(s.title));
  return icon(match?match[1]:manifest.packs.findIndex(p=>p.category===s.category));
 }
 function mount(){
  if(dialog)return;
  dialog=el('dialog','rt-native-dialog');dialog.id='rtNativeDialog';dialog.setAttribute('aria-label','RealTalk 教材ライブラリ');
  dialog.innerHTML=`<header><strong>Copeak <em>RealTalk</em></strong><div id="rtn-levels"></div>
   <label><input id="rtn-search" type="search" placeholder="場面・英語表現・和訳を検索" aria-label="場面・表現を検索"></label>
   <button type="button" id="rtn-close" aria-label="閉じる">×</button></header>
   <div class="rt-body"><aside id="rtn-categories"></aside>
   <section class="rt-results"><div id="rtn-status" role="status"></div><div id="rtn-list"></div><div id="rtn-pages"></div></section>
   <section id="rtn-preview" aria-label="会話プレビュー"></section></div>`;
  document.body.append(dialog);$('rtn-close').onclick=()=>dialog.close();
  $('rtn-search').oninput=e=>{term=e.target.value;page=0;render()};
  dialog.addEventListener('close',()=>{selection++;revision++;clearTimeout(timer)});
 }
 function filters(){
  $('rtn-levels').replaceChildren(...Object.entries(levels).map(([id,name])=>{
   const b=btn(name,()=>{level=id;if(!catalog.some(e=>e.level===id&&e.category===category))category='all';page=0;filters();render()});b.setAttribute('aria-pressed',String(level===id));return b}));
  const tabs=el('div','rt-groups');
  for(const mode of [true,2,false]){
   const tab=btn(mode===true?'新着':mode?'特集':'定番',()=>{fresh=mode;category='all';page=0;filters();render()});
   tab.setAttribute('aria-pressed',String(fresh===mode));tabs.append(tab);
  }
  const visible=manifest.packs.filter(p=>(p.extra||false)===fresh&&(!p.extra||p.levels[level]));
  $('rtn-categories').replaceChildren(tabs,...[{category:'all'},...visible].map((p,i)=>{
   const b=btn('',()=>{category=p.category;page=0;filters();render()});
   b.append(i?(p.extra?newIcon(p.sprite):icon(i-1)):el('span','rt-grid','▦'),el('span','',i?p.category:'すべて'));
   b.setAttribute('aria-pressed',String(category===p.category));return b}));
 }
 let revision=0,timer;
 const normalize=str=>str.normalize('NFKC').toLowerCase().replace(/[’‘']/g,'').replace(/\s+/g,' ').trim();
 function pack(file){
  if(!manifest.packs.some(p=>p.file===file))throw Error('Invalid pack');
  if(!packCache.has(file))packCache.set(file,json(file).then(p=>new Map(p.scenes.map(s=>[s.id,s]))).catch(e=>{packCache.delete(file);throw e}));
  return packCache.get(file);
 }
 function render(preferred){
  if(!catalog)return;
  const rev=++revision,q=normalize(term);selection++;clearTimeout(timer);
  const rows=catalog.filter(s=>s.level===level&&(category==='all'||s.category===category));
  const group=s=>s.file!==extraFile?false:latest.includes(s.id.split('-')[1])?true:2;
  rows.sort((a,b)=>Number(group(b)===fresh)-Number(group(a)===fresh));
  if(!q)return results(rows,preferred);
  status('検索中…');$('rtn-preview').replaceChildren();$('rtn-list').replaceChildren();$('rtn-pages').replaceChildren();
  timer=setTimeout(async()=>{
   const files=[...new Set(rows.map(s=>s.file))],data=new Map();
   await Promise.allSettled(files.map(async f=>data.set(f,await pack(f))));
   if(rev!==revision||!dialog.open)return;
   const matches=rows.filter(s=>{
    const scene=data.get(s.file)?.get(s.id);
    const body=normalize([s.title,s.category,s.setting,s.targetExpression,...(scene?.turns||[]).flatMap(t=>[t.en,t.ja])].join(' '));
    return body.includes(q)||q.split(' ').every(word=>body.includes(word));
   });
   results(matches,preferred);
   if(data.size<files.length)status('一部の本文を検索できませんでした');
  },180);
 }
 function results(rows,preferred){
  const size=6,pages=Math.max(1,Math.ceil(rows.length/size));
  const index=rows.findIndex(s=>s.id===preferred);
  page=index<0?Math.min(page,pages-1):Math.floor(index/size);
  status((category==='all'?'すべて':category)+'　'+rows.length+'件');
  const slice=rows.slice(page*size,page*size+size);
  $('rtn-list').replaceChildren(...slice.map(s=>{
   const b=btn('',()=>preview(s),'rt-native-scene');b.dataset.scene=s.id;
   const copy=el('span','rt-copy');copy.append(el('strong','',s.title.replace('｜',' · ')),el('small','',s.targetExpression));
   b.append(sceneIcon(s),copy);return b}));
  $('rtn-list').scrollTop=0;
  const prev=btn('‹ 前へ',()=>{page--;render()}),next=btn('次へ ›',()=>{page++;render()});
  prev.disabled=page===0;next.disabled=page>=pages-1;
  $('rtn-pages').replaceChildren(prev,el('span','',(page+1)+' / '+pages),next);
  if(rows.length)preview(rows[index]||slice[0]);
  else{selected=null;$('rtn-preview').replaceChildren(el('p','','該当する会話がありません。'),btn('検索をクリア',()=>{term=$('rtn-search').value='';render()}))}
 }
 function highlight(parent,t){let pos=0;for(const [a,b] of t.targetRanges||[]){parent.append(document.createTextNode(t.en.slice(pos,a)),el('mark','',t.en.slice(a,b)));pos=b}parent.append(document.createTextNode(t.en.slice(pos)))}
 async function preview(entry){
  const token=++selection,section=$('rtn-preview');
  for(const b of $('rtn-list').children)b.setAttribute('aria-pressed',String(b.dataset.scene===entry.id));
  section.replaceChildren(el('p','','会話を読み込み中…'));
  try{
   const scene=(await pack(entry.file)).get(entry.id);if(!scene)throw Error('Missing scene');
   if(token!==selection||!dialog.open)return;
   selected=scene;
   const head=el('div','rt-head');head.append(sceneIcon(scene),el('h2','',scene.title),el('small','',scene.turns.length+'発話'));
   const list=el('div','rt-turns');
   for(const t of scene.turns){
    const role=scene.roles.find(r=>r.id===t.speakerId).label;
    const row=el('div','rt-turn rt-'+t.speakerId),en=el('p','rt-en');highlight(en,t);
    const copy=el('div','');copy.append(en,el('p','rt-ja',t.ja));
    const who=el('div','rt-who');who.append(avatar(scene.id,role),el('span','',role));row.append(who,copy);list.append(row);
   }
   const actions=el('div','rt-actions');actions.append(btn('二役を通しで音読する',()=>launch(scene,'all'),'rt-native-primary'));
   for(const role of scene.roles)actions.append(btn(role.label+'だけ音読',()=>launch(scene,role.id)));
   actions.append(btn('タイムミッション',()=>window.RealTalkMission.open(scene),'rt-mission-btn'));
   const related=catalog.filter(e=>e.level===level&&normalize(e.targetExpression)===normalize(scene.targetExpression));
   const start=related.findIndex(e=>e.id===scene.id);
   const transfer=related.slice(start+1).concat(related.slice(0,start)).find(e=>e.coreSceneId!==scene.coreSceneId);
   if(transfer)head.append(btn('別の場面へ →',()=>{category='all';term=$('rtn-search').value=scene.targetExpression;filters();render(transfer.id)},'rt-transfer'));
   section.replaceChildren(head,list,actions);
   section.getAnimations?.().forEach(a=>a.cancel());
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)section.animate?.([{transform:'translateX(32px)',opacity:.5},{transform:'none',opacity:1}],{duration:220,easing:'ease-out'});
  }catch(err){if(token===selection)section.replaceChildren(btn('会話の読み込みを再試行',()=>preview(entry)))}
 }
 function attachExtra(packData){
  const {scenes}=packData;
  packCache.set(extraFile,Promise.resolve(new Map(scenes.map(s=>[s.id,s]))));
  for(const [i,key] of [...latest,...genres].entries()){
   const subset=scenes.filter(s=>s.id.startsWith('rt-'+key+'-'));
   manifest.packs.push({file:extraFile,category:subset[0].category,extra:i<8?true:2,sprite:i<8?24+i:i,
    levels:Object.fromEntries(Object.keys(levels).map(l=>[l,subset.filter(s=>s.level===l).length]))});
  }
  catalog.push(...scenes.map(({turns,...s})=>({...s,file:extraFile,turnCount:turns.length})));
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
  mount();if(!dialog.open)dialog.showModal();if(catalog){filters();render(selected?.id);return}
  status('教材を読み込み中…');
  try{const [base,extra]=await Promise.all([json('manifest.json'),json(extraFile).catch(()=>null)]);manifest=base;if(manifest.catalog!=='catalog-v1.json'||!Array.isArray(manifest.packs))throw Error('Invalid manifest');catalog=await json(manifest.catalog);if(catalog.length!==manifest.totalScenes)throw Error('Invalid catalog');fresh=!!extra;if(extra)attachExtra(extra);filters();render();if(!extra)status('新着を取得できませんでした。再読み込みしてください。')}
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
 return {lessonFromScene,open,install,avatar};
});

/* Writing Cycle uses Copeak's native reader, microphone and result screen. */
(function(){
'use strict';
const data=window.CopeakWritingCycleArticles||[];
const names=['READ','NOTICE','EXPAND','TRANSFER'];
const captions=['短い記事を全文音読','追加表現の役割を理解し、段落ごとに音読','具体例・補足説明で論旨を発展させ、段落ごとに音読','別のトピックで表現を応用し、段落ごとに音読'];
const roles={
 reason:['理由を加える','Adding a reason','because節で主張の理由を明確にします。'],
 method:['手段・方法を加える','Explaining how','by + 動名詞で実現する方法を具体的に示します。'],
 parallel:['利点を並列して示す','Adding supporting details','並列構造で複数の利点を分かりやすく示します。'],
 concession:['譲歩を加える','Making a concession','although節で別の側面を認め、主張のバランスを取ります。'],
 condition:['条件を加える','Adding a condition','if節で主張が成立する条件を明確にします。'],
 example:['具体例を加える','Giving an example','具体的な場面や事例を示し、主張を分かりやすくします。'],
 effect:['効果を説明する','Explaining an effect','主張や行動から生じる効果を説明します。'],
 detail:['補足情報を加える','Adding supporting information','関連する情報で論点を補足します。'],
 risk:['懸念点を具体化する','Explaining a risk','考えられる問題やリスクを具体的に示します。'],
 consideration:['留意点を加える','Adding a consideration','主張を実現する際に考慮すべき点を示します。']
};
function additionRole(p,s){return roles[s===1?p.noticeRole:p.expandRole]||roles.detail;}
const key='copeak-writing-cycle-article-completed-v2';
let completed=new Set(), active=null, preview=null, skipped=0, resultHome=null;
const PASS=80;
try{const saved=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(saved))completed=new Set(saved);}catch(_){}
const $=id=>document.getElementById(id);
const words=s=>s.trim().split(/\s+/).filter(Boolean);
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function parts(p,stage){return stage===0?[p.base,'']:stage===1?[p.base,p.notice]:stage===2?[p.base+p.notice,p.expand]:[p.base,p.notice+p.expand];}
function paragraph(p,stage){return parts(p,stage).join('')+'.';}
function article(m,stage){return m.articles[stage===3?1:0];}
function nativeLesson(m,stage,part){
 const a=article(m,stage), ps=part<0?a.paragraphs:[a.paragraphs[part]];
 return {id:'wc-article-'+m.id+'-'+stage+'-'+part,title:a.title+' · '+names[stage]+(part<0?' · Full Article':' · Paragraph '+(part+1)),type:'text',eng:ps.map(p=>paragraph(p,stage)).join('\n\n'),jpn:'',lang:'en-US',langName:'English',cefr:m.level,history:[],skipLocalHistory:true,writingCycle:true};
}
function activeLesson(){return active&&typeof currentCustomLesson!=='undefined'&&currentCustomLesson?.writingCycle===true&&currentCustomLesson.id===active.lessonId;}
function clearBar(){ $('wcNativeBar')?.remove();closeResult();document.body.classList.remove('wc-native-active'); }
function busy(){return (typeof isMainRecording!=='undefined'&&isMainRecording)||(typeof recognitionFinishing!=='undefined'&&recognitionFinishing);}
function renderBar(){
 clearBar();if(!activeLesson())return;
 document.body.classList.add('wc-native-active');
 const m=active.m,s=active.stage,bar=node('section','wc-native-bar');bar.id='wcNativeBar';
 const top=node('div','wc-native-top');top.append(node('strong','', 'Writing Cycle'),node('span','wc-native-level',m.level+' · '+(s+1)+' / 4'));
 const stages=node('div','wc-native-stages');names.forEach((name,i)=>{const item=node('span','wc-native-step'+(i<s?' done':i===s?' current':''),(i+1)+' '+name);if(i===s)item.setAttribute('aria-current','step');stages.append(item);});
 bar.append(top,stages,node('p','wc-native-caption',(active.part>=0?'Paragraph '+(active.part+1)+' / '+article(m,s).paragraphs.length+' · 読んでみましょう。':'全文を読んでみましょう。')+' · '+m.pattern));
 if(s===3)bar.append(node('p','wc-native-transfer',m.articles[0].title+' → '+m.articles[1].title));
 if(s>0){const replay=node('button','wc-native-link','↻ 追加表現とその役割を確認');replay.type='button';replay.onclick=()=>{if(typeof isMainRecording!=='undefined'&&isMainRecording)return;if(typeof recognitionFinishing!=='undefined'&&recognitionFinishing)return;showPreview(m,s,true,Math.max(0,active.part));};bar.append(replay);}
 const skip=node('button','wc-native-link wc-skip','音読をスキップ');skip.type='button';skip.onclick=()=>{if(!busy()&&activeLesson()&&window.confirm('この音読をスキップして次へ進みますか？'))advance(true);};bar.append(skip);
 $('learningTabs')?.before(bar);
}
function decorate(container,selector){
 if(!activeLesson()||!container)return;
 const s=active.stage,a=article(active.m,s),ps=active.part<0?a.paragraphs:[a.paragraphs[active.part]],list=[...container.querySelectorAll(selector)];
 const expected=ps.flatMap(p=>words(paragraph(p,s)));
 if(list.length!==expected.length||list.some((w,i)=>w.textContent!==expected[i]))return;
 const frag=document.createDocumentFragment();let offset=0;
 ps.forEach((p,i)=>{
  const box=node('section','wc-native-paragraph');box.dataset.paragraph=String(active.part<0?i+1:active.part+1);
  const count=words(paragraph(p,s)).length;
  const boundary=words(parts(p,s)[0]).length;
  // Mark native word nodes in place; never replace their text, so native scoring and pacing remain intact.
  for(let j=0;j<count;j++){if(j)box.append(document.createTextNode(' '));const w=list[offset++];w.classList.toggle('wc-native-added',s>0&&j>=boundary);box.append(w);}
  frag.append(box);
 });
 container.replaceChildren(frag);container.classList.add('wc-native-text');
}
function closeResult(){
 const d=$('wcScoreDialog'),board=$('resultScoreBoard');
 if(d?.open)d.close();
 if(resultHome&&board){resultHome.parent.insertBefore(board,resultHome.next?.parentNode===resultHome.parent?resultHome.next:null);board.style.display='none';resultHome=null;}
 d?.remove();
}
function advance(skip){
 if(!activeLesson()||busy())return;
 if(skip)skipped++;
 const {m,stage:s,part}=active;closeResult();
 if(part>=0){
  if(part+1<article(m,s).paragraphs.length)showPreview(m,s,false,part+1);
  else openStage(m,s,-1);
 }else if(s<3)showPreview(m,s+1,false,0);
 else{
  if(!skipped){completed.add(m.id);try{localStorage.setItem(key,JSON.stringify([...completed]));}catch(_){}}
  finish(m);
 }
}
function result(){
 if(!activeLesson())return;
 closeResult();
 const board=$('resultScoreBoard'),acc=parseFloat($('bigAccValue')?.textContent||'');
 if(!board||!Number.isFinite(acc))return;
 board.style.display='flex';
 const pass=acc>=PASS,d=node('dialog','wc-growth-dialog wc-score-dialog');d.id='wcScoreDialog';d.setAttribute('aria-labelledby','wcScoreTitle');
 const heading=node('header','wc-growth-head'),t=node('div');t.append(node('small','',names[active.stage]+' · '+(active.part<0?'FULL ARTICLE':'PARAGRAPH '+(active.part+1))),node('h2','',pass?(active.part>=0?'Paragraph Clear!':'Stage Clear!'):'もう一度音読してみよう'));t.lastChild.id='wcScoreTitle';heading.append(t);
 const body=node('div','wc-growth-content');body.append(node('p','wc-growth-description',pass?'Accuracy 80%以上を達成しました。':'Accuracy 80%以上でクリアです。'));
 resultHome={parent:board.parentNode,next:board.nextSibling};
 body.append(board);
 const actions=node('footer','wc-growth-actions'),retry=node('button',pass?'wc-native-link':'wc-native-primary','もう一度音読する');retry.type='button';retry.onclick=()=>{closeResult();if(typeof resetLearningState==='function')resetLearningState();};
 const next=node('button','wc-native-primary',active.part>=0?(active.part+1<article(active.m,active.stage).paragraphs.length?'次の段落へ →':'全文を音読する →'):active.stage===3?'サイクルを完了 →':'次のステージ →');next.type='button';next.disabled=!pass;next.onclick=()=>advance(false);
 const skip=node('button','wc-native-link wc-skip','スキップして次へ');skip.type='button';skip.onclick=()=>{if(window.confirm('この音読を未達成として次へ進みますか？'))advance(true);};
 if(pass)actions.append(next,retry);else actions.append(retry,skip);
 d.addEventListener('cancel',e=>{e.preventDefault();retry.click();});
 d.append(heading,body,actions);$('learningScreen').append(d);d.showModal();
}
function dialog(){
 if($('wcGrowthDialog'))return $('wcGrowthDialog');
 const d=node('dialog','wc-growth-dialog');d.id='wcGrowthDialog';d.setAttribute('aria-labelledby','wcGrowthTitle');document.body.append(d);d.addEventListener('close',()=>{if(!d.open)preview=null;});d.addEventListener('cancel',e=>{if((preview&&!preview.replay)||(!preview&&active)){e.preventDefault();closePreview();backToHome();}});return d;
}
function closePreview(){const d=$('wcGrowthDialog');if(d?.open)d.close();preview=null;}
function showPreview(m,s,replay,i=0){
 closePreview();preview={m,s,i,revealed:false,replay};drawPreview();dialog().showModal();
}
function drawPreview(){
 const p=preview;if(!p)return;const {m,s,i,revealed,replay}=p,a=article(m,s),d=dialog();d.replaceChildren();
 const header=node('header','wc-growth-head'),heading=node('div');heading.append(node('small','',m.level+' · STAGE '+(s+1)+' / 4'),node('h2','',names[s]+' · '+a.title));heading.lastChild.id='wcGrowthTitle';
 const close=node('button','wc-native-link','×');close.type='button';close.setAttribute('aria-label','閉じる');close.onclick=()=>{closePreview();if(!replay)backToHome();};header.append(heading,close);
 const content=node('div','wc-growth-content');content.append(node('p','wc-growth-description',s===3?m.articles[0].title+' → '+a.title+'：同じ表現の型を別のテーマで使います。':captions[s]),node('p','wc-native-caption','Writing pattern: '+m.pattern));
 const progress=node('div','wc-native-stages');a.paragraphs.forEach((_,j)=>{const el=node('span','wc-native-step'+(j<i?' done':j===i?' current':''),'Paragraph '+(j+1));progress.append(el);});content.append(progress);
 const para=a.paragraphs[i],pair=parts(para,s),line=node('div','wc-growth-sentence');
 const role=additionRole(para,s);
 const label=s===3?'学んだ表現を応用する':role[0];
 content.append(node('p','wc-writing-focus',s===3?'TRANSFER · Applying the same pattern':role[1]+' · '+role[0]));
 // Keep the old terminal period until the learner reveals the extension.
 if(!revealed)line.append(document.createTextNode(pair[0]+'.'));
 else {line.append(document.createTextNode(pair[0]));const grow=node('span','wc-growth-added',pair[1]);line.append(grow,document.createTextNode('.'));}
 content.append(line,node('p','wc-growth-description',revealed?(s===3?'別のテーマでも '+m.pattern+' を使い、主張を具体的に展開できます。':role[2]):(s===3?'学んだ表現を別のテーマで確認しましょう。':role[0]+'ことで、どのように論旨が明確になるか確認しましょう。')));
 const actions=node('footer','wc-growth-actions');
 const next=node('button','wc-native-primary',!revealed?'＋ '+label:replay?'音読画面に戻る':'この段落を読んでみましょう →');next.type='button';
 next.onclick=()=>{if(!revealed){p.revealed=true;drawPreview();}else{closePreview();if(!replay)openStage(m,s,i);}};
 actions.append(next);d.append(header,content,actions);
}
function openStage(m,s,part=-1){
 closeResult();const lesson=nativeLesson(m,s,part);active={m,stage:s,part,lessonId:lesson.id};
 if(typeof startCustomLesson!=='function'){active=null;return;}
 startCustomLesson(lesson);renderBar();decorate($('engContainer'),'.pace-word');
}
function finish(m){
 closePreview();const d=dialog();d.replaceChildren();
 const h=node('h2','',skipped?'Cycle Finished!':'Cycle Clear!');h.id='wcGrowthTitle';const body=node('div','wc-growth-content');body.append(node('p','',skipped?'2つの記事の学習を終了しました。スキップ '+skipped+' 回（未達成あり）':'すべての音読で80%以上を達成しました。'),node('strong','',m.articles[0].title+' → '+m.articles[1].title),node('p','','Writing pattern: '+m.pattern));
 const footer=node('footer','wc-growth-actions'),list=node('button','wc-native-link','教材フォルダへ戻る'),next=node('button','wc-native-primary','次の教材へ →');list.type=next.type='button';list.onclick=()=>{closePreview();backToHome();};next.onclick=()=>{closePreview();const i=data.indexOf(m);skipped=0;openStage(data[(i+1)%data.length],0);};footer.append(list,next);d.append(h,body,footer);d.showModal();
}
if(typeof renderTargetText==='function'){const original=renderTargetText;renderTargetText=function(){const r=original.apply(this,arguments);const el=$('engContainer');if(activeLesson())decorate(el,'.pace-word');else el?.classList.remove('wc-native-text');return r;};}
if(typeof showResultState==='function'){const original=showResultState;showResultState=function(){const canceled=window.isCopeakCanceling===true;const r=original.apply(this,arguments);if(!canceled)result();return r;};}
if(typeof showPreReadingState==='function'){const original=showPreReadingState;showPreReadingState=function(){closeResult();const r=original.apply(this,arguments);return r;};}
if(typeof startCustomLesson==='function'){const original=startCustomLesson;startCustomLesson=function(lesson){if(!lesson?.writingCycle){active=null;clearBar();closePreview();}return original.apply(this,arguments);};}
if(typeof backToHome==='function'){const original=backToHome;backToHome=function(){const was=!!active;active=null;clearBar();closePreview();const r=original.apply(this,arguments);if(was){window.CopeakHomePages?.open('read');window.CopeakReaderV2?.openWritingCycle();}return r;};}
window.CopeakWritingCycle={missions:data,isComplete:id=>completed.has(id),start:id=>{const m=data.find(x=>x.id===id);if(m){skipped=0;openStage(m,0);}}};
})();
/* Continuous, whole-article Writing Cycle on the native Copeak reader. */
(function(){
'use strict';
const data=window.CopeakWritingCycleArticles||[];
const names=['READ','NOTICE','EXPAND','TRANSFER'];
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

const PASS=80,key='copeak-writing-cycle-article-completed-v2',skipKey='copeak-writing-cycle-skip-confirm-v1';
let completed=new Set(),active=null,skipped=0,resultHome=null,skipQuiet=false,animatedIndices=new Set(),showJapanese=true;
const jpKey='copeak-writing-cycle-japanese-v1';
try{showJapanese=localStorage.getItem(jpKey)!=='0';}catch(_){}
try{const saved=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(saved))completed=new Set(saved);skipQuiet=localStorage.getItem(skipKey)==='1';}catch(_){}
const $=id=>document.getElementById(id);
const words=s=>s.trim().split(/\s+/).filter(Boolean);
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function button(cls,text,fn){const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;}
function article(m,s){return m.articles[s===3?1:0];}
function parts(p,s){return s===0?[p.base,'']:s===1?[p.base,p.notice]:s===2?[p.base+p.notice,p.expand]:[p.base,p.notice+p.expand];}
function textAt(p,s,i,revealed){const [base,add]=parts(p,s);return base+(revealed[i]?add:'')+'.';}
function roleAt(p,s){return roles[s===1||s===3?p.noticeRole:p.expandRole]||roles.detail;}
function translationAt(p,s,i,revealed){
 const t=p.ja;if(!t)return '';
 const stage=s===0?0:s===1?(revealed[i]?1:0):s===2?(revealed[i]?2:1):2;
 return t[['base','notice','expand'][stage]]||'';
}
const invitations={reason:'理由を加えましょう',method:'手段・方法を加えましょう',parallel:'利点を並列して示しましょう',concession:'譲歩を加えましょう',condition:'条件を加えましょう',example:'具体例を加えましょう',effect:'効果を説明しましょう',detail:'補足情報を加えましょう',risk:'懸念点を具体化しましょう',consideration:'留意点を加えましょう'};
function invitation(p,s){return invitations[s===1||s===3?p.noticeRole:p.expandRole]||'情報を具体化しましょう';}
function syncJapanese(){
 document.body.classList.toggle('wc-hide-japanese',!showJapanese);
 document.querySelectorAll('.wc-jp-toggle').forEach(b=>{b.textContent=showJapanese?'和訳 ON':'和訳 OFF';b.setAttribute('aria-pressed',String(showJapanese));});
}
function japaneseToggle(){const b=button('wc-native-link wc-jp-toggle',showJapanese?'和訳 ON':'和訳 OFF',()=>{showJapanese=!showJapanese;try{localStorage.setItem(jpKey,showJapanese?'1':'0');}catch(_){}syncJapanese();});b.setAttribute('aria-pressed',String(showJapanese));return b;}
function addJapanese(box,p,s,i,revealed){const ja=translationAt(p,s,i,revealed);if(ja){const line=node('p','wc-paragraph-ja',ja);line.lang='ja';box.append(line);}}

function nativeLesson(m,s,revealed){
 const a=article(m,s);
 return {id:'wc-essay-'+m.id+'-'+s,title:a.title+' · '+names[s],type:'text',eng:a.paragraphs.map((p,i)=>textAt(p,s,i,revealed)).join('\n\n'),jpn:'',lang:'en-US',langName:'English',cefr:m.level,history:[],skipLocalHistory:true,writingCycle:true};
}
function activeLesson(){return active&&typeof currentCustomLesson!=='undefined'&&currentCustomLesson?.writingCycle===true&&currentCustomLesson.id===active.lessonId;}
function busy(){return (typeof isMainRecording!=='undefined'&&isMainRecording)||(typeof recognitionFinishing!=='undefined'&&recognitionFinishing);}
function clearBar(){$('wcNativeBar')?.remove();closeResult();closeSkip();closeFinish();document.body.classList.remove('wc-native-active','wc-await-add');}
function renderBar(){
 $('wcNativeBar')?.remove();if(!activeLesson())return;
 document.body.classList.add('wc-native-active');
 document.body.classList.toggle('wc-await-add',active.pending);
 const {m,stage:s,revealed,pending}=active,a=article(m,s),bar=node('section','wc-native-bar');bar.id='wcNativeBar';
 const top=node('div','wc-native-top');const tools=node('div','wc-top-tools');tools.append(japaneseToggle(),node('span','wc-native-level',m.level+' · '+(s+1)+' / 4'));top.append(node('strong','','Writing Cycle'),tools);
 const stages=node('div','wc-native-stages');names.forEach((n,i)=>{const el=node('span','wc-native-step'+(i<s?' done':i===s?' current':''),(i+1)+' '+n);if(i===s)el.setAttribute('aria-current','step');stages.append(el);});
 bar.append(top,stages);
 if(s===3)bar.append(node('p','wc-native-transfer',m.articles[0].title+' → '+a.title));
 const info=node('div','wc-essay-info wc-compact-info');
 const detail=node('div','wc-essay-detail');
 const total=a.paragraphs.length,done=revealed.filter(Boolean).length;
 if(s===0)detail.append(node('strong','','まず記事全体を読んでみましょう。'));
 else if(s===3)detail.append(node('strong','','別のテーマで同じ表現を確認し、全文を読んでみましょう。'));
 else detail.append(node('strong','',pending?'各段落のボタンで追加表現を確認しましょう。':'すべての表現を確認しました。全文を読んでみましょう。'));
 detail.append(node('p','wc-native-caption',(s===1||s===2?done+' / '+total+' 段落確認 · ':'')+(s===0?'主張の流れをつかむ':m.pattern)+' · Accuracy '+PASS+'%以上'));
 info.append(detail);
 const actions=node('div','wc-essay-secondary');
 if(pending)actions.append(button('wc-native-link wc-add-all','すべての表現を追加',()=>revealParagraphs()));
 else {
  if(s>0)actions.append(button('wc-native-link','↻ 追加表現を再表示',()=>{if(!busy()){animatedIndices=new Set(revealed.map((v,i)=>v?i:-1).filter(i=>i>=0));renderTargetText();animatedIndices.clear();}}));
  actions.append(button('wc-native-link wc-skip','音読をスキップ',requestSkip));
 }
 if(skipQuiet)actions.append(button('wc-skip-reset','スキップ確認を再表示',()=>{skipQuiet=false;try{localStorage.removeItem(skipKey);}catch(_){}renderBar();}));
 info.append(actions);
 bar.append(info);
 $('learningTabs')?.after(bar);syncJapanese();
}
function revealParagraphs(index){
 if(!activeLesson()||busy()||!active.pending)return;
 const indices=active.revealed.map((v,i)=>!v&&(index===undefined||index===i)?i:-1).filter(i=>i>=0);
 if(!indices.length)return;
 if(window.speechSynthesis?.speaking||window.speechSynthesis?.pending)window.speechSynthesis.cancel();
 indices.forEach(i=>{active.revealed[i]=true;});
 active.pending=active.revealed.some(v=>!v);
 currentCustomLesson.eng=nativeLesson(active.m,active.stage,active.revealed).eng;
 if(typeof buildMultilingualTargetTextArray==='function'&&typeof targetTextArray!=='undefined')targetTextArray=buildMultilingualTargetTextArray(currentCustomLesson);
 animatedIndices=new Set(indices);
 renderTargetText();renderBar();decorateFullscreen();
 animatedIndices.clear();
}
function paragraphAction(box,p,s,i,revealed){
 if(s!==1&&s!==2)return;
 const controls=node('div','wc-paragraph-actions');
 if(revealed[i]){
  const done=node('span','wc-paragraph-done','✓ 確認済み');done.setAttribute('aria-label','段落 '+(i+1)+' 確認済み');controls.append(done);
 }else{
  const add=button('wc-native-primary wc-paragraph-add','＋ '+invitation(p,s),()=>revealParagraphs(i));add.setAttribute('aria-label','段落 '+(i+1)+'：'+invitation(p,s));controls.append(add);
 }
 box.append(controls);
}
function decorate(container){
 if(!activeLesson()||!container)return;
 const {m,stage:s,revealed}=active,ps=article(m,s).paragraphs,list=[...container.querySelectorAll('.pace-word')];
 const expected=ps.flatMap((p,i)=>words(textAt(p,s,i,revealed)));
 if(list.length!==expected.length||list.some((w,i)=>w.textContent!==expected[i]))return;
 const frag=document.createDocumentFragment();let offset=0;
 ps.forEach((p,i)=>{
  const box=node('section','wc-native-paragraph');box.dataset.paragraph=String(i+1);const content=node('div','wc-paragraph-content'),english=node('div','wc-paragraph-en');english.lang='en';content.append(english);box.append(content);
  const n=words(textAt(p,s,i,revealed)).length,boundary=words(parts(p,s)[0]).length;
  const added=s>0&&revealed[i]&&n>boundary;
  let mark=null;
  for(let j=0;j<n;j++){
   const w=list[offset++];w.classList.remove('wc-native-added');
   if(added&&j>=boundary){
    if(!mark){if(j)english.append(document.createTextNode(' '));mark=node('span','wc-essay-added'+(animatedIndices.has(i)?' wc-essay-reveal':''));english.append(mark);}
    else mark.append(document.createTextNode(' '));
    mark.append(w);
   }else{if(j)english.append(document.createTextNode(' '));english.append(w);}
  }
  addJapanese(content,p,s,i,revealed);paragraphAction(box,p,s,i,revealed);frag.append(box);
 });
 container.replaceChildren(frag);container.classList.add('wc-native-text');
}
function decorateFullscreen(){
 if(!activeLesson())return;
 const overlay=$('fullscreenPreviewOverlay'),container=$('fsEngContainer');if(!overlay||!container)return;
 const {m,stage:s,revealed}=active,ps=article(m,s).paragraphs;
 const frag=document.createDocumentFragment();
 ps.forEach((p,i)=>{
  const box=node('section','wc-native-paragraph');box.dataset.paragraph=String(i+1);
  const content=node('div','wc-paragraph-content'),english=node('div','wc-paragraph-en');english.lang='en';
  const [base,add]=parts(p,s);
  english.append(document.createTextNode(base));
  if(s>0&&revealed[i]&&add){const mark=node('span','wc-essay-added'+(animatedIndices.has(i)?' wc-essay-reveal':''),add+'.');english.append(mark);}
  else english.append(document.createTextNode('.'));
  content.append(english);box.append(content);
  if(typeof enableFullscreenTapPronunciation==='function')enableFullscreenTapPronunciation(english);
  addJapanese(content,p,s,i,revealed);paragraphAction(box,p,s,i,revealed);frag.append(box);
 });
 container.replaceChildren(frag);container.classList.add('wc-native-text');
 overlay.classList.add('wc-fullscreen-preview');
 const header=$('fsTitleDisplay');if(header&&!$('wcFsJpToggle')){const toggle=japaneseToggle();toggle.id='wcFsJpToggle';header.after(toggle);}
 $('wcFsActions')?.remove();
 if(s===1||s===2){
  const actions=node('div','wc-fs-actions');actions.id='wcFsActions';
  actions.append(node('span','wc-native-caption',revealed.filter(Boolean).length+' / '+ps.length+' 段落確認'));
  if(active.pending)actions.append(button('wc-native-link','すべての表現を追加',()=>revealParagraphs()));
  else actions.append(button('wc-native-primary','音読画面へ →',()=>{if(typeof closeFullscreenPreview==='function')closeFullscreenPreview();}));
  overlay.append(actions);
 }
 syncJapanese();
}
function closeResult(){
 const d=$('wcScoreDialog'),board=$('resultScoreBoard');if(d?.open)d.close();
 if(resultHome&&board){resultHome.parent.insertBefore(board,resultHome.next?.parentNode===resultHome.parent?resultHome.next:null);board.style.display='none';resultHome=null;}
 d?.remove();
}
function closeSkip(){const d=$('wcSkipDialog');if(d?.open)d.close();d?.remove();}
function closeFinish(){const d=$('wcFinishDialog');if(d?.open)d.close();d?.remove();}
function requestSkip(){
 if(!activeLesson()||busy()||active.pending)return;
 if(skipQuiet){advance(true);return;}
 closeSkip();const d=node('dialog','wc-growth-dialog wc-skip-dialog');d.id='wcSkipDialog';d.setAttribute('aria-labelledby','wcSkipTitle');
 const head=node('header','wc-growth-head'),t=node('div');t.append(node('small','','WRITING CYCLE'),node('h2','','音読をスキップしますか？'));t.lastChild.id='wcSkipTitle';head.append(t);
 const body=node('div','wc-growth-content');body.append(node('p','wc-growth-description','この音読は未達成として記録し、次の学習へ進みます。'));
 const label=node('label','wc-skip-option'),check=node('input');check.type='checkbox';label.append(check,node('span','','次回からこの確認を表示しない'));body.append(label);
 const foot=node('footer','wc-growth-actions');
 foot.append(button('wc-native-primary','スキップして次へ',()=>{if(check.checked){skipQuiet=true;try{localStorage.setItem(skipKey,'1');}catch(_){}}closeSkip();advance(true);}),button('wc-native-link','キャンセル',closeSkip));
 d.addEventListener('cancel',e=>{e.preventDefault();closeSkip();});d.append(head,body,foot);document.body.append(d);d.showModal();
}
function advance(skip){
 if(!activeLesson()||busy()||active.pending)return;
 if(skip)skipped++;
 const {m,stage:s}=active;closeSkip();closeResult();
 if(s<3){openStage(m,s+1);return;}
 if(!skipped){completed.add(m.id);try{localStorage.setItem(key,JSON.stringify([...completed]));}catch(_){}}
 finish(m);
}
function result(){
 if(!activeLesson()||active.pending)return;
 closeResult();const board=$('resultScoreBoard'),acc=parseFloat($('bigAccValue')?.textContent||'');if(!board||!Number.isFinite(acc))return;
 board.style.display='flex';const pass=acc>=PASS,d=node('dialog','wc-growth-dialog wc-score-dialog');d.id='wcScoreDialog';d.setAttribute('aria-labelledby','wcScoreTitle');
 const head=node('header','wc-growth-head'),t=node('div');t.append(node('small','',names[active.stage]+' · FULL ARTICLE'),node('h2','',pass?'Reading Clear!':'もう一度音読してみよう'));t.lastChild.id='wcScoreTitle';head.append(t);
 const content=node('div','wc-growth-content');content.append(node('p','wc-growth-description',pass?'Accuracy 80%以上を達成しました。':'Accuracy 80%以上でクリアです。'));
 resultHome={parent:board.parentNode,next:board.nextSibling};content.append(board);
 const foot=node('footer','wc-growth-actions'),retry=button(pass?'wc-native-link':'wc-native-primary','もう一度音読する',()=>{closeResult();if(typeof resetLearningState==='function')resetLearningState();});
 const next=button('wc-native-primary',active.stage===3?'サイクルを完了 →':'次のステージ →',()=>advance(false));
 if(pass)foot.append(next,retry);else foot.append(retry,button('wc-native-link wc-skip','スキップして次へ',requestSkip));
 d.addEventListener('cancel',e=>{e.preventDefault();retry.click();});d.append(head,content,foot);$('learningScreen').append(d);d.showModal();
}
function openStage(m,s){
 closeResult();closeSkip();closeFinish();
 const revealed=article(m,s).paragraphs.map(()=>s===3),pending=s===1||s===2;
 const lesson=nativeLesson(m,s,revealed);active={m,stage:s,revealed,pending,lessonId:lesson.id};animatedIndices.clear();
 if(typeof startCustomLesson!=='function'){active=null;return;}
 try{startCustomLesson(lesson);renderBar();decorate($('engContainer'));}catch(e){console.error('[Copeak Writing Cycle] Could not open lesson',e);active=null;clearBar();if(typeof showMsg==='function')showMsg('教材を開始できません。通常タブで開くか、ページを再読み込みしてください。');}
}
function finish(m){
 closeFinish();const d=node('dialog','wc-growth-dialog');d.id='wcFinishDialog';d.setAttribute('aria-labelledby','wcFinishTitle');
 const h=node('h2','',skipped?'Cycle Finished!':'Cycle Clear!');h.id='wcFinishTitle';const body=node('div','wc-growth-content');body.append(node('p','',skipped?'2つの記事の学習を終了しました。スキップ '+skipped+' 回（未達成あり）':'すべての全文音読で80%以上を達成しました。'),node('strong','',m.articles[0].title+' → '+m.articles[1].title),node('p','','Writing pattern: '+m.pattern));
 const foot=node('footer','wc-growth-actions');foot.append(button('wc-native-primary','次の教材へ →',()=>{skipped=0;openStage(data[(data.indexOf(m)+1)%data.length],0);}),button('wc-native-link','教材フォルダへ戻る',()=>{closeFinish();backToHome();}));
 d.addEventListener('cancel',e=>{e.preventDefault();closeFinish();backToHome();});d.append(h,body,foot);document.body.append(d);d.showModal();
}
if(typeof renderTargetText==='function'){const original=renderTargetText;renderTargetText=function(){const r=original.apply(this,arguments);const el=$('engContainer');if(activeLesson())decorate(el);else el?.classList.remove('wc-native-text');return r;};}
if(typeof openFullscreenPreview==='function'){const original=openFullscreenPreview;openFullscreenPreview=function(){const r=original.apply(this,arguments);if(activeLesson())decorateFullscreen();return r;};}
if(typeof toggleRecording==='function'){const original=toggleRecording;toggleRecording=function(){if(activeLesson()&&active.pending)return;return original.apply(this,arguments);};}
if(typeof showResultState==='function'){const original=showResultState;showResultState=function(){const canceled=window.isCopeakCanceling===true;const r=original.apply(this,arguments);if(!canceled)result();return r;};}
if(typeof showPreReadingState==='function'){const original=showPreReadingState;showPreReadingState=function(){closeResult();return original.apply(this,arguments);};}
if(typeof startCustomLesson==='function'){const original=startCustomLesson;startCustomLesson=function(lesson){if(!lesson?.writingCycle){active=null;clearBar();}return original.apply(this,arguments);};}
if(typeof backToHome==='function'){const original=backToHome;backToHome=function(){const was=!!active;active=null;clearBar();const r=original.apply(this,arguments);if(was){window.CopeakHomePages?.open('read');window.CopeakReaderV2?.openWritingCycle();}return r;};}
window.CopeakWritingCycle={missions:data,isComplete:id=>completed.has(id),start:id=>{const m=data.find(x=>x.id===id);if(m){skipped=0;openStage(m,0);}}};
})();

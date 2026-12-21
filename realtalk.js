(()=>{'use strict';
const E=window.CopeakRealTalk,$=id=>document.getElementById(id);
const state={manifest:null,scenes:[],level:'j',category:'all',query:'',page:0,scene:null,mode:'role',role:'A',index:0,started:false,phase:'ready',results:[],revealed:false,token:0,recognition:null,utterance:null,speechTimer:null,recognitionTimer:null};
const levelNames={e:'小学生',j:'中学生',h:'高校生'},pageSize=8;
const packCache=new Map();
const icons=['☕','↗','◷','✋','▣','⌕','▦','🌐','♡','⌨'];
const recognitionClass=window.SpeechRecognition||window.webkitSpeechRecognition;
const synth=window.speechSynthesis;
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const show=(id,on)=>{$(id).hidden=!on};
const status=text=>{$('session-status').textContent=text};
function setPressed(el,on){el.setAttribute('aria-pressed',String(on))}
function highlight(parent,turn){parent.replaceChildren();let p=0;for(const [a,b] of turn.targetRanges||[]){parent.append(document.createTextNode(turn.en.slice(p,a)));parent.append(make('mark','',turn.en.slice(a,b)));p=b}parent.append(document.createTextNode(turn.en.slice(p)))}
async function load(){
 try{
  $('catalog-status').textContent='教材を読み込み中…';
  const man=await fetch('./data/realtalk/manifest.json').then(r=>{if(!r.ok)throw Error('manifest');return r.json()});
  if(!Array.isArray(man.packs)||!man.packs.length)throw Error('packs');
  if(man.catalog!=='catalog-v1.json')throw Error('catalog');
  const catalog=await fetch('./data/realtalk/'+man.catalog).then(r=>{if(!r.ok)throw Error('catalog');return r.json()});
  state.manifest=man;state.scenes=catalog;if(state.scenes.length!==man.totalScenes)throw Error('count');
  $('catalog-status').textContent='';renderFilters();renderCatalog();
 }catch(err){console.error('[RealTalk] library',err);$('catalog-status').replaceChildren(make('p','','教材を読み込めませんでした。通信を確認してください。'));const b=make('button','secondary','再読み込み');b.onclick=load;$('catalog-status').append(b)}
}
function renderFilters(){
 const lev=$('levels');lev.replaceChildren();for(const [id,name] of Object.entries(levelNames)){const b=make('button','',name);setPressed(b,state.level===id);b.onclick=()=>{state.level=id;state.page=0;renderFilters();renderCatalog()};lev.append(b)}
 const cat=$('categories');cat.replaceChildren();const choices=[{category:'all',name:'すべて',count:state.manifest.levels[state.level]},...state.manifest.packs.map(p=>({category:p.category,name:p.category,count:p.levels[state.level]}))];
 for(const c of choices){const b=make('button');b.append(make('span','',c.name),make('span','',String(c.count)));setPressed(b,state.category===c.category);b.onclick=()=>{state.category=c.category;state.page=0;renderFilters();renderCatalog()};cat.append(b)}
}
function filtered(){const q=state.query.trim().toLowerCase();return state.scenes.filter(s=>s.level===state.level&&(state.category==='all'||s.category===state.category)&&(!q||[s.title,s.setting,s.category,s.targetExpression].join(' ').toLowerCase().includes(q)))}
function renderCatalog(){
 const all=filtered(),pages=Math.max(1,Math.ceil(all.length/pageSize));state.page=Math.min(state.page,pages-1);$('catalog-title').textContent=state.category==='all'?levelNames[state.level]+'の会話教材':state.category;
 $('counts').textContent=all.length+' 教材 · 全 '+state.scenes.length+' 教材';$('page-info').textContent=(state.page+1)+' / '+pages;$('prev-page').disabled=state.page===0;$('next-page').disabled=state.page>=pages-1;
 const grid=$('scene-grid');grid.replaceChildren();for(const s of all.slice(state.page*pageSize,(state.page+1)*pageSize)){
  const card=make('button','scene-card');card.type='button';const idx=state.manifest.packs.findIndex(p=>p.category===s.category);
  const icon=make('span','scene-icon',icons[idx]||'•');icon.setAttribute('aria-hidden','true');
  const copy=make('span','scene-copy');copy.append(make('small','',s.setting+' · '+s.turnCount+'発話'),make('strong','',s.title),make('span','expression',s.targetExpression+' …'));card.append(icon,copy,make('span','scene-arrow','›'));card.onclick=()=>selectScene(s,card);grid.append(card)
 }if(!all.length)grid.append(make('p','','該当する教材がありません。別の検索語をお試しください。'));grid.scrollTop=0
}
function invalidate(){
 state.token++;
 clearTimeout(state.speechTimer);clearTimeout(state.recognitionTimer);
 if(state.recognition){const r=state.recognition;state.recognition=null;try{r.abort()}catch(_){}}
 if(synth)try{synth.cancel()}catch(_){}
 state.utterance=null;
}
function resetSession(){invalidate();state.index=0;state.started=false;state.phase='ready';state.results=[];state.revealed=false;show('result',false);show('script-panel',false);$('script-toggle').setAttribute('aria-expanded','false');renderTurn();status('会話の流れを確認し、練習モードを選んで始めましょう。')}
async function selectScene(entry,button){
 if(button)button.disabled=true;
 try{if(!state.manifest.packs.some(p=>p.file===entry.file))throw Error('pack');
  const selection=++state.token;let pack=packCache.get(entry.file);if(!pack){pack=await fetch('./data/realtalk/'+entry.file).then(r=>{if(!r.ok)throw Error('pack');return r.json()});packCache.set(entry.file,pack)}
  const scene=pack.scenes.find(s=>s.id===entry.id);if(!scene)throw Error('scene');if(selection===state.token)openScene(scene);
 }catch(err){console.warn('[RealTalk] scene load',err);if(state.scene){$('result-transfer').textContent='教材を読み込めませんでした。もう一度お試しください。'}else $('catalog-status').textContent='教材を読み込めませんでした。もう一度選択してください。'}finally{if(button)button.disabled=false}
}
function openScene(s){
 invalidate();state.scene=s;state.role=E.roleForTarget(s);state.mode='role';show('library',false);show('practice',true);show('script-panel',false);$('script-toggle').setAttribute('aria-expanded','false');
 $('scene-title').textContent=s.title;$('scene-category').textContent=levelNames[s.level]+' · '+s.category;
 renderSettings();resetSession();
}
function renderSettings(){
 for(const b of $('modes').querySelectorAll('button'))setPressed(b,b.dataset.mode===state.mode);
 const roles=$('roles');roles.replaceChildren();for(const r of state.scene.roles){const b=make('button','',r.id+' · '+r.label);setPressed(b,state.role===r.id);b.disabled=state.mode==='all';b.onclick=()=>{state.role=r.id;resetSession();renderSettings()};roles.append(b)}
 $('auto-partner').disabled=state.mode==='all';
}
function learner(){return E.isLearnerTurn(state.scene,state.index,state.mode,state.role)}
function current(){return state.scene.turns[state.index]}
function renderPreview(){
 const list=$('preview-list');list.replaceChildren();
 $('preview-count').textContent=state.scene.turns.length+' 発話 · '+state.scene.roles.map(r=>r.label).join(' × ');
 for(const [i,t] of state.scene.turns.entries()){
  const mine=E.isLearnerTurn(state.scene,i,state.mode,state.role);
  const row=make('article','preview-turn '+(mine?'mine':'partner'));
  const person=make('div','preview-person');person.append(make('span','preview-avatar',t.speakerId),make('strong','preview-role',state.scene.roles.find(r=>r.id===t.speakerId).label));
  if(state.mode!=='all'&&mine)person.append(make('small','preview-you','あなた'));
  const body=make('div','preview-copy'),en=make('p','preview-en');en.lang='en';highlight(en,t);body.append(en);
  if($('translation').checked)body.append(make('p','preview-ja',t.ja));
  row.append(person,body);list.append(row);
 }
}
function renderScript(){
 const area=$('script-list');area.replaceChildren();for(const [i,t] of state.scene.turns.entries()){
  const row=make('div','script-turn'+(i===state.index?' active':''));row.append(make('small','',state.scene.roles.find(r=>r.id===t.speakerId).label));const en=make('p');
  if(state.mode==='vanish'&&E.isLearnerTurn(state.scene,i,state.mode,state.role)&&(!state.revealed||i!==state.index))en.textContent='（英文を隠しています）';else highlight(en,t);
  row.append(en);if($('translation').checked)row.append(make('p','ja',t.ja));area.append(row)
 }
}
function renderTurn(){
 const t=current();if(!t)return;
 const preview=state.phase==='ready';show('dialogue-preview',preview);show('practice-progress',!preview);show('turn-card',!preview);show('script-toggle',!preview);if(preview)renderPreview();
 const mine=learner();$('mode-label').textContent={all:'Dialogue Reading',role:'Role Play',vanish:'Vanish'}[state.mode];
 $('turn-progress').textContent=(state.index+1)+' / '+state.scene.turns.length;
 $('progress-fill').style.width=((state.index+1)/state.scene.turns.length*100)+'%';
 $('target-chip').textContent='Target: '+(!preview&&state.mode==='vanish'&&mine&&!state.revealed?'（ヒントで表示）':state.scene.targetExpression);
 $('turn-card').classList.toggle('mine',mine);$('speaker-icon').textContent=t.speakerId;$('speaker-name').textContent=state.scene.roles.find(r=>r.id===t.speakerId).label;$('speaker-type').textContent=mine?'YOUR TURN · あなたの発話':'PARTNER · 相手の発話';
 if(state.mode==='vanish'&&mine&&!state.revealed){$('turn-en').textContent='… … …';show('reveal',true)}else{highlight($('turn-en'),t);show('reveal',false)}
 $('turn-ja').textContent=t.ja;show('turn-ja',$('translation').checked);if(state.phase!=='feedback')show('feedback',false);
 $('listen').disabled=!synth||state.phase==='recording'||state.phase==='speaking';
 controls();renderScript()
}
function controls(){
 const live=state.started,mine=learner(),phase=state.phase;
 show('start',!live&&phase!=='complete');$('start').textContent={all:'全セリフの音読を始める',role:'ロールプレイを始める',vanish:'英文を隠して練習する'}[state.mode];show('mic',live&&mine&&(phase==='waiting'||phase==='recording'));
 $('mic').disabled=!recognitionClass;$('mic').classList.toggle('recording',phase==='recording');$('mic').textContent=phase==='recording'?'■ 発話を終了':'🎙 話す';
 show('retry',live&&mine&&phase==='feedback');show('next',live&&(phase==='feedback'||(!mine&&phase!=='speaking')));
 show('skip',live&&mine&&phase==='waiting');$('listen').disabled=!synth||phase==='recording'||phase==='speaking'||phase==='complete';$('reveal').disabled=phase==='recording'||phase==='speaking';
}
function enterTurn(){
 state.phase='waiting';state.revealed=false;renderTurn();
 if(learner()){status(recognitionClass?'あなたの番です。マイクを押してセリフを話してください。':'音声認識非対応です。お手本を聞き、採点なしで練習できます。')}
 else {status('相手の番です。');if($('auto-partner').checked)playVoice(true)}
}
function begin(){if(state.started)return;state.started=true;if(state.mode!=='vanish'&&window.innerWidth>=1150){show('script-panel',true);$('script-toggle').setAttribute('aria-expanded','true')}enterTurn()}
// Some browsers populate their voice list asynchronously. Refresh it on every playback.
if(synth)try{synth.getVoices();synth.addEventListener?.('voiceschanged',()=>synth.getVoices())}catch(_){}
function playVoice(advance){
 if(!synth||typeof SpeechSynthesisUtterance==='undefined'){status('この端末ではお手本音声を利用できません。英文を読んで「次へ」に進めます。');return}
 if(state.phase==='recording'||state.phase==='speaking'||state.phase==='complete')return;
 const pre=state.phase,token=++state.token,t=current(),text=E.expectedText(state.scene,state.index);
 let voices=[];try{voices=synth.getVoices()||[]}catch(_){}
 const candidates=E.voiceCandidates(voices,t.speakerId);let attempt=0;
 state.phase='speaking';controls();status(learner()?'お手本を再生中…':'相手のセリフを再生中…');
 const finish=ok=>{if(token!==state.token)return;clearTimeout(state.speechTimer);state.utterance=null;state.phase=pre;controls();
  if(ok&&advance&&state.started&&!learner()){advanceTurn();return}
  status(ok?'再生が終わりました。':'英語音声を再生できませんでした。端末の英語音声設定を確認するか、再生ボタン・「次へ」を押してください。');
 };
 const play=()=>{
  if(token!==state.token)return;
  if(attempt>=candidates.length){finish(false);return}
  const voice=candidates[attempt++];let settled=false;
  try{synth.cancel();if(synth.paused)synth.resume()}catch(_){}
  const u=new SpeechSynthesisUtterance(text);u.lang=voice?.lang||'en-US';if(voice)u.voice=voice;u.rate=state.scene.level==='e'?.84:state.scene.level==='j'?.92:1;
  state.utterance=u;
  const complete=(ok,retry=true)=>{if(settled||token!==state.token)return;settled=true;clearTimeout(state.speechTimer);
   if(ok){finish(true);return}
   if(!retry){finish(false);return}
   play();
  };
  u.onend=()=>complete(true);
  u.onerror=e=>complete(false,!['not-allowed','canceled','interrupted'].includes(e.error));
  state.speechTimer=setTimeout(()=>{if(settled||token!==state.token)return;settled=true;try{synth.cancel()}catch(_){}finish(false)},Math.max(12000,text.length*160));
  try{synth.speak(u)}catch(_){complete(false)}
 };
 play();
}
function renderFeedback(result,transcript){
 const f=$('feedback');f.replaceChildren();f.append(make('strong','',result.score+'%'),make('span','','語句一致度'));
 f.append(make('p','','認識された英語：'+transcript));
 if(result.missing.length||result.substitutions.length)f.append(make('p','','練習ポイント：'+[...result.missing,...result.substitutions.map(x=>x.expected)].join(' / ')));
 if(result.extras.length)f.append(make('p','','追加で認識された語句：'+result.extras.join(' / ')));
 show('feedback',true)
}
function startRecognition(){
 if(!recognitionClass||state.phase!=='waiting'||!learner())return;
 try{
  const r=new recognitionClass();const token=++state.token;state.recognition=r;let heard='',error='',best=null;
  r.lang='en-US';r.interimResults=false;r.continuous=false;r.maxAlternatives=3;
  state.phase='recording';controls();status('聞き取り中… セリフだけを話してください。');
  r.onresult=e=>{if(token!==state.token)return;const final=Array.from(e.results).filter(x=>x.isFinal);const text=final.map(x=>x[0].transcript).join(' ').trim();if(text){heard=text;best=E.compare(E.expectedText(state.scene,state.index),heard)}};
  r.onerror=e=>{if(token!==state.token)return;error=e.error||'unknown'};
  r.onend=()=>{if(token!==state.token)return;clearTimeout(state.recognitionTimer);state.recognition=null;if(!heard||!best){state.phase='waiting';controls();status(error==='not-allowed'?'マイクの許可を確認してください。':error==='network'?'音声認識サービスに接続できません。':'音声を認識できませんでした。もう一度お試しください。');return;}
   state.results[state.index]=best;state.phase='feedback';controls();renderFeedback(best,heard);status('認識結果を確認し、もう一度練習するか次に進みましょう。');
  };
  state.recognitionTimer=setTimeout(()=>{if(token!==state.token)return;invalidate();state.phase='waiting';controls();status('聞き取りがタイムアウトしました。もう一度お試しください。')},30000);
  r.start()
 }catch(err){console.warn('[RealTalk] microphone',err);clearTimeout(state.recognitionTimer);state.recognition=null;state.phase='waiting';controls();status('マイクを開始できませんでした。もう一度お試しください。')}
}
function advanceTurn(){invalidate();if(state.index+1>=state.scene.turns.length){finish();return}state.index++;enterTurn()}
function finish(){
 state.phase='complete';state.started=false;controls();$('progress-fill').style.width='100%';
 const goalCount=state.scene.turns.filter((_,i)=>E.isLearnerTurn(state.scene,i,state.mode,state.role)).length;
 const sum=E.summary(state.results,goalCount);$('result-score').textContent=sum.average===null?'採点なし':sum.average+'%';
 $('result-detail').textContent='採点済み '+sum.assessed+' / '+goalCount+' 発話 · 未採点 '+sum.skipped+' 発話'+(sum.average===null?'':'（採点済み発話の平均語句一致度）');
 const choices=E.transferChoices(state.scenes,state.scene);$('result-transfer').textContent=choices.length?'同じ表現を別の基本シーンで試してみましょう。':'この表現と同じ対象レベルの別シーンはまだありません。';
 $('transfer').disabled=!choices.length;$('switch-role').disabled=state.mode==='all';
 show('result',true);$('repeat').focus();
}
function closeScene(){invalidate();state.scene=null;show('result',false);show('practice',false);show('library',true);renderCatalog()}
$('search').addEventListener('input',e=>{state.query=e.target.value;state.page=0;renderCatalog()});
$('prev-page').onclick=()=>{state.page--;renderCatalog()};$('next-page').onclick=()=>{state.page++;renderCatalog()};
$('library-back').onclick=$('result-back').onclick=closeScene;
$('modes').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b||state.mode===b.dataset.mode)return;state.mode=b.dataset.mode;renderSettings();resetSession()});
$('translation').onchange=()=>{show('turn-ja',$('translation').checked);if(state.phase==='ready')renderPreview();renderScript()};
$('auto-partner').onchange=()=>{if(state.started&&!learner()&&state.phase==='waiting'&&$('auto-partner').checked)playVoice(true)};
$('script-toggle').onclick=()=>{const opened=$('script-panel').hidden;show('script-panel',opened);$('script-toggle').setAttribute('aria-expanded',String(opened));renderScript()};
$('start').onclick=begin;$('listen').onclick=()=>playVoice(state.started&&!learner());$('reveal').onclick=()=>{state.revealed=true;renderTurn()};
$('mic').onclick=()=>{if(state.phase==='recording'){try{state.recognition?.stop()}catch(_){}}else startRecognition()};
$('retry').onclick=()=>{state.results[state.index]=null;state.phase='waiting';renderTurn();status('もう一度話してみましょう。')};
$('next').onclick=advanceTurn;$('skip').onclick=()=>{state.results[state.index]=null;advanceTurn()};
$('repeat').onclick=resetSession;$('switch-role').onclick=()=>{state.role=state.role==='A'?'B':'A';renderSettings();resetSession()};
$('transfer').onclick=()=>{const choice=E.transferChoices(state.scenes,state.scene)[0];if(choice)selectScene(choice,$('transfer'))};
window.addEventListener('pagehide',invalidate);load();
})();

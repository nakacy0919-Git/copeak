(function(root){
'use strict';
const engine=typeof module!=='undefined'?require('./realtalk-engine.js'):root.CopeakRealTalk;
const modes=[['ゆっくり',80,8,.8],['標準',85,6,1],['速め',90,4,1.12]];
const seconds=(text,d)=>modes[d][2]+Math.ceil(Math.max(0,engine.tokens(text).length-6)*[.65,.5,.4][d]);
const pass=(score,d,final)=>score===100||(final&&score>=modes[d][1]);
function open(scene){
 if(document.getElementById('rtMission')||typeof isMainRecording!=='undefined'&&isMainRecording)return;
 const box=document.createElement('dialog');box.id='rtMission';box.setAttribute('aria-label','会話リハーサル');
 box.innerHTML=`<header><strong>Copeak <b>会話リハーサル</b></strong><button aria-label="閉じる">×</button></header><main></main>`;
 document.body.append(box);
 const main=box.querySelector('main'),sound=root.RealTalkAudio.create(scene);
 const speeds=[0.75,0.9,1,1.1,1.25];
 let rate=1, effects=true;
 try{
  const saved=Number(root.localStorage.getItem('realtalk.voiceRate'));
  if(speeds.includes(saved))rate=saved;
  effects=root.localStorage.getItem('realtalk.cues')!=='off';
 }catch{}
 function save(key,value){try{root.localStorage.setItem(key,value)}catch{}}
 let role=engine.roleForTarget(scene),d=1,index=0,epoch=0,rec=null,timer,watch,advance,results=[],phase='setup',display='gradual',displayChosen=false,voiceOn=true;
 const allRoles=()=>role==='all';
 const learnerTurn=t=>!!t&&(allRoles()||t.speakerId===role);
 function node(parent,tag,str,cls=''){const n=document.createElement(tag);n.className=cls;n.textContent=str;parent.append(n);return n}
 function button(parent,text,fn,cls=''){const b=node(parent,'button',text,cls);b.type='button';b.onclick=fn;return b}
 function who(parent,id){
  const name=scene.roles.find(r=>r.id===id).label;
  const w=node(parent,'div',name,'tm-who');w.prepend(root.CopeakRealTalkNative.avatar(scene.id,name));return w;
 }
 function stop(keep=false){
  epoch++;clearInterval(timer);clearTimeout(watch);clearTimeout(advance);
  sound.stop();
  if(keep)return;
  const old=rec;rec=null;try{old?.abort()}catch{}
 }
 function clear(next){stop();phase=next;main.replaceChildren();main.scrollTop=0;return epoch}
 function close(){stop();sound.close();box.remove();document.removeEventListener('visibilitychange',hide);root.removeEventListener('pagehide',close)}
 function hide(){if(document.hidden&&['partner','user'].includes(phase))pause('一時停止しました')}
 box.onclose=close;box.querySelector('button').onclick=()=>box.close();
 root.addEventListener('pagehide',close);document.addEventListener('visibilitychange',hide);
 function setup(){
  box.classList.remove('tm-live','tm-result');clear('setup');node(main,'h2',scene.title);node(main,'p','練習する役');
  const roles=node(main,'div','','tm-flex');
  roles.classList.add('tm-role-options');
  function chooseRole(id){
   role=id;
   if(!displayChosen)display=allRoles()?'visible':'gradual';
   setup();
  }
  for(const r of scene.roles){const b=button(roles,'',()=>chooseRole(r.id));who(b,r.id);b.setAttribute('aria-pressed',String(r.id===role))}
  const both=button(roles,'二役で練習',()=>chooseRole('all'),'tm-both-option');
  const cast=node(both,'span','','tm-both-cast');
  for(const r of scene.roles)cast.append(root.CopeakRealTalkNative.avatar(scene.id,r.label));
  node(both,'small','すべてのセリフを自分で音読');
  both.setAttribute('aria-pressed',String(allRoles()));
  node(main,'p','テンポと自動進行の条件');
  const tempos=node(main,'div','','tm-flex');
  modes.forEach(([label,goal,sec],i)=>{const b=button(tempos,label,()=>{d=i;setup()});node(b,'small',sec+'秒〜 ／ '+goal+'%');b.setAttribute('aria-pressed',String(i===d))});
  node(main,'p','英文の表示方法');
  const displays=node(main,'div','','tm-flex tm-display-options');
  for(const [value,name,description] of [
   ['visible','すぐに表示','最初から英文を見て音読'],
   ['gradual','徐々に表示','制限時間の後半にヒント'],
   ['hidden','暗記に挑戦','必要なときだけヒント']
  ]){
   const b=button(displays,name,()=>{display=value;displayChosen=true;setup()});
   node(b,'small',description);
   b.setAttribute('aria-pressed',String(display===value));
  }
  if(!allRoles()){
  const settings=node(main,'div','','tm-audio-settings');
  const audioLabel=node(settings,'label','相手のセリフを読み上げる');
  const audio=document.createElement('input');audio.type='checkbox';audio.checked=voiceOn;audioLabel.prepend(audio);
  const rateLabel=node(settings,'label','読み上げ速度','tm-rate');
  const speed=node(rateLabel,'select','');speed.setAttribute('aria-label','読み上げ速度');
  for(const value of speeds){const option=node(speed,'option',value+'倍');option.value=String(value);option.selected=value===rate}
  speed.disabled=!voiceOn;
  speed.onchange=()=>{if(sampling)endSample();rate=Number(speed.value);save('realtalk.voiceRate',String(rate))};
  const sample=scene.turns.find(t=>t.speakerId!==role);
  let sampling=false;
  const preview=button(settings,'試聴',()=>{
   if(sampling){endSample();return}
   sound.unlock();sampling=true;preview.textContent='停止';
   watch=setTimeout(()=>endSample('再試聴'),15000+sample.en.length*100);
   sound.speak(sample,rate,()=>endSample(),()=>endSample('再試聴'));
  },'tm-preview');
  function endSample(label='試聴'){
   clearTimeout(watch);sound.stop();sampling=false;preview.textContent=label;
  }
  function enableVoice(){speed.disabled=!voiceOn;preview.disabled=!voiceOn||!sample}
  enableVoice();
  audio.onchange=()=>{endSample();voiceOn=audio.checked;enableVoice();if(voiceOn)sound.prepare(role)};
  const effectLabel=node(settings,'label','相手の登場音');
  const effect=document.createElement('input');effect.type='checkbox';effect.checked=effects;effectLabel.prepend(effect);
  effect.onchange=()=>{effects=effect.checked;save('realtalk.cues',effects?'on':'off')};
  if(voiceOn)sound.prepare(role);
  node(main,'small','相手の音声が終わり、マイクがオンになったら英語で返答。時間切れでも会話は続きます。');
  node(main,'small','初回の返答から練習終了までマイクを維持します。相手の番は採点しません。イヤホン推奨。');
  }else{
   node(main,'small','左右に交互に現れるセリフを、あなたが二役で話します。相手役の自動音声なしで、全発話を採点します。時間切れでも会話は続きます。');
  }
  node(main,'small','Accuracy は音声認識した語句と台本の一致率です。');
  button(main,'リハーサル開始',start,'tm-go');
 }
 let log,footer,bar,progress,activeCard,serial=0;
 function start(){
  clear('ready');if(!allRoles())sound.unlock(voiceOn&&learnerTurn(scene.turns[0]));results=[];index=0;box.classList.remove('tm-result');box.classList.add('tm-live');
  bar=node(main,'div','','tm-bar');
  progress=node(main,'progress','');progress.max=scene.turns.length;
  log=node(main,'div','','tm-log');log.setAttribute('aria-label','会話履歴');
  footer=node(main,'div','','tm-foot');activeCard=null;play();
 }
 function follow(){
  const turn=++serial;
  root.requestAnimationFrame(()=>{if(turn===serial&&log)log.scrollTop=log.scrollHeight});
 }
 function pause(msg){
  stop();phase='paused';footer.replaceChildren();node(footer,'strong',msg);
  button(footer,'このセリフから再開',()=>{if(!allRoles())sound.unlock();activeCard?.remove();activeCard=null;play()},'tm-go');
  button(footer,'設定に戻る',setup);
 }
 function collapseCard(){
  if(activeCard){
   activeCard.classList.add('tm-past');
   const past=activeCard;
   past.onclick=()=>past.classList.toggle('tm-expanded');
   past.tabIndex=0;past.setAttribute('role','button');
   past.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();past.onclick()}};
  }
 }
 function play(){
  if(index>=scene.turns.length)return finish();
  stop(true);
  collapseCard();
  const t=scene.turns[index],mine=learnerTurn(t),token=epoch;
  phase=mine?'user':'partner';
  const active=()=>epoch===token&&box.open;
  footer.replaceChildren();bar.replaceChildren();
  node(bar,'strong',scene.title);node(bar,'span',(index+1)+' / '+scene.turns.length);
  button(bar,'一時停止',()=>pause('一時停止'));
  progress.value=index+1;
  const side=allRoles()?(t.speakerId===scene.roles[0].id?'tm-left':'tm-right'):(mine?'tm-right':'tm-left');
  const card=activeCard=node(log,'section','',side+(allRoles()?' tm-dual':''));

  const top=node(card,'div','','tm-bar');who(top,t.speakerId);
  const status=node(footer,'div','','tm-status');status.setAttribute('role','status');
  if(!mine){
   node(card,'strong',t.en);node(card,'small',t.ja);follow();
   status.textContent=rec?'相手の番　マイク待機中・採点なし':'相手の番　採点なし';
   if(rec){
    const idle=rec;
    idle.onresult=e=>{if(rec===idle&&active())idle.snapshot=Array.from(e.results,x=>x[0].transcript.trim())};
    idle.onend=()=>{if(rec===idle&&active()){rec=null;status.textContent='相手の番　次の返答でマイクを再接続'}};
    idle.onerror=idle.onaudioend=idle.onend;
   }
   if(effects)sound.cue();
   let leaving=false;
   function next(){
    if(!active()||leaving)return;
    leaving=true;clearTimeout(watch);sound.stop();status.textContent='返答の準備中…';
    watch=setTimeout(()=>{if(active()){index++;play()}},260);
   }
   const words=engine.tokens(t.en).length;
   if(!voiceOn){
    watch=setTimeout(next,Math.min(2400,[1150,800,550][d]+Math.max(0,words-4)*100));
    return;
   }
   function unavailable(){
    if(!active()||leaving)return;
    clearTimeout(watch);sound.stop();
    footer.replaceChildren();node(footer,'span','音声を再生できませんでした','tm-status');
    button(footer,'タップして再生',()=>{sound.unlock();read()});
    button(footer,'このセリフをスキップ',next);
   }
   function read(){
    footer.replaceChildren();footer.append(status);status.textContent='相手のセリフを再生中';
    // Wait for actual playback to finish. Allow for loading and slower voices.
    watch=setTimeout(unavailable,15000+Math.ceil(words*1200/rate));
    sound.speak(t,rate,next,unavailable);
   }
   read();return;
  }
  const clock=node(top,'b','準備中','tm-clock');
  const hint=node(card,'strong',t.en,'tm-hint');
  hint.style.opacity=display==='visible'?1:0;
  if(display!=='visible')hint.setAttribute('aria-hidden','true');
  node(card,'p',t.ja);

  const heard=node(card,'div','ここにあなたの声が文字で表示されます','tm-heard');
  const controls=node(footer,'div','','tm-flex tm-actions');
  let end=0,transcript='',used=false,base='',tries=0,remaining=seconds(t.en,d)*1000,closing=false,turnFinal=false;
  function done(){
   if(!active())return;
   const score=engine.compare(t.en,transcript).score;
   clock.replaceChildren();meter(clock,transcript?score:null,false);
   hint.style.opacity=1;hint.removeAttribute('aria-hidden');
   if(transcript&&score<100)heard.classList.add('tm-diff');
   heard.textContent=transcript?'認識結果　'+transcript:'認識結果なし';
   results.push({line:t.en,score,heard:transcript,used,speakerId:t.speakerId});
   // A skipped, silent or still-interim line may have a late final result.
   // Reset only in that case; normally one recognition session spans all the lines.
   if(allRoles()&&rec&&(!turnFinal||!transcript)){
    const old=rec;rec=null;try{old.abort()}catch{}
   }
   index++;play();
  }
  function drain(skip=false){
   if(!active()||closing)return;
   closing=true;clearInterval(timer);clearTimeout(advance);clearTimeout(watch);
   if(skip===true||!rec)return done();
   status.textContent='文字起こしを確定中…';
   watch=setTimeout(done,transcript?220:950);
  }
  function retry(){
   if(!active())return;
   stop();card.remove();activeCard=null;play();
  }
  function reveal(alpha){used=true;hint.style.opacity=alpha;hint.removeAttribute('aria-hidden')}
  if(display!=='visible')button(controls,'ヒントを見る',()=>reveal(1),'tm-help');
  button(controls,'マイク再接続',retry,'tm-reconnect');button(controls,'スキップ',()=>drain(true),'tm-skip');
  function tick(){
   if(!active()||closing)return;
   const left=Math.max(0,end-performance.now()),ratio=left/(seconds(t.en,d)*1000);
   clock.textContent=Math.ceil(left/1000)+'秒';clock.style.color=ratio<.3?'#be4231':'#00796f';
   if(display==='gradual'&&ratio<.5&&Number(hint.style.opacity)<1)reveal(Math.min(1,(.5-ratio)*2.5));
   if(!left)drain();
  }
  function listen(){
   if(!active()||closing)return;
   status.textContent=tries?'マイク再接続中…':'マイクを起動中…';follow();
   const reuse=!!rec;let r=rec;
   if(!reuse)try{r=createMainRecognition()}catch{}
   if(!r)return pause('音声認識に対応したブラウザで開いてください');
   rec=r;
   if(!reuse){r.lang='en-US';r.interimResults=true;r.continuous=true;r.snapshot=[]}
   const before=r.snapshot.slice();
   const valid=()=>active()&&r===rec;
   let started=false,chunk='',failed=false;
   watch=setTimeout(()=>{if(valid())pause('マイクを起動できません。権限をご確認ください')},10000);
   function ready(){
    if(!valid()||started||closing)return;
    started=true;clearTimeout(watch);status.textContent=allRoles()?'● '+scene.roles.find(r=>r.id===t.speakerId).label+' のセリフを音読':'● 英語で答えよう';
    // Some engines silently stop delivering events after playback, without onend.
    if(reuse && !allRoles() && voiceOn && !tries && !learnerTurn(scene.turns[index-1]))watch=setTimeout(()=>{
     if(!valid()||closing||transcript)return;
     clearInterval(timer);rec=null;tries++;
     try{r.abort()}catch{}
     status.textContent='マイク再接続中…';
     watch=setTimeout(listen,280);
    },2200);
    end=performance.now()+remaining;timer=setInterval(tick,80);tick();
   }
   r.onstart=()=>{if(valid()&&!closing&&!started){status.textContent='音声入力を準備中…';clearTimeout(watch);watch=setTimeout(ready,450)}};
   r.onaudiostart=ready;r.onsoundstart=ready;
   r.onspeechstart=()=>{if(valid()&&!closing){ready();clearTimeout(watch)}};
   r.onresult=e=>{
    if(!valid())return;
    ready();
    const raw=Array.from(e.results);
    r.snapshot=raw.map(x=>x[0].transcript.trim());
    let offset=0;
    while(offset<before.length&&r.snapshot[offset]===before[offset])offset++;
    const parts=raw.slice(offset);
    if(!parts.length)return;
    chunk=r.snapshot.slice(offset).join(' ').trim();
    const prior=before.slice(offset).join(' ');
    if(prior&&chunk.toLowerCase().startsWith(prior.toLowerCase()))chunk=chunk.slice(prior.length).trim();
    const prev=scene.turns[index-1];
    if(prev&&!learnerTurn(prev)){
     const words=engine.tokens(chunk),echo=engine.tokens(prev.en);
     if(echo.length&&echo.every((w,i)=>words[i]===w)&&engine.compare(t.en,chunk).score<100){
      chunk=words.slice(echo.length).join(' ');
     }
    }
    if(!chunk)return;
    if(!closing)clearTimeout(watch);
    clearTimeout(advance);transcript=(base+' '+chunk).trim();
    const score=engine.compare(t.en,transcript).score,final=parts.every(x=>x.isFinal);turnFinal=final;
    heard.textContent=transcript;follow();
    if(closing)return;
    status.textContent=(final?'認識結果':'● 聞き取り中')+'　Accuracy '+score+'%';
    // In both-role reading, wait for a finalized recognition segment before advancing.
    // Otherwise the final event for the previous line could be credited to the next speaker.
    if((!allRoles()||final)&&pass(score,d,final))advance=setTimeout(drain,final?250:500);
   };
   r.onerror=e=>{
    if(!valid())return;
    if(/not-allowed|audio-capture|language-not-supported/.test(e.error))return pause('マイクの許可と音声入力の設定をご確認ください');
    failed=!['no-speech','aborted'].includes(e.error);
    if(failed)pause('音声認識が中断されました。接続を確認してください');
   };
   r.onend=()=>{
    if(!valid())return;
    clearInterval(timer);clearTimeout(watch);clearTimeout(advance);rec=null;
    if(started)remaining=Math.max(0,end-performance.now());
    if(closing||!remaining||pass(engine.compare(t.en,transcript).score,d,true))return done();
    base=transcript;
    if(++tries>4)return pause('マイクが停止しました');
    status.textContent='マイク再接続中…';watch=setTimeout(listen,250);
   };
   r.onaudioend=()=>{
    if(!valid()||closing)return;
    clearTimeout(watch);
    watch=setTimeout(()=>{if(valid()&&!closing){r.onend();try{r.abort()}catch{}}},400);
   };
   if(reuse)return ready();
   try{r.start()}catch{rec=null;if(++tries<=3)watch=setTimeout(listen,350);else pause('マイクを再起動してください')}
  }
  listen();
 }
 function meter(parent,value,large){
  const gauge=node(parent,'div','',large?'tm-meter tm-overall':'tm-meter tm-mini');
  gauge.setAttribute('role','img');
  gauge.setAttribute('aria-label','Accuracy '+(value===null?'未採点':value+'%'));
  const dial=node(gauge,'div','','tm-dial');
  dial.style.setProperty('--angle',((value??0)*1.8)+'deg');
  if(value===null)gauge.classList.add('tm-unscored');
  else if(value<80)gauge.classList.add('tm-learning');
  const number=node(dial,'span',value===null?'—':String(value),'tm-value');
  if(value!==null)node(number,'span','%','tm-unit');
  if(!large)node(gauge,'span',value===null?'未採点':'Accuracy','tm-meter-label');
 }
 function finish(){
  collapseCard();stop();phase='result';bar.replaceChildren();footer.replaceChildren();
  const scored=results.filter(r=>r.heard);
  const avg=scored.length?Math.round(scored.reduce((n,r)=>n+r.score,0)/scored.length):null;
  box.classList.add('tm-result');progress.hidden=true;
  node(bar,'strong',scene.title);node(bar,'span','リハーサル結果');
  const summary=node(footer,'div','','tm-summary');
  if(avg!==null&&avg>90){
   summary.classList.add('tm-celebrate');
   const sparks=node(summary,'div','','tm-sparks');sparks.setAttribute('aria-hidden','true');
   for(let i=0;i<22;i++){
    const spark=node(sparks,'i','');
    spark.style.setProperty('--x',(3+(i*31)%94)+'%');
    spark.style.setProperty('--delay',(i%7)*.055+'s');
    spark.style.setProperty('--tilt',(i%2?1:-1)*(18+i*2)+'deg');
   }
  }
  meter(summary,avg,true);
  const detail=node(summary,'div','','tm-summary-detail');
  node(detail,'strong','総合 Accuracy');
  node(detail,'span',avg===null?'未採点':'達成 '+results.filter(r=>r.score>=modes[d][1]).length+' / '+results.length);
  if(allRoles())node(detail,'small','二役 · '+scored.length+' / '+scene.turns.length+' 発話を採点');
  node(detail,'small','未採点 '+(results.length-scored.length)+'　·　ヒント '+results.filter(r=>r.used).length+'回');
  const actions=node(footer,'div','','tm-result-actions');
  button(actions,'もう一度',start,'tm-go');
  if(!allRoles())button(actions,'役を交代',()=>{role=scene.roles.find(r=>r.id!==role).id;start()});
  else if(display==='visible')button(actions,'記憶に挑戦',()=>{display='gradual';displayChosen=true;start()});

  if(d<2)button(actions,'テンポアップ',()=>{d++;start()});
  button(actions,'設定に戻る',setup);follow();
 }
 setup();box.showModal();
}
const api={open,seconds,pass};
if(typeof module!=='undefined')module.exports=api;else root.RealTalkMission=api;
})(globalThis);

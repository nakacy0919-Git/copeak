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
 const main=box.querySelector('main'),synth=root.speechSynthesis;
 let role=engine.roleForTarget(scene),d=1,index=0,epoch=0,rec=null,timer,watch,advance,results=[],phase='setup',hints=true;
 function node(parent,tag,str,cls=''){const n=document.createElement(tag);n.className=cls;n.textContent=str;parent.append(n);return n}
 function button(parent,text,fn,cls=''){const b=node(parent,'button',text,cls);b.type='button';b.onclick=fn;return b}
 function who(parent,id){
  const name=scene.roles.find(r=>r.id===id).label;
  const w=node(parent,'div',name,'tm-who');w.prepend(root.CopeakRealTalkNative.avatar(scene.id,name));return w;
 }
 function stop(){
  epoch++;clearInterval(timer);clearTimeout(watch);clearTimeout(advance);
  const old=rec;rec=null;try{old?.abort()}catch{}
  if(phase==='partner')synth?.cancel();
 }
 function clear(next){stop();phase=next;main.replaceChildren();main.scrollTop=0;return epoch}
 function close(){stop();box.remove();document.removeEventListener('visibilitychange',hide);root.removeEventListener('pagehide',close)}
 function hide(){if(document.hidden&&['partner','user'].includes(phase))pause('一時停止しました')}
 box.onclose=close;box.querySelector('button').onclick=()=>box.close();
 root.addEventListener('pagehide',close);document.addEventListener('visibilitychange',hide);
 function setup(){
  box.classList.remove('tm-live');clear('setup');node(main,'h2',scene.title);node(main,'p','あなたの役を選択');
  const roles=node(main,'div','','tm-flex');
  for(const r of scene.roles){const b=button(roles,'',()=>{role=r.id;setup()});who(b,r.id);b.setAttribute('aria-pressed',String(r.id===role))}
  node(main,'p','テンポと自動進行の条件');
  const tempos=node(main,'div','','tm-flex');
  modes.forEach(([label,goal,sec],i)=>{const b=button(tempos,label,()=>{d=i;setup()});node(b,'small',sec+'秒〜 ／ '+goal+'%');b.setAttribute('aria-pressed',String(i===d))});
  const label=node(main,'label','残り時間が半分になったら英文を徐々に表示');
  const chk=document.createElement('input');chk.type='checkbox';chk.checked=hints;chk.onchange=()=>hints=chk.checked;label.prepend(chk);
  node(main,'small','相手の音声が終わり、マイクがオンになったら英語で返答。時間切れでも会話は続きます。');
  node(main,'small','Accuracy は音声認識した語句と台本の一致率です。');
  button(main,'リハーサル開始',start,'tm-go');
 }
 let log,footer,bar,progress,activeCard,serial=0;
 function start(){
  results=[];index=0;clear('ready');box.classList.add('tm-live');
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
  button(footer,'このセリフから再開',()=>{activeCard?.remove();play()},'tm-go');
  button(footer,'設定に戻る',setup);
 }
 function play(){
  if(index>=scene.turns.length)return finish();
  stop();const t=scene.turns[index],mine=t.speakerId===role,token=epoch;
  phase=mine?'user':'partner';
  const active=()=>epoch===token&&box.open;
  footer.replaceChildren();bar.replaceChildren();
  node(bar,'strong',scene.title);node(bar,'span',(index+1)+' / '+scene.turns.length);
  button(bar,'一時停止',()=>pause('一時停止'));
  progress.value=index+1;
  const card=activeCard=node(log,'section','',mine?'tm-right':'tm-left');
  const top=node(card,'div','','tm-bar');who(top,t.speakerId);
  const status=node(footer,'div','','tm-status');status.setAttribute('role','status');
  if(!mine){
   node(card,'strong',t.en);node(card,'small',t.ja);follow();
   status.textContent='相手の番　マイク OFF';
   let leaving=false;
   function next(){
    if(!active()||leaving)return;
    leaving=true;clearTimeout(watch);synth?.cancel();status.textContent='マイク切り替え中…';
    watch=setTimeout(()=>{if(active()){index++;play()}},260);
   }
   function silent(){
    if(!active()||leaving)return;
    clearTimeout(watch);status.textContent='文字で進行中　マイク OFF';
    watch=setTimeout(next,Math.max(2600,t.en.length*75));
   }
   button(footer,'次へ',next);
   try{
    const u=new SpeechSynthesisUtterance(t.en);u.lang='en-US';u.rate=modes[d][3];
    const voice=engine.voiceCandidates(synth.getVoices(),t.speakerId)[0];if(voice)u.voice=voice;
    u.onend=next;u.onerror=silent;watch=setTimeout(silent,Math.max(6500,t.en.length*160));synth.speak(u);
   }catch{silent()}return;
  }
  const clock=node(top,'b','準備中','tm-clock');
  node(card,'p',t.ja);
  const hint=node(card,'strong',t.en,'tm-hint');hint.style.opacity=0;hint.setAttribute('aria-hidden','true');
  const heard=node(card,'div','ここにあなたの声が文字で表示されます','tm-heard');
  const controls=node(footer,'div','','tm-flex');
  let end=0,transcript='',used=false,base='',tries=0,remaining=seconds(t.en,d)*1000,closing=false;
  function done(){
   if(!active())return;
   const score=engine.compare(t.en,transcript).score;
   clock.textContent='Accuracy '+score+'%';clock.style.color=score>=modes[d][1]?'#006d60':'#994326';
   hint.style.opacity=1;hint.removeAttribute('aria-hidden');
   heard.textContent=transcript?'認識結果　'+transcript:'認識結果なし';
   results.push({line:t.en,score,heard:transcript,used});index++;play();
  }
  function drain(){
   if(!active()||closing)return;
   closing=true;clearInterval(timer);clearTimeout(advance);clearTimeout(watch);
   if(!rec)return done();
   status.textContent='文字起こしを確定中…';
   const last=rec;
   watch=setTimeout(()=>{if(active()&&rec===last)pause('マイクの終了を確認できません。もう一度お試しください')},4000);
   try{last.stop()}catch{}
  }
  function reveal(alpha){used=true;hint.style.opacity=alpha;hint.removeAttribute('aria-hidden')}
  button(controls,'ヒントを見る',()=>reveal(1));
  button(controls,'スキップ',drain);
  function tick(){
   if(!active()||closing)return;
   const left=Math.max(0,end-performance.now()),ratio=left/(seconds(t.en,d)*1000);
   clock.textContent=Math.ceil(left/1000)+'秒';clock.style.color=ratio<.3?'#be4231':'#00796f';
   if(hints&&ratio<.5&&Number(hint.style.opacity)<1)reveal(Math.min(1,(.5-ratio)*2.5));
   if(!left)drain();
  }
  function listen(){
   if(!active()||closing)return;
   status.textContent=tries?'マイク再接続中…':'マイクを起動中…';follow();
   let r;
   try{r=createMainRecognition()}catch{}
   if(!r)return pause('音声認識に対応したブラウザで開いてください');
   rec=r;r.lang='en-US';r.interimResults=true;
   const valid=()=>active()&&r===rec;
   let started=false,chunk='',failed=false;
   watch=setTimeout(()=>{if(valid())pause('マイクを起動できません。権限をご確認ください')},10000);
   function ready(){
    if(!valid()||started||closing)return;
    started=true;clearTimeout(watch);status.textContent='● マイク ON　英語で答えよう';
    end=performance.now()+remaining;timer=setInterval(tick,80);tick();
   }
   r.onstart=()=>{if(valid()&&!closing&&!started){status.textContent='音声入力を準備中…';clearTimeout(watch);watch=setTimeout(ready,450)}};
   r.onaudiostart=ready;r.onsoundstart=ready;r.onspeechstart=ready;
   r.onresult=e=>{
    if(!valid())return;
    ready();clearTimeout(advance);
    const parts=Array.from(e.results);
    if(!parts.length)return;
    chunk=parts.map(x=>x[0].transcript.trim()).join(' ').trim();
    if(!chunk)return;
    transcript=(base+' '+chunk).trim();
    const score=engine.compare(t.en,transcript).score,final=parts.every(x=>x.isFinal);
    heard.textContent=transcript;follow();
    if(closing)return;
    status.textContent=(final?'認識結果':'● 聞き取り中')+'　Accuracy '+score+'%';
    if(pass(score,d,final))advance=setTimeout(drain,final?250:500);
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
   try{r.start()}catch{rec=null;if(++tries<=3)watch=setTimeout(listen,350);else pause('マイクを再起動してください')}
  }
  listen();
 }
 function finish(){
  stop();phase='result';bar.replaceChildren();footer.replaceChildren();
  const avg=Math.round(results.reduce((n,r)=>n+r.score,0)/results.length);
  node(bar,'strong','Accuracy '+avg+'%');
  node(bar,'span','達成 '+results.filter(r=>r.score>=modes[d][1]).length+' / '+results.length+'　ヒント '+results.filter(r=>r.used).length+'回');
  button(footer,'もう一度',start,'tm-go');button(footer,'役を交代',()=>{role=scene.roles.find(r=>r.id!==role).id;start()});
  if(d<2)button(footer,'テンポアップ',()=>{d++;start()});
  button(footer,'設定に戻る',setup);follow();
 }
 setup();box.showModal();
}
const api={open,seconds,pass};
if(typeof module!=='undefined')module.exports=api;else root.RealTalkMission=api;
})(globalThis);

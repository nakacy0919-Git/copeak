(function(root){
'use strict';
const engine=typeof module!=='undefined'?require('./realtalk-engine.js'):root.CopeakRealTalk;
const modes=[['ゆっくり',80,8,.8],['標準',85,6,1],['速め',90,4,1.12]];
const seconds=(text,d)=>modes[d][2]+Math.ceil(Math.max(0,engine.tokens(text).length-6)*[.65,.5,.4][d]);
const pass=(score,d,final)=>score===100||(final&&score>=modes[d][1]);
function open(scene){
 if(document.getElementById('rtMission')||typeof isMainRecording!=='undefined'&&isMainRecording)return;
 const box=document.createElement('dialog');box.id='rtMission';box.setAttribute('aria-label','タイムミッション');
 box.innerHTML=`<header><strong>Copeak <b>Time Mission</b></strong><button aria-label="閉じる">×</button></header><main></main>`;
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
  clear('setup');node(main,'h2',scene.title);node(main,'p','あなたの役を選択');
  const roles=node(main,'div','','tm-flex');
  for(const r of scene.roles){const b=button(roles,'',()=>{role=r.id;setup()});who(b,r.id);b.setAttribute('aria-pressed',String(r.id===role))}
  node(main,'p','テンポと自動進行の条件');
  const tempos=node(main,'div','','tm-flex');
  modes.forEach(([label,goal,sec],i)=>{const b=button(tempos,label,()=>{d=i;setup()});node(b,'small',sec+'秒〜 ／ '+goal+'%');b.setAttribute('aria-pressed',String(i===d))});
  const label=node(main,'label','残り時間が半分になったら英文を徐々に表示');
  const chk=document.createElement('input');chk.type='checkbox';chk.checked=hints;chk.onchange=()=>hints=chk.checked;label.prepend(chk);
  node(main,'small','相手の音声が終わり、マイクがオンになったら英語で返答。時間切れでも会話は続きます。');
  node(main,'small','Accuracy は音声認識した語句と台本の一致率です。');
  button(main,'ミッション開始',start,'tm-go');
 }
 function start(){results=[];index=0;play()}
 function pause(msg){
  clear('paused');node(main,'h2',msg);
  button(main,'このセリフから再開',play,'tm-go');
  button(main,'役とテンポを選び直す',setup);
 }
 function play(){
  if(index>=scene.turns.length)return finish();
  const t=scene.turns[index],mine=t.speakerId===role,token=clear(mine?'user':'partner');
  const active=()=>epoch===token&&box.open;
  const bar=node(main,'div','','tm-bar');
  node(bar,'strong',(index+1)+' / '+scene.turns.length);
  node(bar,'span',results.length?'前回 '+results.at(-1).score+'%':'');
  button(bar,'一時停止',()=>pause('一時停止'));
  const progress=node(main,'progress','');progress.max=scene.turns.length;progress.value=index+1;
  function partner(line){
   const card=node(main,'section','','tm-left');who(card,line.speakerId);node(card,'strong',line.en);node(card,'small',line.ja);
  }
  if(!mine){
   partner(t);const status=node(main,'p','相手のセリフを再生中…');
   function next(){if(!active())return;index++;play()}
   function silent(){if(!active())return;clearTimeout(watch);status.textContent='音声を再生できないため文字で進みます';watch=setTimeout(next,Math.max(2600,t.en.length*75))}
   button(main,'次へ',next);
   try{
    const u=new SpeechSynthesisUtterance(t.en);u.lang='en-US';u.rate=modes[d][3];
    const voice=engine.voiceCandidates(synth.getVoices(),t.speakerId)[0];if(voice)u.voice=voice;
    u.onend=next;u.onerror=silent;watch=setTimeout(silent,Math.max(6500,t.en.length*160));synth.speak(u);
   }catch{silent()}return;
  }
  const prev=scene.turns[index-1];if(prev&&prev.speakerId!==role)partner(prev);
  const card=node(main,'section','','tm-right'),top=node(card,'div','','tm-bar');who(top,role);
  const clock=node(top,'b','準備中','tm-clock');
  node(card,'p',t.ja);
  const hint=node(card,'strong',t.en,'tm-hint');hint.style.opacity=0;hint.setAttribute('aria-hidden','true');
  const status=node(main,'div','マイクを起動中…','tm-status');status.setAttribute('role','status');
  const heard=node(main,'small','');
  const controls=node(main,'div','','tm-flex');
  let end=0,best=0,transcript='',used=false,base='',tries=0;
  const duration=seconds(t.en,d)*1000;
  function done(){
   if(!active())return;
   results.push({line:t.en,score:best,heard:transcript,used});index++;play();
  }
  function reveal(alpha){used=true;hint.style.opacity=alpha;hint.removeAttribute('aria-hidden')}
  button(controls,'ヒントを見る',()=>reveal(1));
  button(controls,'スキップ',done);
  function tick(){
   if(!active())return;
   const left=Math.max(0,end-performance.now()),ratio=left/duration;
   clock.textContent=Math.ceil(left/1000)+'秒';clock.style.color=ratio<.3?'#be4231':'#00796f';
   if(hints&&ratio<.5&&Number(hint.style.opacity)<1)reveal(Math.min(1,(.5-ratio)*2.5));
   if(!left){ if(rec&&!rec.finishing){const last=rec;last.finishing=true;clearInterval(timer);watch=setTimeout(done,400);try{last.stop()}catch{done()} }else done() }
  }
  function listen(){
   if(!active())return;
   let r;
   try{r=createMainRecognition()}catch{}
   if(!r)return pause('音声認識に対応したブラウザで開いてください');
   rec=r;r.lang='en-US';r.onaudiostart=r.onsoundstart=r.onspeechstart=null;
   const valid=()=>active()&&r===rec;
   watch=setTimeout(()=>{if(valid())pause('マイクを起動できません。権限をご確認ください')},10000);
   r.onstart=()=>{
    if(!valid())return;clearTimeout(watch);status.textContent='● マイク ON　英語で答えよう';
    if(!end){end=performance.now()+duration;timer=setInterval(tick,80);tick()}
   };
   let chunk='';
   r.onresult=e=>{
    if(!valid())return;
    clearTimeout(advance);
    chunk=Array.from(e.results,x=>x[0].transcript.trim()).join(' ');
    const full=(base+' '+chunk).trim();
    const score=engine.compare(t.en,full).score;
    best=score;transcript=full;
    heard.textContent=full;status.textContent='Accuracy '+score+'%';
    if(pass(score,d,Array.from(e.results).every(x=>x.isFinal)))advance=setTimeout(done,score===100?120:370);
   };
   r.onerror=e=>{if(valid()&&!['no-speech','aborted'].includes(e.error))pause(/not-allowed/.test(e.error)?'マイクの使用を許可してください':'音声認識が中断されました。接続とマイクを確認してください')};
   r.onend=()=>{
    if(!valid())return;clearTimeout(watch);rec=null;if(r.finishing)return done();
    if(pass(best,d,true)&&transcript=== (base+' '+chunk).trim())return done();
    base=(base+' '+chunk).trim();
    if(++tries>4||!end)return pause('マイクが停止しました');
    status.textContent='マイク再接続中…';watch=setTimeout(listen,180);
   };
   try{r.start()}catch{pause('マイクを再起動してください')}
  }
  listen();
 }
 function finish(){
  clear('result');const avg=Math.round(results.reduce((n,r)=>n+r.score,0)/results.length);
  node(main,'h2','Accuracy '+avg+'%');
  node(main,'p','目標達成 '+results.filter(r=>r.score>=modes[d][1]).length+' / '+results.length+'　ヒント表示 '+results.filter(r=>r.used).length+'回');
  const buttons=node(main,'div','','tm-flex');
  button(buttons,'もう一度',start,'tm-go');button(buttons,'役を交代',()=>{role=scene.roles.find(r=>r.id!==role).id;start()});
  if(d<2)button(buttons,'テンポアップ',()=>{d++;start()});
  button(main,'設定に戻る',setup);
  for(const r of results){const item=node(main,'section','','tm-left');node(item,'strong',r.score+'%　'+r.line);node(item,'small','認識結果　'+(r.heard||'発話なし'))}
 }
 setup();box.showModal();
}
const api={open,seconds,pass};
if(typeof module!=='undefined')module.exports=api;else root.RealTalkMission=api;
})(globalThis);

(function(){
'use strict';
const lessons=window.CopeakWritingCycleLessons;
const $=id=>document.getElementById(id);
const stage=$('stage'), select=$('mission');
const names=['READ','NOTICE','EXPAND','INTERNALIZE','TRANSFER'];
const subtitles=['短い主張を音読する','追加表現の役割に気づく','英文を成長させて音読する','表現を思い出して書く','別のテーマに応用する'];
const key='copeak-writing-cycle-completed-v1';
let completed=new Set(),idx=0,step=0,part=0,ready=false,recognition=null,session=0;
try{const value=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(value))completed=new Set(value.filter(x=>lessons.some(l=>l.id===x)));}catch(_){}
const current=()=>lessons[idx];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).toLowerCase().replace(/[‘’]/g,"'").replace(/[.,!?;:]/g,' ').replace(/\s+/g,' ').trim();
const words=s=>norm(s).split(' ').filter(Boolean);
function score(target,spoken){
 const a=words(target),b=words(spoken);let prev=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++)row[j]=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=row;}
 return Math.max(0,Math.round(100*(1-prev[b.length]/Math.max(1,a.length))));
}
function stop(){session++;if(recognition){try{recognition.abort();}catch(_){}recognition=null;}if('speechSynthesis' in window)window.speechSynthesis.cancel();}
function refreshSelect(){
 select.replaceChildren(...lessons.map((l,i)=>new Option(l.level+' · '+l.topic+(completed.has(l.id)?' ✓':''),String(i))));select.value=String(idx);
 $('mission-note').textContent=completed.size+' / '+lessons.length+' ミッション完了（この端末）';
}
function progress(){
 for(let i=0;i<5;i++)$('node'+i).setAttribute('class',i<step?'done':i===step?'active':'');
 $('progress').style.width=(step/5*100)+'%';
 $('progress').parentElement.setAttribute('aria-valuenow',String(step));
 $('progress-count').textContent=step+' / 5';
 $('mission-skill').textContent=current().skill;
 $('mission-ja').textContent=current().ja;
}
function sentence(parts,animate){
 const [before,added,after]=parts;
 // Keep whitespace outside the inline block so word boundaries stay natural.
 const start=added.match(/^\s*/)[0],end=added.match(/\s*$/)[0],middle=added.trim();
 return '<div class="sentence" id="sentence">'+esc(before)+esc(start)+'<span class="'+(animate?'grow':'')+'"><span class="added">'+esc(middle)+'</span></span>'+esc(end)+esc(after)+'</div>';
}
function setFeedback(text,kind){const el=$('feedback');if(el){el.textContent=text;el.className='feedback '+(kind||'');}}
function unlock(){ready=true;$('next').disabled=false;}
function readingControls(){
 return '<div class="actions"><button id="listen" type="button">▶ お手本を聞く</button><button id="mic" type="button">🎙 音読チェック</button><button id="manual" type="button">自分で音読を確認</button></div><p class="score">目安：認識された単語の一致率 85%以上（発音そのものの評価ではありません）</p><p id="feedback" class="feedback" role="status" aria-live="polite"></p>';
}
function bindReading(text){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 $('listen').disabled=!('speechSynthesis' in window);
 $('listen').onclick=()=>{if(recognition)return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.9;window.speechSynthesis.speak(u);};
 $('mic').disabled=!SR;
 if(!SR)setFeedback('音声認識非対応のブラウザです。お手本を聞き、自己確認で進んでください。');
 $('manual').onclick=()=>{stop();$('stop').hidden=true;$('mic').disabled=!SR;$('listen').disabled=!('speechSynthesis' in window);setFeedback('自己確認でクリア（自動スコアなし）','correct');unlock();};
 $('mic').onclick=()=>{
  if(!SR||recognition)return;
  if('speechSynthesis' in window)window.speechSynthesis.cancel();
  const token=++session;let r,transcript='',failed=false;
  try{r=new SR();}catch(_){setFeedback('音声認識を開始できません。自己確認を利用してください。','error');return;}
  recognition=r;r.lang='en-US';r.continuous=true;r.interimResults=false;
  $('mic').disabled=true;$('listen').disabled=true;setFeedback('音読してください。');
  r.onresult=e=>{if(token!==session)return;for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)transcript+=' '+e.results[i][0].transcript;};
  r.onerror=()=>{if(token!==session)return;failed=true;setFeedback('音声認識が中断されました。再試行または自己確認を選んでください。','error');};
  r.onend=()=>{if(token!==session)return;recognition=null;$('mic').disabled=false;$('listen').disabled=!('speechSynthesis' in window);$('stop').hidden=true;if(failed)return;if(!transcript.trim()){setFeedback('音声を認識できませんでした。もう一度試してください。','error');return;}const value=score(text,transcript);setFeedback('単語一致率 '+value+'%'+(value>=85?' · Clear!':' · もう一度読んでみましょう。'),value>=85?'correct':'error');if(value>=85)unlock();};
  $('stop').hidden=false;$('stop').onclick=()=>{try{r.stop();}catch(_){}};
  try{r.start();}catch(_){recognition=null;$('mic').disabled=false;$('listen').disabled=!('speechSynthesis' in window);$('stop').hidden=true;setFeedback('開始できませんでした。再試行または自己確認を選んでください。','error');}
 };
}
function question(before,answer,after,hint){
 return '<div class="sentence">'+esc(before)+' <span style="color:#7353b5">________</span> '+esc(after)+'</div><p class="muted">ヒント：'+esc(hint)+'</p><form id="answer-form"><label for="answer">追加する英語表現</label><input id="answer" class="answer" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit" class="primary">答え合わせ</button><button type="button" id="hint">型を確認</button></form><p id="feedback" class="feedback" role="status" aria-live="polite"></p><div id="reveal" hidden></div>';
}
function bindQuestion(before,answer,after){
 $('hint').onclick=()=>setFeedback('Writing pattern: '+current().pattern);
 $('answer-form').onsubmit=e=>{e.preventDefault();if(norm($('answer').value)===norm(answer)){
  setFeedback('Correct! 模範の表現と一致しました。','correct');
  $('reveal').hidden=false;stage.querySelector('.sentence').outerHTML=sentence([before,answer,after],true);$('reveal').innerHTML='<button id="read-answer" type="button">▶ 完成した英文を聞く</button>';
  $('read-answer').disabled=!('speechSynthesis' in window);$('read-answer').onclick=()=>{window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(before+answer+after);u.lang='en-US';u.rate=.9;window.speechSynthesis.speak(u);};
  $('answer-form').hidden=true;unlock();
 }else setFeedback('まだ模範表現と一致していません。この練習では指定された型を使ってください。','error');};
}
function render(focus=false){
 stop();ready=false;progress();const l=current();
 if(step===5){
  stage.innerHTML='<div class="stage-header"><span class="chip">CYCLE COMPLETE</span><h2 id="stage-heading" tabindex="-1" class="stage-heading">一周クリア！</h2></div><div class="stage-body"><div class="complete-card"><div class="complete-icon" aria-hidden="true">✓</div><span class="tag">NEW SKILL</span><strong>'+esc(l.pattern)+'</strong><p>別のテーマでも表現を使えました。次の教材で新しい型を身につけましょう。</p></div></div><div class="stage-footer"><button id="retry">もう一周</button><button class="primary" id="new">次のミッション →</button></div>';
  $('retry').onclick=()=>start(idx);$('new').onclick=()=>start((idx+1)%lessons.length);
  if(focus)$('stage-heading').focus();return;
 }
 let body='',readText=null,questionParts=null;
 if(step===0){body='<div class="sentence">'+esc(l.base)+'</div><p class="muted">'+esc(l.baseJa)+'</p>'+readingControls();readText=l.base;}
 if(step===1){
  const opts=l.notice.slice();const shift=idx%opts.length;opts.push(...opts.splice(0,shift));
  body=sentence(l.growth[0],true)+'<p>黄色の部分は、何のために追加されていますか？</p>'+opts.map(x=>'<button class="choice" type="button" aria-pressed="false">'+esc(x)+'</button>').join('')+'<p id="feedback" class="feedback" role="status" aria-live="polite"></p>';
 }
 if(step===2){const row=l.growth[part];body='<p class="tag">GROWTH '+(part+1)+' / '+l.growth.length+'</p>'+sentence(row,true)+'<p><strong>＋ '+esc(row[3])+'</strong></p><button id="replay" type="button">↻ 伸びるアニメーションを再生</button>'+readingControls();readText=row.slice(0,3).join('');}
 if(step===3){questionParts=l.recall[part];body=question(...questionParts);}
 if(step===4){const [topic,b,a,c,h]=l.transfer[part];questionParts=[b,a,c,h];body='<p class="topic">'+esc(l.topic)+' <span class="transfer-arrow">→</span> '+esc(topic)+'</p><p class="tag">TRANSFER '+(part+1)+' / '+l.transfer.length+'</p><p>同じ表現の型を、新しいトピックで使いましょう。</p>'+question(b,a,c,h);}
 const total=step===2?l.growth.length:step===3?l.recall.length:step===4?l.transfer.length:1;
 stage.innerHTML='<div class="stage-header"><div class="topline"><span class="tag">'+l.level+' · STAGE '+(step+1)+' / 5</span><span class="chip">'+esc(l.topic)+'</span></div><h2 id="stage-heading" tabindex="-1" class="stage-heading">'+names[step]+'</h2><p class="muted">'+subtitles[step]+'</p></div><div class="stage-body">'+body+(readText!==null?'<button id="stop" type="button" hidden>■ 音読終了・判定</button>':'')+'</div><div class="stage-footer"><span class="progress-note muted">'+(total>1?'Practice '+(part+1)+' / '+total:'Stage '+(step+1)+' of 5')+'</span><button type="button" id="next" class="primary" disabled>'+(step===4&&part===l.transfer.length-1?'Cycle Clear!':'クリアして次へ →')+'</button></div>';
 if(readText!==null)bindReading(readText);
 if(step===1)stage.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{stage.querySelectorAll('.choice').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));if(b.textContent===l.notice[0]){setFeedback('Correct! '+l.pattern,'correct');stage.querySelectorAll('.choice').forEach(x=>x.disabled=true);unlock();}else setFeedback('追加された語句の働きを考えてみましょう。','error');});
 if(step===2)$('replay').onclick=()=>{if(recognition)return;const old=$('sentence');const t=document.createElement('template');t.innerHTML=sentence(l.growth[part],true);old.replaceWith(t.content.firstElementChild);};
 if(questionParts)bindQuestion(...questionParts.slice(0,3));
 $('next').onclick=()=>{if(!ready)return;const total=step===2?l.growth.length:step===3?l.recall.length:step===4?l.transfer.length:1;if(part+1<total)part++;else{step++;part=0;}if(step===5){completed.add(l.id);try{localStorage.setItem(key,JSON.stringify([...completed]));}catch(_){}refreshSelect();}render(true);};
 if(focus)$('stage-heading').focus();
}
function start(i){idx=i;step=0;part=0;refreshSelect();render(true);}
select.onchange=()=>start(Number(select.value));window.addEventListener('pagehide',stop);
$('info').onclick=()=>$('info-dialog').showModal();
refreshSelect();render();
})();

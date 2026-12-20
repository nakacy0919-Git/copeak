(()=>{'use strict';const $=id=>document.getElementById(id),F=window.CopeakFlow,E=window.CopeakProsody,S=window.CopeakStress,R=window.CopeakRhythm,A=window.CopeakAssessment,G=window.CopeakGame,V=window.CopeakResearch,L=window.CopeakProsodyLesson,C=window.CopeakLearnerCoach,O=window.CopeakOnset,M=window.CopeakMotion,N=window.CopeakLearning,P=window.CopeakPassage,B=window.CopeakBeat,J=window.CopeakJourney;const practiceLevel=()=>passageActive()?'basic':N.level($('levelSelect').value);let background=null,closing=Promise.resolve(),onset=O.create(),selected=0,frames=[],ctx=null,source=null,node=null,sink=null,timer=null,raf=0,epoch=0,active=false,reference=null,first=null,start=0,lastRender=0,refining=false,demoActive=false,demoProgress=0,demoEpoch=0,wordResult=null,offline=false,wordNote='単語認識 OFF · 音響練習のみ';let step=1,journeyFinished=false,journeyRecorded=false,journeySelf=false,journeyPlayed=false,journeySound=null;let custom=null,passage=false,beatMode='beat',beatRaf=0,beatStarted=0,beatTimeline=null,beatCurrent=null,beatNodes=new Map(),beatRows=[];let passageSignature='',reviewSignature='',passageResultShown=false;
let uiLang='en',tts=null,passageNavSignature='';
const en=()=>uiLang==='en';
const sampleParagraphs=["Small actions can make a big difference in our world. Every day, we make choices that affect the environment around us. We can bring a reusable bottle to school, turn off lights when we leave a room, and choose to walk when a place is close to home.","At first, these choices may seem too small to matter. However, when many people make the same effort, the results can be surprising. A class that saves paper every week can reduce waste over a school year. Friends can also encourage one another to build better habits together.","Taking action does not mean that we have to change everything at once. We can start with one simple goal and try it for a few days. If something is difficult, we can ask others for ideas. Sharing our experiences helps us learn what works in our daily lives.","The most important thing is to keep going, even when progress feels slow. Small steps teach us that our choices have meaning. By working together, we can create a cleaner and kinder community. We do not need to wait for the perfect moment. We can start making a difference today."];
const sampleGroups=sampleParagraphs.map(p=>p.match(/[^.!?]+[.!?]?/g).map(x=>L.template(x.trim())));
const passageActive=()=>passage||!!custom;
const groups=()=>custom?P.group(custom.items.map(text=>L.template(text))):sampleGroups;
const current=()=>passageActive()?P.combine(groups()[selected]||groups()[0]):F.practiceTemplate(selected,$('focusMode').value);
const total=()=>passageActive()?groups().length:F.templates.length;
const sentenceText=i=>passageActive()?((en()?'Part ':'区間 ')+(i+1)+' · '+P.combine(groups()[i]).words.length+' words'):(F.templates[i].topic?F.templates[i].topic+' · ':'')+F.templates[i].words.join(' ');
function syncPassage(){
 const is=passageActive();document.body.classList.toggle('passage-mode',is);
 $('passagePanel').hidden=!is;$('guideStage').hidden=is||beatMode==='beat';$('passageToggle').textContent=is?(en()?'Short Sentences':'短文練習'):(en()?'Long Passage':'長文練習');$('passageToggle').setAttribute('aria-pressed',String(is));
 $('sentenceNav').hidden=is&&total()===1;$('lessonPickerWrap').hidden=is&&total()===1;
 syncBeatUI();if(!is){document.body.classList.remove('passage-result');return;}
 const t=current();$('passageTitle').textContent=custom?(en()?'Your Passage':'教材の英文'):'The Power of Small Actions';
 const gs=groups(),counts=gs.map(g=>P.combine(g).words.length),all=counts.reduce((a,b)=>a+b,0),locked=$('sentenceSelect').disabled;
 $('fullPassage').disabled=locked;$('fullPassage').textContent=en()?'Full Passage':'全文を見る';
 const navSig=JSON.stringify([selected,counts,locked,uiLang]);
 if(navSig!==passageNavSignature){passageNavSignature=navSig;const tabs=$('passageTabs');tabs.replaceChildren();let offset=0;counts.forEach((n,i)=>{const b=document.createElement('button');b.type='button';b.disabled=locked;b.setAttribute('aria-current',String(i===selected));b.textContent=(en()?'Part ':'区間 ')+(i+1)+' · '+(offset+1)+'–'+(offset+n);offset+=n;b.onclick=()=>change(i);tabs.append(b);});}
 $('passageProgress').textContent=t.words.length+' / '+all+' words · '+(selected+1)+' / '+total();
 $('passageLimit').textContent=(total()>1?'長い教材は60語以内の区間に分けています。':'全文を一度に読みましょう。')+' 1回の録音は最大約59秒。'+(custom?' 強調語と区切りは自動提案です。':'')+(custom&&(custom.omitted||custom.truncated)?' 元教材の一部は取り込み上限・非対応文字により対象外です。':'');
 const signature=JSON.stringify([step,selected,t.words,t.em,t.rows.map(r=>r.breaks)]);
 if(signature===passageSignature)return;passageSignature=signature;reviewSignature='';
 const list=$('passageParts');list.replaceChildren();
 for(const row of t.rows){const p=document.createElement('p');p.className='reading-line';
 for(const [i,word] of row.words.entries()){const el=document.createElement('span');el.className='reading-word'+(row.em.includes(i)?' accent-word':'');el.dataset.word=String(row.start+i);el.textContent=word;p.append(el,document.createTextNode(' '));if(step===2&&row.breaks.includes(i)){const br=document.createElement('span');br.className='chunk-mark';br.setAttribute('aria-hidden','true');br.textContent='/';p.append(br,document.createTextNode(' '));}}
 if(step===3&&row.direction){const arrow=document.createElement('span');arrow.className='intonation-mark';arrow.setAttribute('aria-label','文末の下降調の例');arrow.textContent=row.direction;p.append(arrow);}list.append(p);}
 buildBeat(t);
}
function clearPassage(){stopBeat();passageNavSignature='';passageSignature='';reviewSignature='';passageResultShown=false;}
function markPassage(){
 if(!passageActive())return;
 const finished=!active&&!refining&&!['starting','listening','finishing'].includes(wordResult?.state)&&!!$('learnAudio').getAttribute('src');
 document.body.classList.toggle('passage-result',finished);
 const states=wordResult?.states||[],recognized=wordResult?.state==='finished';
 const sig=JSON.stringify([finished,recognized,states]);
 if(sig!==reviewSignature){reviewSignature=sig;
 for(const el of $('passageParts').querySelectorAll('[data-word]')){const state=states[Number(el.dataset.word)];el.classList.toggle('read-confirmed',state==='final');el.classList.toggle('read-pending',state==='interim');el.classList.toggle('read-unconfirmed',finished&&recognized&&state!=='final');}
 const list=$('passageReviewList');list.replaceChildren();$('passageReview').hidden=!finished||!recognized;
 if(finished&&recognized)for(const row of P.review(current(),states)){const li=document.createElement('li');li.textContent='区間 '+(row.index+1)+'：'+row.confirmed+' / '+row.total+' 語を確認';list.append(li);}
 }
 if(!finished)passageResultShown=false;
 else if(!passageResultShown){passageResultShown=true;$('passageResultLink').hidden=false;} $('passageResultLink').hidden=!finished;
}

let storage=null;try{storage=window.localStorage}catch{}const game=G.controller({storage,Audio:window.AudioContext||window.webkitAudioContext,getMuted:()=>!$('gameSound').checked});
const research=V.session(),journey=J.controller(storage);let customJourney=J.controller(null);
let guideRaf=0,guideFrom=null,guideTo=null,guideShown=null,guideAt=0,guideMs=130,guideCache=null,lastDemoUI=0;const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
// Independent display-only beat player; never modifies mic, recognition, or score.
const svgNS='http://www.w3.org/2000/svg';
function svgEl(name,attrs){const el=document.createElementNS(svgNS,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;}
function beatWord(el,w,index){
 el.replaceChildren();el.classList.add('beat-word');el.classList.toggle('beat-unknown-word',!w.known);const sr=document.createElement('span');sr.className='beat-sr';sr.textContent=w.text;el.append(sr);
 for(const [i,s] of w.segments.entries()){
  const seg=document.createElement('span');seg.className='beat-syllable beat-strength-'+s.level;seg.setAttribute('aria-hidden','true');seg.dataset.height=String(s.height??0);seg.dataset.estimated=String(!!s.estimated);seg.classList.toggle('beat-secondary',s.stress===2&&s.level>0);
  const svg=svgEl('svg',{viewBox:'0 0 100 32',preserveAspectRatio:'none',class:'beat-arc','aria-hidden':'true'});
  const d=B.geometry(s),fill=svgEl('path',{d:d+' L100 32 L0 32 Z',class:'beat-fill'}),path=svgEl('path',{d,class:'beat-path', 'vector-effect':'non-scaling-stroke'}),dot=document.createElement('span');dot.className='beat-dot';
  svg.append(fill,path);const txt=document.createElement('span');txt.className='beat-text';
  if(s.nucleus){const [a,b]=s.nucleus,n=document.createElement('span');n.className='beat-nucleus';n.textContent=s.text.slice(a,b);txt.append(document.createTextNode(s.text.slice(0,a)),n,document.createTextNode(s.text.slice(b)));}else txt.textContent=s.text;
  seg.append(svg,dot,txt);el.append(seg);beatNodes.set(index+':'+i,{seg,path,dot,svg});
 }
}

let beatLayoutRaf=0;
function queueBeatLayout(){if(beatLayoutRaf)cancelAnimationFrame(beatLayoutRaf);beatLayoutRaf=requestAnimationFrame(drawBeatCurves);}
function drawBeatCurves(){
 beatLayoutRaf=0;
 for(const host of [$('beatWords'),...$('passageParts').querySelectorAll('.reading-line')]){
  host.querySelectorAll(':scope > .beat-curve-layer').forEach(n=>n.remove());
  if(!document.body.classList.contains('beat-enabled')||!host.getClientRects().length)continue;
  const base=host.getBoundingClientRect();if(!base.width||!base.height)continue;
  const lines=[];
  for(const seg of host.querySelectorAll('.beat-syllable')){
   const txt=seg.querySelector('.beat-text'),r=txt.getBoundingClientRect();if(!r.width||!r.height)continue;
   const n=seg.querySelector('.beat-nucleus'),nr=n?.getBoundingClientRect()||r;
   let line=lines.find(l=>Math.abs(l.top-r.top)<5);if(!line){line={top:r.top,items:[]};lines.push(line);}
   const size=parseFloat(getComputedStyle(txt).fontSize)||20;
   line.items.push({x:(nr.left+nr.right)/2-base.left,y:r.top-base.top-4-(Number(seg.dataset.height)||0)*size*.71,left:r.left-base.left,right:r.right-base.left,baseline:r.top-base.top-4,estimated:seg.dataset.estimated==='true'});
  }
  const svg=svgEl('svg',{viewBox:'0 0 '+base.width+' '+base.height,width:base.width,height:base.height,class:'beat-curve-layer','aria-hidden':'true'});
  for(const line of lines){const a=line.items.sort((a,b)=>a.x-b.x);if(!a.length)continue;
   const points=[{x:a[0].left,y:a[0].baseline},...a,{x:a.at(-1).right,y:a.at(-1).baseline}];
   for(let i=1;i<points.length;i++){const p=points[i-1],q=points[i];if(q.x<=p.x)continue;svg.append(svgEl('path',{d:B.curve([p,q]),class:'beat-contour'+(p.estimated||q.estimated?' beat-contour-estimated':'')}));}
  }
  host.append(svg);
 }
}
const beatResize=typeof ResizeObserver==='function'?new ResizeObserver(queueBeatLayout):null;
beatResize?.observe($('beatWords'));beatResize?.observe($('passageParts'));
window.addEventListener('resize',queueBeatLayout);document.fonts?.ready.then(queueBeatLayout);

function buildBeat(t=current()){
 stopBeat();beatNodes.clear();beatRows=B.plan(t,{imported:!!custom});
 if(passageActive()){
  for(const row of beatRows)for(const [i,w] of row.items.entries()){const el=$('passageParts').querySelector('[data-word="'+(row.start+i)+'"]');if(el)beatWord(el,w,row.start+i);}
  $('beatWords').replaceChildren();
 }else{
  const box=$('beatWords');box.replaceChildren();for(const row of beatRows)for(const [i,w] of row.items.entries()){const el=document.createElement('span');el.className='beat-token';el.dataset.word=String(row.start+i);beatWord(el,w,row.start+i);box.append(el);}
 }
 $('beatUnknown').hidden=!beatRows.some(row=>row.items.some(w=>w.estimated));
 syncBeatUI();updateBeatWords();queueBeatLayout();
}
function syncBeatUI(){
 const long=passageActive(),enabled=step===4&&beatMode!=='pitch';
 document.body.classList.toggle('beat-enabled',enabled);
 $('beatPanel').hidden=long||!enabled;$('guideStage').hidden=long||!(step===3||step===4&&beatMode!=='beat');$('journeyPlain').hidden=long||step>=3;$('beatToolbar').hidden=step!==4;
 $('beatPitchOption').textContent=long?'本文のみ':'Pitch Guide';$('beatBothOption').hidden=long;
 $('beatMode').value=beatMode;
 const locked=$('sentenceSelect').disabled;
 $('beatPlay').disabled=locked||!enabled||!beatNodes.size||!beatRows.some(row=>row.items.some(w=>w.segments.some(s=>s.level>0)));$('beatSpeed').disabled=locked||!!beatTimeline;
 $('beatMode').disabled=locked;$('beatTools').hidden=!enabled;
 $('beatHint').textContent='高い山：第一強勢／中くらい：第二強勢／低い線：軽く読む。自然な強弱の一例（音高・採点とは別）。';queueBeatLayout();
 if(locked&&beatTimeline)stopBeat();syncJourney();
}
function updateBeatWords(){if(passageActive())return;for(const el of $('beatWords').querySelectorAll('[data-word]')){const state=wordResult?.states?.[Number(el.dataset.word)];el.classList.toggle('read-confirmed',!demoActive&&state==='final');el.classList.toggle('read-pending',!demoActive&&state==='interim');}}
function setBeatMode(mode){stopBeat();beatMode=['beat','pitch','both'].includes(mode)?mode:'beat';if(passageActive()&&beatMode==='both')beatMode='beat';resetGuide();syncBeatUI();schedule();}
function stopBeat(done=false){
 if(beatRaf)cancelAnimationFrame(beatRaf);beatRaf=0;beatTimeline=null;
 if(beatCurrent){beatCurrent.seg.classList.remove('beat-active');beatCurrent=null;}
 $('beatPlay').textContent='▶ リズムを見る';$('beatPlay').setAttribute('aria-pressed','false');$('beatProgress').value=done?100:0;$('beatSpeed').disabled=$('sentenceSelect').disabled;
 $('beatStatus').textContent=done?'次は自分の声で読んでみましょう。':'無音のお手本 · 採点とは別';
}
function beatTick(now){
 beatRaf=0;if(!beatTimeline||document.hidden){stopBeat();return;}
 const elapsed=(now-beatStarted)/1000;
 if(elapsed>=beatTimeline.duration){stopBeat(true);return;}
 const p=B.position(beatTimeline,elapsed),next=p?beatNodes.get(p.word+':'+p.segment):null;
 if(next!==beatCurrent){beatCurrent?.seg.classList.remove('beat-active');beatCurrent=next||null;beatCurrent?.seg.classList.add('beat-active');}
 if(next&&p&&!reduced()){try{const v=next.path.getPointAtLength(next.path.getTotalLength()*p.progress);next.dot.style.left=v.x+'%';next.dot.style.top=(v.y/32*.74)+'em';}catch{}}
 $('beatProgress').value=100*elapsed/beatTimeline.duration;beatRaf=requestAnimationFrame(beatTick);
}
function playBeat(){
 if($('beatPlay').disabled)return;if(beatTimeline){stopBeat();return;}
 stopDemo();$('learnAudio').pause();$('refAudio').pause();game.mute();
 beatTimeline=B.timeline(beatRows,Number($('beatSpeed').value));if(!beatTimeline.events.length){stopBeat();return;}
 beatStarted=performance.now();$('beatPlay').textContent='■ 停止';$('beatPlay').setAttribute('aria-pressed','true');$('beatSpeed').disabled=true;$('beatStatus').textContent='リズムの例を表示中 · 音声との同期なし';beatRaf=requestAnimationFrame(beatTick);
}
$('beatMode').onchange=()=>setBeatMode($('beatMode').value);$('beatPlay').onclick=playBeat;

function journeyKey(n=step){return (passageActive()?'p'+selected:'s'+selected+':'+(selected===0&&n>=3?$('focusMode').value:'neutral'))+':'+n;}
function journeyStore(){return custom?customJourney:journey;}
function releaseJourneySound(){const a=journeySound;journeySound=null;if(a)try{Promise.resolve(a.close()).catch(()=>{});}catch{}}
function resetJourney(){clearForced();releaseJourneySound();journeyFinished=journeyRecorded=journeySelf=journeyPlayed=false;$('journeyOutcome').hidden=true;$('journeyOutcome').classList.remove('journey-celebrate');document.body.classList.remove('journey-result');}
function armJourney(){resetJourney();if(!$('journeySound').checked)return;const Audio=window.AudioContext||window.webkitAudioContext;if(Audio)try{journeySound=new Audio();Promise.resolve(journeySound.resume()).catch(()=>{});}catch{releaseJourneySound();}}
function chime(){const a=journeySound;if(!a||a.state!=='running'||!$('journeySound').checked){releaseJourneySound();return;}try{[523.25,659.25,783.99,1046.50].forEach((hz,i)=>{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+.04+i*.14;o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.026,t+.045);g.gain.exponentialRampToValueAtTime(.0001,t+.40);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.41);});setTimeout(()=>{if(journeySound===a)releaseJourneySound();},1050);}catch{releaseJourneySound();}}
function syncJourney(){
 const locked=$('sentenceSelect').disabled,s=J.stages[step-1];document.body.dataset.journeyStage=String(step);
 $('journeyTitle').textContent=(en()?('Stage '+step+': '+s[0]):s[1]);$('scoreLabel').textContent='Intonation';$('intonationCaption').textContent=en()?'Pitch variation goal':'高低変化の練習目標';$('accuracyCaption').textContent=en()?'Word match':'単語一致率';$('expressionCaption').textContent=en()?'Voice contrast (dB)':'声の強弱差 (dB)';$('journeyGoal').textContent=en()?['Read every word accurately.','Read smoothly. / marks a meaning boundary, not a required pause.','Practice the rise and fall of your voice.','Make important words clear and convey meaning.'][step-1]:s[2];$('journeyStageNumber').textContent='STAGE 0'+step;
 for(const b of $('journeyStages').querySelectorAll('button')){const n=Number(b.dataset.stage),rec=journeyStore().get(journeyKey(n));b.disabled=locked;b.setAttribute('aria-current',String(n===step));b.classList.toggle('journey-cleared',!!rec?.cleared);b.querySelector('.stage-mark').textContent=rec?.cleared?'✓':String(n).padStart(2,'0');}
 $('journeyNext').disabled=locked;$('journeyNext').textContent=en()?(step===4?(passageActive()&&selected<total()-1?'Next Section →':'Stage 1 →'):'Stage '+(step+1)+' →'):(step===4?(passageActive()&&selected<total()-1?'次の区間 →':'Stage 1 に戻る ↗'):'Stage '+(step+1)+' へ →');$('journeyRetry').disabled=locked;
 $('journeySelf').disabled=locked||!journeyPlayed||!journeyFinished||journeySelf;$('journeySelf').hidden=step!==4||!journeyFinished||journeySelf;$('journeyReplayHint').hidden=step!==4||!journeyFinished||journeyPlayed||journeySelf;
 $('journeySettings').disabled=locked;$('journeySave').disabled=locked||!!custom;$('journeyClear').disabled=locked;
}
function buildPlain(t){const box=$('journeyPlain');box.replaceChildren();if(passageActive())return;for(const [i,w] of J.chunks(selected,t.words,t.breaks).entries()){const el=document.createElement('span');el.dataset.word=String(i);el.className='plain-word';el.textContent=w.text;box.append(el,document.createTextNode(' '));if(step===2&&w.breakAfter){const slash=document.createElement('span');slash.className='journey-chunk';slash.textContent='/';slash.setAttribute('aria-hidden','true');slash.title=en()?'Meaning boundary, not a required pause':'意味のまとまり。必ず止まる必要はありません';box.append(slash,document.createTextNode(' '));}}}
function selectStage(n){if(active||$('sentenceSelect').disabled)return;n=J.stage(n);if(n===step)return;window.CopeakLabReset?.();step=n;beatMode=n===4?'beat':'pitch';passageSignature='';setSentence(selected);}
// Word-level acoustic review. A forced path is an estimate, not ASR confirmation.
let forcedResult=null,forcedSignature='',forcedClip=null,forcedRaf=0;
function forcedVerified(){return wordResult?.state==='finished'&&wordResult.complete===true&&wordResult.confirmed===current().words.length&&wordResult.extras===0;}
function forcedMismatch(){return wordResult?.state==='finished'&&!forcedVerified();}
function forcedUsable(){return !!forcedResult?.ok&&!forcedMismatch()&&(!forcedResult.requiresTranscript||forcedVerified());}
function stopForcedClip(){forcedClip=null;}
function clearForced(){
 forcedResult=null;forcedSignature='';stopForcedClip();cancelAnimationFrame(forcedRaf);forcedRaf=0;
 $('forcedOpen').hidden=true;if($('forcedDialog').open)$('forcedDialog').close();
 clearForcedHighlight();
}
function clearForcedHighlight(){for(const el of document.querySelectorAll('.forced-speaking'))el.classList.remove('forced-speaking');}
const signed=(v,unit)=>Number.isFinite(v)?(v>0?'+':'')+v.toFixed(1)+' '+unit:'—';
function renderForced(finished,t){
 const b=$('forcedOpen');b.hidden=!finished;b.textContent=en()?'Words ↗':'単語分析 ↗';
 if(!finished)return;
 const ready=forcedUsable(),verified=forcedVerified(),a=forcedResult;
 const reason=forcedMismatch()?'transcript':a?.requiresTranscript&&!verified?'needsTranscript':a?.reason||'engine';
 const messages={needsTranscript:en()?'Word timing requires a complete transcript for this recording.':'今回の音声は境界推定のため全文認識の確認が必要です。',unsupported:en()?'Word alignment is available for the 20 standard sentences only.':'単語アライメントは標準20英文のみ対応しています。',audio:en()?'Not enough usable speech.':'照合に必要な音声が不足しています。',timing:en()?'Reading duration is outside the matching range.':'発話時間が照合範囲外です。',uncertain:en()?'Word boundaries were too uncertain to display.':'単語の境界が不確かだったため表示を保留しました。',mismatch:en()?'The audio may not match this sentence.':'音声がこの英文と一致しない可能性があります。',transcript:en()?'Transcript does not match the full sentence. Word timing is withheld.':'認識結果が全文と一致しないため、単語時刻の表示を保留しました。',engine:en()?'Word alignment was unavailable for this recording.':'今回の録音は単語照合を利用できませんでした。'};
 $('forcedTitle').textContent=en()?'Word analysis':'単語ごとの音声分析';$('forcedClose').textContent=en()?'Close ×':'閉じる ×';
 $('forcedStatus').textContent=ready?(verified?(en()?'Transcript matched · Estimated word boundaries':'全文認識一致 · 単語境界は推定'):(en()?'Acoustic estimate only · Transcript unverified':'音響照合による推定 · 文字起こし未確認')):messages[reason]||messages.engine;
 $('forcedDialog').dataset.state=ready?(verified?'verified':'estimate'):'hold';
 $('forcedLegend').textContent=ready?(en()?'Blue line = relative pitch · Orange = suggested focus · Tap a word to listen':'青線＝相対ピッチ · オレンジ＝文脈上の強調例 · 単語をタップして聞く'):'';
 $('forcedHint').textContent=ready?(en()?'Pitch and loudness are relative to your own recording. Missing voiced data is shown as —. Estimated timing is not proof of correct pronunciation or lexical stress.':'声の高さ・強弱は自分の録音内の相対値です。有声音不足は「—」。推定時刻は発音・語強勢の正しさを保証するものではありません。'):(en()?'Whole-sentence acoustic measurements remain available.':'文全体の音響測定は引き続き利用できます。');
 const signature=JSON.stringify([ready,verified,uiLang,a?.words,t.em,reason]);if(signature===forcedSignature)return;forcedSignature=signature;
 const list=$('forcedWords'),timeline=$('forcedTimeline'),chart=$('forcedPitch');list.replaceChildren();timeline.replaceChildren();chart.replaceChildren();timeline.hidden=!ready;chart.toggleAttribute('hidden',!ready||!a?.contour?.length);
 if(!ready)return;
 const end=a.words.at(-1).end;
 if(!chart.hasAttribute('hidden')){
  const W=600,H=110,pad=0,scale=Math.max(5,...a.contour.filter(p=>p.t<=end).map(p=>Math.abs(p.st))),x=v=>pad+v/end*(W-2*pad),y=v=>H/2-v/scale*(H/2-12);
  for(const [i,w] of a.words.entries()){const rect=svgEl('rect',{x:x(w.start),y:3,width:Math.max(1,x(w.end)-x(w.start)),height:H-6,rx:3,fill:t.em.includes(i)?'#fff0d7':'#e6f0fc'});chart.append(rect);}
  chart.append(svgEl('line',{x1:pad,y1:H/2,x2:W-pad,y2:H/2,stroke:'#86a4c1','stroke-dasharray':'4 4'}));
  let path='',last=null;for(const p of a.contour){if(p.t<0||p.t>end)continue;path+=(last!==null&&p.t-last<=.075?' L':' M')+x(p.t).toFixed(1)+' '+y(p.st).toFixed(1);last=p.t;}
  chart.append(svgEl('path',{d:path,fill:'none',stroke:'#2367b0','stroke-width':2.5,'stroke-linecap':'round','stroke-linejoin':'round'}));
 }

 for(const [i,w] of a.words.entries()){
  const focus=t.em.includes(i),block=document.createElement('span');block.className='forced-block'+(focus?' focus':'');block.style.left=(w.start/end*100)+'%';block.style.width=((w.end-w.start)/end*100)+'%';block.title=w.word;block.dataset.forcedWord=String(i);timeline.append(block);
  const card=document.createElement('button');card.type='button';card.className='forced-word'+(focus?' focus':'');card.dataset.forcedWord=String(i);
  const label=document.createElement('strong');label.textContent=w.word;const time=document.createElement('small');time.textContent=w.start.toFixed(2)+'–'+w.end.toFixed(2)+' s · '+Math.round(w.duration*1000)+' ms';
  const data=document.createElement('span');data.className='forced-observations';
  for(const [key,value] of [[en()?'Pitch':'高さ',signed(w.pitch,'st')],[en()?'Movement':'高低変化',signed(w.delta,'st')],[en()?'Strength':'強弱',signed(w.db,'dB')]]){
   const item=document.createElement('span'),name=document.createElement('small'),num=document.createElement('b');name.textContent=key;num.textContent=value;item.append(name,num);data.append(item);
  }
  card.append(label,time,data);card.onclick=()=>playForcedWord(i);list.append(card);
 }
}
function playForcedWord(i){
 const w=forcedUsable()?forcedResult.words[i]:null,a=$('learnAudio');if(!w||!a.getAttribute('src'))return;
 stopDemo();game.mute();a.pause();forcedClip={end:w.end};try{a.currentTime=w.start;Promise.resolve(a.play()).catch(()=>{stopForcedClip();});}catch{stopForcedClip();}
}
function syncForcedPlay(){
 const a=$('learnAudio');if(a.paused||a.ended){forcedRaf=0;clearForcedHighlight();return;}
 const t=a.currentTime;if(forcedClip&&t>=forcedClip.end){a.pause();stopForcedClip();forcedRaf=0;clearForcedHighlight();return;}
 const idx=forcedUsable()?forcedResult.words.findIndex(w=>t>=w.start&&t<w.end):-1;
 const nodes=[...document.querySelectorAll('#journeyPlain [data-word],#beatWords [data-word],#forcedDialog [data-forced-word]'),...$('guideWords').children];
 for(const el of nodes){const i=el.dataset.forcedWord??el.dataset.word??Array.prototype.indexOf.call($('guideWords').children,el);el.classList.toggle('forced-speaking',idx>=0&&Number(i)===idx);}
 forcedRaf=requestAnimationFrame(syncForcedPlay);
}
$('forcedOpen').onclick=()=>{stopDemo();renderForced(true,current());$('forcedDialog').showModal();};
$('forcedClose').onclick=()=>$('forcedDialog').close();
$('forcedDialog').addEventListener('close',()=>{if(forcedClip){$('learnAudio').pause();stopForcedClip();}});
$('learnAudio').addEventListener('play',()=>{if(!forcedRaf)forcedRaf=requestAnimationFrame(syncForcedPlay);});
$('learnAudio').addEventListener('pause',()=>{cancelAnimationFrame(forcedRaf);forcedRaf=0;clearForcedHighlight();});
$('learnAudio').addEventListener('ended',()=>{stopForcedClip();clearForcedHighlight();});
$('replay').addEventListener('click',stopForcedClip,true);

function renderJourney(t,m,assessment,rhythm,signal,stress,rawAssessment,pitchFrames){
 syncJourney();for(const el of $('journeyPlain').querySelectorAll('[data-word]'))el.classList.toggle('read-confirmed',!demoActive&&wordResult?.states?.[Number(el.dataset.word)]==='final');
 const finished=journeyFinished&&!active&&!refining&&!demoActive&&!['starting','listening','finishing'].includes(wordResult?.state)&&!!$('learnAudio').getAttribute('src');
 renderForced(finished,t);
 $('journeyOutcome').hidden=!finished;document.body.classList.toggle('journey-result',finished);
 const obs=J.acoustic({signal,stress,rhythm,background:background||onset.background(),frames:pitchFrames,offline,finished});
 const messages={pending:en()?'Read to measure':'音読すると測定',reanalysis:en()?'Reanalysis unavailable':'録音再解析不可',insufficient:en()?'Not enough voiced audio':'有声音不足',quiet:en()?'Move closer to mic':'マイクに近づいて',noise:en()?'Background too close':'背景音との差が不足',gaps:en()?'Audio data missing':'音響データ不足',unstable:en()?'Unstable pitch':'ピッチ不安定'};
 const p=obs.pitch,x=obs.expression;
 metric('matchValue',p.ok?p.goal+'%':'—');$('matchState').textContent=p.ok?(en()?'Range '+p.range.toFixed(1)+' st':'高低幅 '+p.range.toFixed(1)+' 半音'):messages[p.reason];$('prosodyArc').style.visibility=p.ok?'visible':'hidden';$('prosodyArc').setAttribute('stroke-dasharray',(p.ok?p.goal:0)+' 100');
 $('expressionValue').textContent=x.ok?x.contrast.toFixed(1):'—';$('expressionArc').style.visibility=x.ok?'visible':'hidden';$('expressionArc').setAttribute('stroke-dasharray',(x.ok?Math.min(100,x.contrast/20*100):0)+' 100');$('expressionNote').textContent=x.ok?(en()?x.regions+' prominence candidates':x.regions+' 強調候補')+(journeySelf?' ✓':''):messages[x.reason];
 if(finished&&forcedUsable()&&forcedVerified()){
  const ws=forcedResult.words,focus=ws.filter((w,i)=>t.em.includes(i)&&Number.isFinite(w.db)),other=ws.filter((w,i)=>!t.em.includes(i)&&Number.isFinite(w.db));
  if(focus.length&&other.length){const mean=a=>a.reduce((v,w)=>v+w.db,0)/a.length,diff=mean(focus)-mean(other);$('expressionNote').textContent=(en()?'Focus vs rest: ':'強調例と他の語：')+signed(diff,'dB');}
  const last=ws.at(-1);if(p.ok&&Number.isFinite(last?.delta))$('matchState').textContent=(en()?'Range '+p.range.toFixed(1)+' st · End ':'高低幅 '+p.range.toFixed(1)+' st · 文末 ')+signed(last.delta,'st');
 }
 if(!finished)return;
 const result=J.evaluate({step,metrics:m,words:wordResult,rhythm,assessment,signal,template:t,finished,offline,hasAudio:true,self:journeySelf,observations:obs});
 $('journeyOutcome').dataset.state=result.state;$('journeyResultTitle').textContent=result.state==='clear'?'STAGE CLEAR!':result.state==='hold'?(en()?'CHECK RECORDING':'測定保留'):result.state==='review'?'SELF REVIEW':'TRY AGAIN';$('journeyHeadline').textContent=en()&&step===4&&obs.expression.ok&&!journeySelf?'Voice contrast measured':en()?({clear:'Great job!',hold:'Check your recording',review:'Listen and reflect',practice:'Keep practicing'}[result.state]||result.title):result.title;$('journeyTip').textContent=en()&&step===4&&obs.expression.ok&&!journeySelf?('Voice contrast '+obs.expression.contrast.toFixed(1)+' dB · Listen and check your intended emphasis.'):en()?({clear:'Your practice goal is complete.',hold:'Check your microphone and try again.',review:'Replay your reading, then reflect on your expression.',practice:'Try again with the current stage goal in mind.'}[result.state]||result.tip):result.tip;
 $('journeyMeasure').textContent=result.value===null?'':en()?(step===2?'Long pauses: '+result.value:step===3?'Pitch variation goal: '+result.value+'%':'Word match: '+result.value+'%'):(step===2?'長い休止候補 '+result.value+' 回':step===3?'高低の練習目標 '+result.value+'%':'単語一致率 '+result.value+'%');
 
 if(!journeyRecorded&&result.state!=='review'){journeyRecorded=true;if(!journeyStore().record(journeyKey(),result)){$('journeySave').checked=false;$('journeyStorageNote').textContent='端末保存できませんでした。ページ内の記録のみ。';}
 if(step===3&&!custom&&!passage&&selected<8&&offline){research.setLatest(V.snapshot({index:selected,mode:$('focusMode').value,assessment:assessment.quality?.ok?rawAssessment:{state:'hold',showScore:false},signal,stress,rhythm,offline,words:wordResult,recorded:true}));resetReview();renderResearch();}
 if(result.state==='clear'){$('journeyOutcome').classList.add('journey-celebrate');chime();}else releaseJourneySound();}
 if(result.state==='review')releaseJourneySound();
 const rec=journeyStore().get(journeyKey());$('journeyBest').textContent=rec?.best==null?(rec?.cleared?'自己確認済み':''):(step===2?'最少休止候補 ':'BEST ')+rec.best+(step===2?' 回':'%');syncJourney();
}
$('journeyStages').addEventListener('click',e=>{const b=e.target.closest('button[data-stage]');if(b&&!b.disabled)selectStage(Number(b.dataset.stage));});
$('journeyNext').onclick=()=>{if(step===4&&passageActive()&&selected<total()-1)change(selected+1);else selectStage(step===4?1:step+1);};
$('journeyRetry').onclick=()=>{$('clear').click();$('record').focus();};
$('journeySelf').onclick=()=>{if(step===4&&journeyFinished&&journeyPlayed&&!$('sentenceSelect').disabled&&!journeySelf){if($('journeySound').checked){const Audio=window.AudioContext||window.webkitAudioContext;if(Audio)try{journeySound=new Audio();Promise.resolve(journeySound.resume()).catch(()=>{});}catch{releaseJourneySound();}}journeySelf=true;schedule();}};
$('learnAudio').addEventListener('ended',()=>{if(step===4&&journeyFinished){journeyPlayed=true;syncJourney();}});
$('journeySettings').onclick=()=>{if(!$('journeySettings').disabled)$('detailsOpen').click();};$('journeySound').onchange=()=>{if(!$('journeySound').checked)releaseJourneySound();};
$('journeySave').onchange=()=>{const on=$('journeySave').checked,ok=on?journey.enable():journey.disable();$('journeySave').checked=on&&ok;$('journeyStorageNote').textContent=ok?(on?'標準教材の点数・クリア状況のみ端末保存中。':'端末保存を削除しました。'):'端末保存を操作できません。サイトデータを確認してください。';syncJourney();};
$('journeyClear').onclick=()=>{const ok=journey.clear();customJourney.clear();syncJourney();$('journeyBest').textContent='';$('journeyStorageNote').textContent=ok?'練習履歴を消去しました。':'端末保存を削除できませんでした。';};

function resetGuide(){if(guideRaf)cancelAnimationFrame(guideRaf);guideRaf=0;guideFrom=guideTo=guideShown=null;guideCache=null;lastDemoUI=0;}
function animateGuide(now){guideRaf=0;if(!guideTo||document.hidden)return;const a=$('modelDemoAudio'),playing=demoActive&&!a.paused&&!a.ended&&Number.isFinite(a.duration)&&a.duration>0;if(playing){demoProgress=Math.max(0,Math.min(1,a.currentTime/a.duration));guideShown={...guideTo,points:F.demoPoints(guideTo.t,demoProgress)};if(now-lastDemoUI>100){lastDemoUI=now;updateWords();}}else guideShown=M.frame(guideFrom,guideTo,reduced()?1:(now-guideAt)/guideMs);drawGuide(guideShown);if(playing||(!reduced()&&now-guideAt<guideMs))guideRaf=requestAnimationFrame(animateGuide);}
function pushGuide(next){const same=guideTo&&guideTo.key===next.key;guideFrom=same?guideShown:null;guideTo=next;guideAt=performance.now();guideMs=active?125:420;if(!guideRaf)guideRaf=requestAnimationFrame(animateGuide);}
function canvas(id){const el=$(id),w=el.clientWidth,h=el.clientHeight;if(!w||!h)return null;const d=Math.min(devicePixelRatio||1,2);if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=Math.round(w*d);el.height=Math.round(h*d);}const c=el.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);return {c,w,h};}
function line(c,pts,color,glow=0,dash=[],width=2.8){if(!pts.length)return;c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],p=pts[Math.max(0,i-2)],q=pts[Math.min(pts.length-1,i+1)],dx=(b.x-a.x)/3,lo=Math.min(a.y,b.y),hi=Math.max(a.y,b.y);const clamp=v=>Math.max(lo,Math.min(hi,v));const s1=(b.y-p.y)/Math.max(.001,b.x-p.x),s2=(q.y-a.y)/Math.max(.001,q.x-a.x);c.bezierCurveTo(a.x+dx,clamp(a.y+s1*dx),b.x-dx,clamp(b.y-s2*dx),b.x,b.y);}if(pts.length===1)c.lineTo(pts[0].x+.5,pts[0].y);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.shadowColor=typeof color==='string'?color:'#189dd0';c.shadowBlur=glow;c.setLineDash(dash);c.stroke();c.setLineDash([]);c.shadowBlur=0;}
function learnerLine(c,points,map){let seg=[];function flush(){if(seg.length>1){const gold=c.createLinearGradient(0,0,0,Math.max(1,c.canvas.height/Math.min(devicePixelRatio||1,2)*.70));gold.addColorStop(0,'#efae16');gold.addColorStop(1,'#bf7208');line(c,seg,'rgba(255,255,255,.90)',0,[],6.2);line(c,seg,gold,0,[],3.8);}else if(seg.length){c.fillStyle='#d68b19';c.beginPath();c.arc(seg[0].x,seg[0].y,2.1,0,Math.PI*2);c.fill();}seg=[];}for(let i=0;i<points.length;i++){const p=points[i],z=map(p);if(!z){flush();continue;}if((p.breakBefore||p.interpolated)&&seg.length){const a=seg.at(-1),prev=points[i-1];flush();if(prev&&p.t-prev.t<=.30){c.save();c.globalAlpha=.48;c.strokeStyle='#d68b19';c.lineWidth=2.5;c.lineCap='round';c.setLineDash([3,5]);c.beginPath();c.moveTo(a.x,a.y);const dx=(z.x-a.x)/3;c.bezierCurveTo(a.x+dx,a.y,z.x-dx,z.y,z.x,z.y);c.stroke();c.restore();}}seg.push(z);}flush();}
// Main learner view: continuous short bridges in pale gold, detailed chart retains dashes.
function polishedLine(c,points,map,options){
 const runs=M.trace(points,map,options);
 const gold=c.createLinearGradient(0,0,0,Math.max(1,c.canvas.height/Math.min(devicePixelRatio||1,2)*.7));
 gold.addColorStop(0,'#f1b72c');gold.addColorStop(1,'#c17a0c');
 c.save();c.lineCap='round';c.lineJoin='round';c.setLineDash([]);
 function path(edges,style,width,accept,glow=0){
  let last=null,has=false;c.beginPath();
  for(const e of edges){if(!accept(e)){last=null;continue;}if(last!==e.a)c.moveTo(e.a.x,e.a.y);c.bezierCurveTo(e.c1.x,e.c1.y,e.c2.x,e.c2.y,e.b.x,e.b.y);last=e.b;has=true;}
  if(has){c.strokeStyle=style;c.lineWidth=width;c.shadowColor='#eeb733';c.shadowBlur=glow;c.stroke();c.shadowBlur=0;}
 }
 for(const run of runs){
  if(!run.edges.length){const p=run.nodes[0];c.fillStyle='#d68b19';c.beginPath();c.arc(p.x,p.y,2,0,Math.PI*2);c.fill();continue;}
  // All edges use the same curve geometry, so the color transition is seamless.
  path(run.edges,'rgba(255,255,255,.90)',6.5,e=>!e.bridge);
  // No solid connection through an unmeasured F0 interval.
  if(options.final)path(run.edges,'rgba(251,196,65,.34)',7,e=>e.hit,2);
  path(run.edges,gold,3.9,e=>!e.bridge);
 }
 c.restore();
}
function lane(c,pts,half){if(pts.length<2)return;c.beginPath();c.moveTo(pts[0].x,pts[0].y-half);for(const p of pts)c.lineTo(p.x,p.y-half);for(let i=pts.length-1;i>=0;i--)c.lineTo(pts[i].x,pts[i].y+half);c.closePath();const fill=c.createLinearGradient(0,0,0,c.canvas.clientHeight||150);fill.addColorStop(0,'rgba(28,155,222,.23)');fill.addColorStop(1,'rgba(28,155,222,.055)');c.fillStyle=fill;c.fill();for(const dir of [-1,1]){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y+dir*half):c.moveTo(p.x,p.y+dir*half));c.strokeStyle='rgba(22,141,184,.28)';c.lineWidth=1;c.stroke();}}
function ribbon(c,upper,lower,h){if(upper.length<2)return;c.beginPath();upper.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));for(let i=lower.length-1;i>=0;i--)c.lineTo(lower[i].x,lower[i].y);c.closePath();const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(57,175,235,.34)');g.addColorStop(.7,'rgba(96,194,238,.13)');g.addColorStop(1,'rgba(96,194,238,.04)');c.fillStyle=g;c.fill();line(c,upper,'rgba(255,255,255,.92)',0,[],1.3);line(c,lower,'rgba(65,166,217,.25)',0,[],1);}
function hitDots(c,r,map){if(!r.ok)return;for(const p of r.checks){const z=map(p);if(!z)continue;c.beginPath();c.arc(z.x,z.y,p.error<=r.tolerance?3.4:2.5,0,Math.PI*2);c.fillStyle=p.error<=r.tolerance?'#67efaa':'#ffcf78';c.fill();c.strokeStyle='#ffffff';c.lineWidth=1;c.stroke();}}
function drawGuide(snapshot){
 if(!snapshot)return;const {t,points:displayPoints,duration:guideDuration,shift,show,final,pauses}=snapshot,g=canvas('guideCanvas');if(!g)return;
 const {c,w,h}=g,d=Math.min(devicePixelRatio||1,2),key=snapshot.key+'|'+w+'|'+h+'|'+d+'|'+show,tol=N.levels[practiceLevel()].tolerance;
 if(!guideCache||guideCache.key!==key){
  const rect=$('guideStage').getBoundingClientRect(),words=Array.from($('guideWords').children).map(el=>{const b=el.getBoundingClientRect();return b.left+b.width/2-rect.left});
  const top=h*.045,bottom=h*.69,core=Math.max(6,Math.abs(t.end),...t.peaks.map(Math.abs)),half=(bottom-top)/2,amp=half*.74/core,center=(top+bottom)/2,y=v=>center-Math.sign(v)*half*(Math.abs(v)<=core?.74*Math.abs(v)/core:.74+.26*(1-Math.exp(-(Math.abs(v)-core)/4)));
  const anchors=[{x:6},...words.map(x=>({x})),{x:w-6}],a=F.anchors(t);
  const x=u=>{u=Math.max(0,Math.min(1,u));let i=1;while(i<a.length-1&&u>a[i].u)i++;return anchors[i-1].x+(anchors[i].x-anchors[i-1].x)*(u-a[i-1].u)/(a[i].u-a[i-1].u)};
  const layer=document.createElement('canvas');layer.width=Math.round(w*d);layer.height=Math.round(h*d);const c=layer.getContext('2d');c.setTransform(d,0,0,d,0,0);
  if(show){for(const i of t.em){const cx=words[i];if(!Number.isFinite(cx))continue;const width=Math.max(18,Math.min(65,w/(t.words.length*2.8)));const shade=c.createLinearGradient(0,top,0,bottom);shade.addColorStop(0,'rgba(235,166,53,.14)');shade.addColorStop(1,'rgba(235,166,53,0)');c.fillStyle=shade;c.fillRect(cx-width/2,top,width,bottom-top);c.strokeStyle='rgba(185,120,21,.25)';c.setLineDash([3,5]);c.beginPath();c.moveTo(cx,y(t.peaks[i]));c.lineTo(cx,bottom);c.stroke();c.setLineDash([]);}const samples=Array.from({length:193},(_,i)=>({x:x(i/192),v:F.target(t,i/192)})),guide=samples.map(p=>({x:p.x,y:y(p.v)}));ribbon(c,samples.map(p=>({x:p.x,y:y(p.v+tol)})),samples.map(p=>({x:p.x,y:y(p.v-tol)})),h);const blue=c.createLinearGradient(0,top,0,bottom);blue.addColorStop(0,'#119af0');blue.addColorStop(1,'#0965b6');line(c,guide,'rgba(14,136,214,.14)',0,[],11);line(c,guide,'rgba(255,255,255,.92)',0,[],7.5);line(c,guide,blue,0,[],4.4);for(const i of t.em){if(!Number.isFinite(words[i]))continue;c.beginPath();c.arc(words[i],y(t.peaks[i]),4.2,0,Math.PI*2);c.fillStyle='#fff';c.fill();c.strokeStyle='#137faf';c.lineWidth=2;c.stroke();}}
  guideCache={key,layer,x,y};
 }
 const {layer,x,y}=guideCache;c.drawImage(layer,0,0,w,h);
 polishedLine(c,displayPoints,p=>p.t<=guideDuration?{x:x(p.t/guideDuration),y:y(p.st+shift)}:null,{final:!demoActive&&final,pauses:pauses||[],inBand:p=>!demoActive&&show&&guideDuration>0&&Math.abs(p.st+shift-F.target(t,p.t/guideDuration))<=tol});
 if(demoActive&&displayPoints.length){const u=demoProgress;playhead(c,x(u),y(F.modelTarget(t,u)),h);}
}

function renderIntonationEvidence(d,assessment){const panel=$('intonationEvidence');panel.hidden=step!==3;if(step!==3)return;const q=assessment?.quality,base=background||onset.background();const pct=Math.round((d.coverage||0)*100);const parts=[];if(d.points.length){parts.push((en()?'Pitch coverage: ':'F0取得割合：')+pct+'%');if(Number.isFinite(d.range))parts.push((en()?'Range: ':'高低幅：')+d.range.toFixed(1)+' st');}if(q&&Number.isFinite(q.separation))parts.push((en()?'Input contrast: ':'入力レベル差：')+Math.round(q.separation)+' dB');else if(d.points.length)parts.push(en()?'Background not verified':'背景音未確認');$('intonationStatus').textContent=demoActive?(en()?'Model preview':'モデル音声の参考表示'):active?(en()?'Listening · '+(parts.join(' · ')||'waiting for voice'):'測定中 · '+(parts.join(' · ')||'発声待ち')):refining?(en()?'Analyzing…':'解析中…'):journeyFinished&&q&&!q.ok?(en()?'Measurement held · '+q.reason:'測定保留 · '+q.reason):parts.join(' · ')||(en()?'Listen, then read close to the microphone.':'お手本を聞き、マイクに近づいて音読しましょう。');$('intonationEvidence').dataset.quality=q?(q.ok?'ok':'hold'):'idle';const chart=$('passagePitch');chart.hidden=!passageActive();if(!passageActive())return;const g=canvas('passagePitch');if(!g)return;const {c,w,h}=g;const duration=Math.max(.5,d.span||current().duration),pad=9,mid=h/2,range=Math.max(6,...d.points.map(p=>Math.abs(p.st)));c.strokeStyle='#dbe5f4';c.lineWidth=1;c.beginPath();c.moveTo(pad,mid);c.lineTo(w-pad,mid);c.stroke();if(!d.points.length)return;const map=p=>({x:pad+p.t/duration*(w-2*pad),y:mid-p.st/range*(mid-7)});polishedLine(c,d.points,map,{final:false,pauses:[]});}
function metric(id,value){const el=$(id),s=String(value);if(el.textContent===s)return;if(s.endsWith('%')){const unit=document.createElement('span');unit.className='metric-unit';unit.textContent='%';el.replaceChildren(document.createTextNode(s.slice(0,-1)),unit);}else el.textContent=s;}
function render(){const pitchFrames=O.pitchEvidence(frames,background||onset.background()),d=F.smooth(pitchFrames),t=current(),rating=passageActive()||active||refining?{ok:false,reason:passageActive()?'長文は曲線一致による採点なし':'測定中',duration:Math.max(t.duration,d.span||0)}:F.evaluate(t,d,true),stress=demoActive||active||refining?null:S.analyze(pitchFrames),rhythm=demoActive||active||refining?null:R.analyze(frames,stress),rawAssessment=A.assess({template:t,pitch:rating,signal:d,stress,rhythm,words:wordResult,active,refining,demo:demoActive,hasAudio:frames.length>0,offline}),assessment=N.assess({template:t,pitch:rating,signal:d,frames:pitchFrames,rhythm,background:background||onset.background(),words:wordResult,active,refining,demo:demoActive,hasAudio:frames.length>0||!!$('learnAudio').getAttribute('src'),offline,custom:false,level:practiceLevel()}),guideDuration=demoActive?t.modelDuration:active||refining?Math.max(t.duration,d.span||0):rating.ok?rating.duration:Math.max(t.duration,d.span||0),shift=demoActive?0:rating.ok?rating.offset:0,displayPoints=demoActive?F.demoPoints(t,demoProgress):!active&&!refining?M.polish(F.displayContour(d.points)):F.displayContour(d.points),show=!passageActive()&&(demoActive||$('showGuide').checked),final=!active&&!refining&&offline,pauses=rhythm?.ok&&Number.isFinite(rhythm.origin)&&Number.isFinite(d.origin)?rhythm.pauses.map(p=>({start:p.start+rhythm.origin-d.origin,end:p.end+rhythm.origin-d.origin})):[];if(!passageActive()&&!$('guideStage').hidden)pushGuide({key:(passage?'passage:':'single:')+selected+':'+$('focusMode').value+':'+practiceLevel()+':'+String(demoActive)+':'+(custom?.items[selected]||''),t,points:displayPoints,duration:guideDuration,shift,show,final,pauses});
const a=canvas('liveCanvas');if(a){const {c,w,h}=a,pad=31,top=13,bottom=h-27,end=Math.max(2,guideDuration,demoActive?0:reference?.duration||0,demoActive?0:Math.ceil((d.span||0)*2)/2);const x=v=>pad+v/end*(w-pad-10),limit=Math.max(8,Math.ceil((Math.max(0,...t.peaks.map(Math.abs),...displayPoints.map(p=>Math.abs(p.st+shift)))+2.5)/4)*4),y=v=>top+(limit-Math.max(-limit,Math.min(limit,v)))/(2*limit)*(bottom-top);c.font='10px system-ui';c.fillStyle='#536f8b';c.strokeStyle='#d7e5f1';for(const st of [-limit,-limit/2,0,limit/2,limit]){c.beginPath();c.moveTo(pad,y(st));c.lineTo(w-9,y(st));c.stroke();c.fillText(st===0?'中':st===limit?'高':st===-limit?'低':'',4,y(st)+3);}const step=end>20?10:end>8?2:1;for(let i=0;i<=end;i+=step){c.beginPath();c.moveTo(x(i),top);c.lineTo(x(i),bottom);c.stroke();c.fillText(i+'s',x(i),h-7);}if(show){const pts=Array.from({length:129},(_,i)=>({x:x(guideDuration*i/128),y:y(F.target(t,i/128))}));lane(c,pts,N.levels[practiceLevel()].tolerance*(bottom-top)/(2*limit));line(c,pts,'#168db8',3);}if(!demoActive&&reference?.ok){let seg=[];for(const p of reference.frames){if(p.st===null){line(c,seg,'#a6b4ed',0,[4,4]);seg=[];}else seg.push({x:x(p.time),y:y(p.st)});}line(c,seg,'#a6b4ed',0,[4,4]);}learnerLine(c,demoActive?displayPoints:F.displayContour(d.points),p=>({x:x(p.t),y:y(p.st+shift)}));if(demoActive)playhead(c,x(demoProgress*guideDuration),y(F.modelTarget(t,demoProgress)),bottom);else if(show&&rawAssessment.showScore&&assessment.quality?.ok)hitDots(c,rating,p=>({x:x(p.u*guideDuration),y:y(p.st+shift)}));}
const p=frames.at(-1),enough=d.points.length>=8,has=frames.length>0;
$('livePitch').textContent=active&&p?.hz?Math.round(p.hz)+' Hz':enough?Math.round(d.base)+' Hz':'—';
$('rangeValue').textContent=enough?d.range.toFixed(1)+' st':'—';
$('voicedValue').textContent=d.points.length?d.voiced.toFixed(2)+' s':'—';
$('confidenceValue').textContent=enough?Math.round(d.confidence*100)+'%':'—';$('confidenceBar').value=enough?d.confidence*100:0;
$('distanceValue').textContent=rating.ok?rating.error.toFixed(1)+' st':'—';
metric('matchValue',assessment.showScore?assessment.score+'%':'—');$('matchBar').value=assessment.showScore?assessment.score:0;$('hitCount').textContent=rawAssessment.showScore&&assessment.quality?.ok?rating.hits+' / '+rating.count+' 区間 HIT（'+rating.zoneScore+'%）':'—';$('shapeValue').textContent=rawAssessment.showScore&&assessment.quality?.ok?rating.shapeScore+'%':'—';$('pitchRangeMatch').textContent=rawAssessment.showScore&&assessment.quality?.ok?rating.rangeScore+'%':'—';$('zoneValue').textContent=rawAssessment.showScore&&assessment.quality?.ok?rating.zoneScore+'%':'—';$('octaveValue').textContent=d.corrected??0;$('matchValue').classList.toggle('great',assessment.showScore&&assessment.score>=80);$('gameCue').textContent=!assessment.showScore?(active?'そのまま読んでみよう':'声の高低を見比べよう'):'目標の抑揚との比較';
$('matchState').textContent=assessment.showScore?N.levels[practiceLevel()].name+(assessment.verified?(offline?(practiceLevel()==='basic'?' · 高低と流れ':' · 目標達成度'):' · ライブ参考値'):' · 全文未確認'):assessment.label;$('assessmentState').textContent=assessment.label;$('assessmentState').dataset.state=assessment.state;
$('coverageValue').textContent=enough?Math.round(d.coverage*100)+'%':'—';
const feedback=assessment.advice;if(passageActive()&&assessment.showScore)$('matchState').textContent=assessment.verified?'全文 · 高低と流れ':'全文未確認 · 参考値';
$('liveFeedback').textContent=feedback;if(demoActive){$('shapeValue').textContent=$('pitchRangeMatch').textContent=$('zoneValue').textContent='—';$('matchValue').textContent='DEMO';$('matchValue').classList.remove('great');$('matchBar').value=Math.round(demoProgress*100);$('hitCount').textContent=Math.round(demoProgress*100)+'% 再生';$('gameCue').textContent=demoProgress>=1?'YOUR TURN!':'LISTEN & WATCH';$('matchState').textContent='参考音声の実測曲線。青い目標と一致するとは限りません。採点対象外。';$('liveFeedback').textContent=demoProgress>=1?'次は自分の声で挑戦！ Start Reading を押してみよう。':'合成音声の実際の高低（黄色）と、練習の目標（青）を見比べよう。';$('liveState').textContent=demoProgress>=1?'DEMO COMPLETE':'MODEL DEMO';$('sampleMode').textContent='参考の合成音声 · 平滑化・補間あり';}updateWords();updateBeatWords();renderWordResult();if(!active||$('detailsDialog').open)renderStress(stress,rhythm);renderLearner(t,rating,assessment,rhythm,stress,d,rawAssessment,pitchFrames);renderIntonationEvidence(d,assessment);markPassage();}

function renderLearner(t,pitch,assessment,rhythm,stress,signal,rawAssessment,pitchFrames){
 const m=C.reading({words:wordResult,rhythm,active,refining,demo:demoActive,offline,expected:t.words.length,hasVoice:frames.some(p=>p.hz),liveFallback:!offline&&frames.length>0});
 const arc=(id,v)=>{const el=$(id),value=(v===null?0:Math.max(0,Math.min(100,v)))+' 100';el.style.visibility=v===null||v===0?'hidden':'visible';if(el.getAttribute('stroke-dasharray')!==value)el.setAttribute('stroke-dasharray',value);};const phase=demoActive?'demo':active?'reading':refining||['starting','listening','finishing'].includes(wordResult?.state)?'processing':frames.length?'result':'idle';if($('scoreHero').dataset.phase!==phase){$('scoreHero').dataset.phase=phase;$('scorePhase').textContent=phase==='processing'?'分析中…':phase==='reading'?'音読中':'';}
 metric('accuracyValue',m.accuracy===null?'—':m.accuracy+'%');arc('accuracyArc',m.accuracy);
 $('accuracyNote').textContent=m.caption;
 $('wpmValue').textContent=m.wpm===null?'—':(m.estimated?'≈':'')+String(m.wpm);$('wpmNote').textContent=m.wpm!==null?(m.estimated?'全文を読んだ場合の推定値':m.speedNote.includes('ライブ')?'ライブ測定':'認識語数から測定'):m.speedNote;$('wpmCaption').textContent=en()?(m.estimated?'Estimated WPM':'Words per minute'):(m.estimated?'推定WPM':'読む速さ');arc('wpmArc',m.wpm===null?null:m.wpm/2);$('voiceStart').textContent=demoActive?'参考音声':active?(wordResult?.state==='starting'?'音声認識を準備中…':frames.length?'音読中':'声を待っています'):refining?'分析中':'';$('voiceStart').hidden=!$('voiceStart').textContent;
 arc('prosodyArc',!demoActive&&assessment.showScore?assessment.score:null);
 const c={good:assessment.good||'',next:assessment.advice,detail:!active&&!refining&&!demoActive?N.evidence({signal,rhythm,assessment,words:wordResult,passage:passageActive()}):''};$('levelNote').textContent=passageActive()?'長文：声の高低70%・文章の流れ30%。自然な区切りの休止を許容（1.5秒まで）。単語ごとの強勢は未測定。':N.levels[practiceLevel()].note;$('qualityNote').textContent=assessment.quality?(assessment.quality.ok?assessment.quality.reason+(Number.isFinite(assessment.quality.separation)?'（約 '+Math.round(assessment.quality.separation)+' dB）':''):assessment.quality.reason):'録音後に確認します。';const names={variation:'高低の変化',flow:passageActive()?'文章の流れ':'短文の流れ',zone:'目標帯',shape:'上下の流れ',range:'抑揚幅'};$('goalComponents').textContent=assessment.components?Object.entries(assessment.components).map(([k,v])=>names[k]+' '+v+'%').join(' / '):'—';
 $('coachGood').hidden=!c.good;$('coachGood').textContent=c.good;
 $('coachDetail').hidden=!c.detail;$('coachDetail').textContent=c.detail;
 if(!demoActive)$('liveFeedback').textContent=active&&!frames.length?'準備できました。自分のタイミングで読み始めましょう。':c.next;
 $('coachHeading').textContent=active?'音読中':refining?'分析中':demoActive?'参考音声を聞こう':assessment.showScore?'次のチャレンジ':'読み方のヒント';renderJourney(t,m,assessment,rhythm,signal,stress,rawAssessment,pitchFrames);
}
function clearGameDisplay(){$('gameResult').textContent='同じ例文で自分の記録に挑戦';$('gameBest').textContent='—';$('gamePrevious').textContent='—';$('gameDelta').textContent='—';$('gameHistory').textContent='—';$('gameHistoryScope').textContent='同じ例文・読み方・練習レベルで比較';$('scoreHero').classList.remove('achievement');}
function renderGame(assessment,signal,stress,rhythm,rawAssessment){
 if(demoActive||custom||document.hidden||['starting','listening','finishing'].includes(wordResult?.state))return;
 const verified=wordResult?.state==='finished'&&wordResult.complete===true&&wordResult.confirmed===current().words.length&&wordResult.total===current().words.length;
 const key=G.keyFor(passage?11:selected,$('focusMode').value,verified,practiceLevel()),result=game.settle({assessment,active,refining,demo:demoActive,offline,verified},key);
 if(!result)return;
 research.setLatest(passage?null:V.snapshot({index:selected,mode:$('focusMode').value,assessment:assessment.quality?.ok?rawAssessment:{state:'hold',showScore:false},signal,stress,rhythm,offline,words:wordResult,recorded:true}));resetReview();renderResearch();
 if(result.status!=='record'){$('gameResult').textContent=verified?'練習完了 · 今回は記録対象外':'練習完了 · 全文確認後に記録';return;}
 $('gameResult').textContent=result.message;$('gameBest').textContent=result.best+'%';$('gamePrevious').textContent=result.previous===null?'—':result.previous+'%';$('gameDelta').textContent=result.delta===null?'—':(result.delta>0?'+':'')+result.delta+' pt';$('gameHistory').textContent=result.recent.map(v=>v+'%').join(' → ');$('gameHistoryScope').textContent=N.levels[practiceLevel()].name+' · 同じ例文・読み方の記録';
 if(result.storageFailed){$('gameSave').checked=false;$('gameStorageNote').textContent='保存できなかったため、このページ内の記録のみです。';}
 if(result.score>=75||result.newBest){$('scoreHero').classList.remove('achievement');void $('scoreHero').offsetWidth;$('scoreHero').classList.add('achievement');}
}
$('gameSound').onchange=()=>{if(!$('gameSound').checked)game.mute();};
$('gameSave').onchange=()=>{if($('gameSave').checked){const ok=game.enable();$('gameSave').checked=ok;$('gameStorageNote').textContent=ok?'点数のみこの端末に保存しています。':'端末保存を利用できません。このページ内のみ。';}else{$('gameStorageNote').textContent=game.disable()?'端末保存を削除しました。このページ内のみ。':'端末保存を削除できませんでした。ブラウザのサイトデータを消去してください。';}};
$('gameClear').onclick=()=>{const ok=game.clear();clearGameDisplay();$('gameStorageNote').textContent=ok?'練習記録を消去しました。':'ページ内記録を消去しました。端末保存はサイトデータから消去してください。';};
function resetReview(){for(const id of ['researchPitch','researchStress','researchRhythm','researchDevice','researchSpeaker'])$(id).value='';$('researchConsent').checked=false;$('researchSeen').checked=false;}
function clearResearchLatest(){research.resetLatest();resetReview();renderResearch();}
function renderResearch(){
 const rows=research.rows(),s=V.stats(rows),pct=x=>x===null?'—':Math.round(x*100)+'%';
 $('researchStatus').textContent=research.ready()?'今回の録音を評価できます':research.hasLatest()?'今回の記録は登録済み、または上限到達':'録音・再解析の終了後に評価できます';
 $('researchAdd').disabled=!research.ready()||!$('researchConsent').checked;
 $('researchReplay').disabled=!research.hasLatest()||!$('learnAudio').getAttribute('src')||active||refining;
 $('researchExport').disabled=!rows.length;$('researchCount').textContent=s.n+' 件';$('researchHeld').textContent=s.held+' / '+s.n+' ('+pct(s.holdRate)+')';$('researchPairs').textContent=String(s.paired);$('researchExact').textContent=pct(s.exact);$('researchWithin').textContent=pct(s.withinOne);$('researchDiff').textContent=s.meanBandDiff===null?'—':s.meanBandDiff.toFixed(2);
 const group=$('researchGroups');group.replaceChildren();
 const labels={tablet:'タブレット',computer:'PC',phone:'スマートフォン',other:'その他',unspecified:'未指定',english_speaker:'英語話者',english_learner:'英語学習者'};
 for(const field of ['device','speaker'])for(const v of V.groups(rows,field)){const el=document.createElement('div');el.className='stress-region';el.textContent=(field==='device'?'端末：':'話者区分：')+(labels[v.key]||v.key)+' · '+v.n+' 件 / 保留 '+pct(v.holdRate)+' / 対応評価 '+v.paired+' 件 / 一致 '+(v.paired>=5?pct(v.exact):'少数のため非表示');group.append(el);}
}
$('researchConsent').onchange=renderResearch;
$('researchReplay').onclick=()=>{game.mute();const a=$('learnAudio');if(!research.hasLatest()||!a.getAttribute('src'))return;a.currentTime=0;a.play().catch(()=>{$('researchStatus').textContent='録音を再生できません。';});};
$('researchAdd').onclick=()=>{if(custom||active||refining||document.hidden)return;const rating=id=>Number($(id).value)||null;if(research.add({consent:$('researchConsent').checked,pitch:rating('researchPitch'),stress:rating('researchStress'),rhythm:rating('researchRhythm'),device:$('researchDevice').value,speaker:$('researchSpeaker').value,seen:$('researchSeen').checked})){resetReview();renderResearch();}};
$('researchExport').onclick=()=>{if(custom||active||refining||document.hidden)return;const rows=research.rows();if(!rows.length)return;const url=URL.createObjectURL(new Blob(['\ufeff',V.csv(rows)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='copeak-prosody-validation-v16.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('researchClear').onclick=()=>{if(research.rows().length&&!window.confirm('このページの検証データをすべて消去しますか？'))return;research.clear();resetReview();renderResearch();};
function renderWordResult(){const a=wordResult;const heard=$('heardText'),tag=$('heardState');const finalText=a?.finalTranscript||'',interim=a?.interimTranscript||'';const content=demoActive?(en()?'Playing model audio':'参考音声の再生中'):finalText||interim?[finalText,interim].filter(Boolean).join(' '):active?(a?.state==='starting'?(en()?'Preparing recognition…':'音声認識を準備中…'):(en()?'Your words will appear here':'話すとここに表示されます')):a?.state==='unavailable'?(en()?'Transcript unavailable':'文字起こしを確定できませんでした。'):(en()?'Your reading will appear here':'まだ文字起こしはありません。');const signature=String(demoActive)+'|'+finalText+'|'+interim+'|'+content;if(heard.dataset.signature!==signature){heard.dataset.signature=signature;if(!demoActive&&(finalText||interim)){const confirmed=document.createElement('span'),pending=document.createElement('span');confirmed.className='heard-final';confirmed.textContent=finalText;pending.className='heard-interim';pending.textContent=(finalText&&interim?' ':'')+interim;heard.replaceChildren(confirmed,pending);}else heard.textContent=content;}tag.textContent=demoActive?'参考音声':a?.state==='finished'?'確定':a?.state==='unavailable'?(interim||finalText?'一部未確定':'認識不可'):a?.state==='finishing'?'確定中':active?(finalText||interim?'認識中':'待機中'):'';heard.classList.toggle('has-text',!demoActive&&!!(finalText||interim));tag.hidden=!tag.textContent;const out=$('wordStatus'),write=s=>{if(out.textContent!==s)out.textContent=s;};if(demoActive){write('参考音声の再生中（単語認識なし）');return;}if(!a){write(wordNote);return;}const counts=a.confirmed+'/'+a.total+' 語確認'+(a.provisional?' · '+a.provisional+' 語暫定':'');const label=a.state==='unavailable'?('認識未確定'+(a.error?'（'+String(a.error).slice(0,60)+'）':'')):a.state==='finished'?'認識終了':a.state==='finishing'?'認識確定待ち':a.state==='starting'?'認識準備中':'音声認識中';write((a.source==='browser'?'ブラウザ認識 · ':a.source==='local'?'端末内認識 · ':'')+label+' · '+counts+(a.state==='finished'&&!a.complete?' · 未確認語は誤りと断定しません':''));$('wordTranscript').textContent=a.transcript||'—';}
function renderStress(s,r){
 const a=canvas('stressCanvas');renderRhythm(r);
 $('energyContrast').textContent=s?.ok?s.contrast.toFixed(1)+' dB':'—';
 $('prominenceCount').textContent=s?.ok?String(s.regions.length):'—';
 $('stressStatus').textContent=demoActive?'参考音声再生中は測定しません':refining?'録音後の再解析中':s?.ok?(active?'測定中・暫定':'測定結果'):'音読すると音の強弱を表示';
 const list=$('stressRegions');if(!active&&$('detailsDialog').open){list.replaceChildren();if(s?.ok)for(const [i,p] of s.regions.entries()){const row=document.createElement('div');row.className='stress-region';const name=document.createElement('span');name.textContent='区間 '+(i+1)+' · '+p.peakTime.toFixed(2)+' s';const value=document.createElement('span');value.textContent=p.db.toFixed(1)+' dB / '+Math.round(p.duration*1000)+' ms / '+(p.pitch>=0?'+':'')+p.pitch.toFixed(1)+' st';row.append(name,value);list.append(row);}}
 if(!a)return;const {c,w,h}=a,pad=25,bottom=h-4,top=4,end=Math.max(2,s?.span||0,current().duration),x=t=>pad+t/end*(w-pad-7),y=db=>bottom-Math.max(0,Math.min(1,(db+32)/32))*(bottom-top);
 c.fillStyle='#536f8b';c.font='9px system-ui';c.fillText('強',3,10);c.fillText('弱',3,bottom);
 c.strokeStyle='#28485a';c.beginPath();c.moveTo(pad,bottom);c.lineTo(w-6,bottom);c.stroke();
 if(!s?.ok)return;
 for(const p of s.regions){c.fillStyle='rgba(255,224,138,.14)';c.fillRect(x(p.start),top,Math.max(1,x(p.end)-x(p.start)),bottom-top);}
 let seg=[];for(const p of s.points){if(seg.length&&p.t-seg.at(-1).t>.075){line(c,seg,'#a9c8f6',0);seg=[];}seg.push({t:p.t,x:x(p.t),y:y(p.db)});}line(c,seg,'#a9c8f6',0);
 for(const p of s.regions){c.beginPath();c.arc(x(p.peakTime),y(p.db),2.8,0,Math.PI*2);c.fillStyle='#d68b19';c.fill();}
}
function renderRhythm(r){
 const a=canvas('rhythmCanvas'),ok=r?.ok;
 const seconds=v=>Number.isFinite(v)?v.toFixed(2)+' s':'—';
 $('rhythmStatus').textContent=demoActive?'参考音声再生中':refining?'再解析中':ok?(active?'暫定 · ':'')+r.pauses.length+' 回 / '+seconds(r.pauseSeconds):r?.reason||'音読すると表示';
 $('rhythmSpan').textContent=ok?seconds(r.span):'—';$('rhythmPause').textContent=ok?r.pauses.length+' 回 / '+seconds(r.pauseSeconds):'—';$('rhythmActive').textContent=ok?seconds(r.activeSeconds):'—';$('rhythmInterval').textContent=ok?seconds(r.medianInterval):'—';$('rhythmDuration').textContent=ok?seconds(r.medianRegion):'—';$('rhythmCoverage').textContent=Number.isFinite(r?.coverage)?Math.round(r.coverage*100)+'%':'—';
 $('rhythmGuide').textContent=custom||passage?'意味のまとまりで読み、弱く短い語と重要語の違いを意識しましょう。':R.guides[selected]||'';
 if(!active&&$('detailsDialog').open){const list=$('rhythmRegions');list.replaceChildren();if(ok)for(const p of r.pauses){const row=document.createElement('div');row.className='stress-region';row.textContent='低エネルギー休止 '+seconds(p.start)+' – '+seconds(p.end)+'（'+seconds(p.duration)+'）';list.append(row);}}
 if(!a)return;const {c,w,h}=a,pad=25,end=Math.max(2,current().duration,r?.span||0),x=t=>pad+t/end*(w-pad-10),y=3,bh=Math.max(4,h-14);
 c.fillStyle='#536f8b';c.font='9px system-ui';c.fillText('流れ',1,10);c.fillStyle='#233c50';c.fillRect(pad,y,w-pad-10,bh);
 if(!ok)return;
 for(const [arr,color] of [[r.groups,'#579dc1'],[r.pauses,'#d9b36b'],[r.unknown,'#687583']]){c.fillStyle=color;for(const p of arr)c.fillRect(x(p.start),y,Math.max(1,x(p.end)-x(p.start)),bh);}
 c.fillStyle='#95aebe';const step=end>20?10:end>8?2:1;for(let t=0;t<=end;t+=step)c.fillText(t+'s',x(t),h-1);
}
function playhead(c,x,y,h){c.save();c.strokeStyle='rgba(255,224,138,.40)';c.lineWidth=1.4;c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();c.shadowColor='#d68b19';c.shadowBlur=18;c.fillStyle='#fff1b4';c.beginPath();c.arc(x,y,5.5,0,Math.PI*2);c.fill();c.restore();}
function updateWords(){if(passageActive())return;const t=current();for(const [i,el] of [...$('guideWords').children].entries()){const centers=(demoActive?t.modelCenters:t.wordCenters)||t.words.map((_,j)=>(j+.5)/t.words.length);const from=i===0?0:(centers[i-1]+centers[i])/2,to=i===centers.length-1?1:(centers[i]+centers[i+1])/2;el.classList.toggle('demo-word',demoActive&&demoProgress>=from&&demoProgress<to);el.classList.toggle('demo-read',demoActive&&demoProgress>=to);const state=!demoActive?wordResult?.states?.[i]:null;el.classList.toggle('word-final',state==='final');el.classList.toggle('word-interim',state==='interim');el.title=state==='final'?'文字起こしの確定結果と一致':state==='interim'?'暫定認識': '';}}
function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;render();});}
function stopDemo(clear=true){if(tts){tts=null;window.speechSynthesis?.cancel();}stopBeat();demoEpoch++;const a=$('modelDemoAudio');a.pause();if(clear){if(demoActive)resetGuide();demoActive=false;demoProgress=0;try{a.currentTime=0}catch{}$('liveState').textContent=frames.some(f=>f.hz)?'SESSION COMPLETE':'STANDBY';}$('demoButton').textContent=en()?'▶ Listen':'▶ 参考音声を聞く';$('demoButton').setAttribute('aria-pressed','false');schedule();}
async function playDemo(){game.mute();if($('demoButton').disabled)return;if(tts){stopDemo();return;}if(!current().model){if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window))return;stopDemo();$('learnAudio').pause();$('refAudio').pause();const u=new SpeechSynthesisUtterance(current().words.join(' '));u.lang='en-US';u.rate=Number($('listenRate').value);tts=u;const end=()=>{if(tts!==u)return;tts=null;$('demoButton').textContent=en()?'▶ Listen':'▶ 参考音声を聞く';$('demoButton').setAttribute('aria-pressed','false');};u.onend=end;u.onerror=end;$('demoButton').textContent=en()?'■ Stop':'■ 停止';$('demoButton').setAttribute('aria-pressed','true');try{window.speechSynthesis.speak(u);}catch{end();}return;}stopBeat();const a=$('modelDemoAudio');if(demoActive&&!a.paused){stopDemo();return;}const token=++demoEpoch;$('learnAudio').pause();$('refAudio').pause();demoActive=true;demoProgress=0;try{a.playbackRate=Number($('listenRate').value);a.currentTime=0;await a.play();if(token!==demoEpoch)return;$('demoButton').textContent=en()?'■ Stop':'■ 参考音声停止';$('demoButton').setAttribute('aria-pressed','true');schedule();}catch{if(token===demoEpoch){stopDemo();$('status').textContent='お手本を再生できませんでした。もう一度お試しください。';}}}
$('demoButton').onclick=playDemo;$('modelDemoAudio').addEventListener('ended',()=>{if(!demoActive)return;demoProgress=1;stopDemo(false);schedule();});$('modelDemoAudio').addEventListener('error',()=>{if(demoActive){stopDemo();$('status').textContent='お手本音源の再生に失敗しました。';}});

function setSentence(i){resetJourney();reviewSignature='';passageResultShown=false;resetGuide();clearResearchLatest();game.cancel();clearGameDisplay();offline=false;stopDemo();wordResult=null;$('wordTranscript').textContent='—';selected=Number.isInteger(i)?((i%total())+total())%total():0;frames=[];background=null;onset=O.create();first=null;reference=null;const t=current();$('lessonContext').hidden=!t.context;$('lessonContext').textContent=t.context?(t.topic+' · '+t.context):'';$('sentenceSelect').value=String(selected);$('sentenceCount').textContent=String(selected+1).padStart(2,'0')+' / '+String(total()).padStart(2,'0');$('text').value=t.words.join(' ');$('guideWords').replaceChildren(...(passageActive()?[]:t.words).map((word,i)=>{const el=document.createElement(t.em.includes(i)?'strong':'span');el.textContent=word;return el}));$('practiceNote').textContent=t.note;buildPlain(t);$('demoButton').hidden=!t.model&&!('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window);$('focusMode').hidden=step<3||!!custom||passage||selected!==0;$('guideWords').classList.toggle('custom-words',!!custom||passage);$('guideWords').style.setProperty('--custom-count',String(t.words.length));$('levelSelect').hidden=passageActive();$('levelSettings').hidden=true;$('pitchComparison').hidden=passageActive();$('guideNote').textContent=custom?'自動生成の参考ガイド · 強調は提案':'英語音声学に基づく練習用の目標例 · 合成音声は参考のみ · 単語位置は目安';window.CopeakProsodyToolbar?.sync();syncPassage();if(!passageActive())buildBeat(t);else if(beatMode==='both')setBeatMode('beat');schedule();}
function controls(b){for(const id of ['prev','next','sentenceSelect','focusMode','customOpen','standardBack','levelSelect','passageToggle'])$(id).disabled=b;window.CopeakProsodyToolbar?.sync();syncPassage();}
function stop(){epoch++;clearInterval(timer);timer=null;active=false;if(node){try{node.port&&(node.port.onmessage=null);node.disconnect()}catch{}}if(source)try{source.disconnect()}catch{}if(sink)try{sink.disconnect()}catch{}node=source=sink=null;const old=ctx;ctx=null;if(old&&old.state!=='closed')closing=Promise.resolve(old.close()).catch(()=>{});controls(false);$('micOrb').classList.remove('active');$('micCaption').textContent='マイク待機中';$('liveState').textContent=frames.some(f=>f.hz)?'SESSION COMPLETE':'STANDBY';schedule();}
function reset(){resetJourney();stopBeat();reviewSignature='';passageResultShown=false;resetGuide();clearResearchLatest();game.cancel();clearGameDisplay();offline=false;wordResult=null;$('wordTranscript').textContent='—';stopDemo();stop();frames=[];background=null;onset=O.create();first=null;reference=null;refining=false;$('sampleMode').textContent='待機中';schedule();}
function receive(pcm,t,sr,token){if(token!==epoch||!active||!Number.isFinite(t)||t>60)return;const p=E.liveFrame(pcm,sr),db=E.frameEnergy(pcm,sr);const fresh=onset.push({t,hz:p?.hz??null,confidence:p?.confidence??null,db});if(!fresh.length||frames.length>=2500)return;const wasEmpty=!frames.length;frames.push(...fresh.slice(0,2500-frames.length));if(wasEmpty){$('voiceStart').textContent='発声を検出 · 音読中';$('liveState').textContent='LIVE / 相対ピッチ';}if(performance.now()-lastRender>110){lastRender=performance.now();schedule();}}
async function begin(stream){clearForced();stopBeat();resetGuide();clearGameDisplay();offline=false;stopDemo();stop();frames=[];background=null;onset=O.create();first=null;lastRender=0;refining=false;active=true;controls(true);const token=++epoch;const Audio=window.AudioContext||window.webkitAudioContext;try{if(!Audio)throw Error('音声解析非対応');await closing;if(token!==epoch||!active)return false;const local=new Audio();ctx=local;await local.resume();if(token!==epoch)return false;if(local.state!=='running')throw Error('音声解析非対応');source=local.createMediaStreamSource(stream);sink=local.createGain();sink.gain.value=0;sink.connect(local.destination);
node=local.createAnalyser();node.fftSize=local.sampleRate>81920?8192:4096;source.connect(node);node.connect(sink);const pcm=new Float32Array(node.fftSize);start=performance.now();timer=setInterval(()=>{if(token!==epoch||!node||!active)return;if(local.state==='suspended'){local.resume().catch(()=>{});return;}try{node.getFloatTimeDomainData(pcm);receive(pcm,(performance.now()-start)/1000,local.sampleRate,token);}catch{}},25);
$('sampleMode').textContent='Analyser · 25 ms目標 / 録音後PCM再解析';$('micOrb').classList.add('active');$('micCaption').textContent='マイク入力中';$('liveState').textContent=frames.length?'LIVE / 相対ピッチ':'WAITING FOR VOICE';schedule();return true;}catch{if(token===epoch){stop();$('liveState').textContent='LIVE UNAVAILABLE';$('sampleMode').textContent='ライブ解析非対応。録音後の比較は利用できます。';}return false;}}
function populate(){const select=$('sentenceSelect');select.replaceChildren();for(let i=0;i<total();i++){const o=document.createElement('option');o.value=String(i);o.textContent=sentenceText(i);select.append(o);}const labels={reading:'入試長文',library:'マイ教材',classroom:'Classroom配信教材',manual:'自由英文',shared:'共有練習リンク'};$('lessonSource').textContent=passage?'The Power of Small Actions':custom?(labels[custom.source]+' · '+custom.items.length+' 区間 · 全文音読'+(custom.split?' / 長文を短い区間に分割':'')+(custom.omitted||custom.truncated?' / 一部対象外・上限あり':'')):'標準'+F.templates.length+'例文';$('standardBack').hidden=!custom;$('scoreLabel').textContent='Prosody';$('returnLesson').hidden=!custom||!['reading','library','classroom'].includes(custom.source);$('returnLesson').href=custom?.source==='reading'?'./reading-entrance.html':'./index.html';$('scoreHero').classList.remove('practice-only');$('gameSummary').hidden=!!custom;$('researchPanel').hidden=!!custom||passage;}
function activate(p){window.CopeakLabReset?.();custom=p;customJourney=J.controller(null);passage=false;beatMode=step===4?'beat':'pitch';clearPassage();populate();setSentence(0);}
$('customOpen').onclick=()=>{if(active||$('sentenceSelect').disabled)return;$('customLink').hidden=true;$('customLink').value='';$('customStatus').textContent='';$('customDialog').showModal();};
$('customClose').onclick=()=>$('customDialog').close();
$('customApply').onclick=()=>{if(active||$('sentenceSelect').disabled)return;const p=L.prepare($('customText').value,'manual');if(!p){$('customStatus').textContent='英語の英文を入力してください。';return;}$('customDialog').close();activate(p);};
$('customShare').onclick=async()=>{if(active||$('sentenceSelect').disabled||document.hidden)return;const fragment=L.share($('customText').value);if(!fragment){$('customStatus').textContent='共有は短い英語の文のみ対応します。個人情報を含まない短文にしてください。';return;}if(!window.confirm('入力した英文がリンク自体に含まれます。個人情報・非公開教材を含まないことを確認して共有用リンクを作成しますか？'))return;const url=location.origin+location.pathname+fragment;$('customLink').value=url;$('customLink').hidden=false;try{await navigator.clipboard.writeText(url);$('customStatus').textContent='練習リンクをコピーしました。';}catch{$('customStatus').textContent='下のリンクを手動でコピーしてください。';}};
$('passageResultLink').onclick=()=>document.querySelector('.learner-results').scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'});$('standardBack').onclick=()=>{if(!active&&!$('sentenceSelect').disabled)activate(null);};$('passageToggle').onclick=()=>{if(active||$('sentenceSelect').disabled)return;const next=!passageActive();window.CopeakLabReset?.();custom=null;customJourney=J.controller(null);passage=next;beatMode=step===4?'beat':'pitch';clearPassage();populate();setSentence(0);};
let incoming=null;try{incoming=L.take(sessionStorage);}catch{}const shared=L.fromHash(location.hash);if(location.hash.startsWith('#practice=')){try{history.replaceState(null,'',location.pathname+location.search)}catch{}if(shared){incoming=null;$('customText').value=shared.items.join('\n');$('customStatus').textContent='共有リンクの英文です。内容を確認し、練習を開始してください。';$('customDialog').showModal();}}custom=incoming;populate();
function change(i){if(active||$('sentenceSelect').disabled)return;window.CopeakLabReset?.();setSentence(i);}
$('fullPassage').onclick=()=>{if(active||$('sentenceSelect').disabled)return;stopDemo();$('fullPassageTitle').textContent=$('passageTitle').textContent;$('fullPassageNote').textContent=en()?'Read the complete text here. Record one section at a time (59 seconds maximum).':'全文閲覧用です。録音は区間ごと（最大約59秒）に行います。';const box=$('fullPassageText');box.replaceChildren();for(const g of groups()){const p=document.createElement('p');p.textContent=P.combine(g).words.join(' ');box.append(p);}$('fullPassageDialog').showModal();};
$('fullPassageClose').onclick=()=>$('fullPassageDialog').close();
function applyLanguage(){document.documentElement.lang=uiLang;document.body.dataset.practiceLang=uiLang;$('practiceLang').setAttribute('aria-label',en()?'Switch to Japanese':'Switch to English');$('journeySettings').textContent=en()?'Settings':'詳細・設定';$('journeySound').parentElement.lastChild.textContent=en()?' Sound':' 達成音';$('journeyRetry').textContent=en()?'↻ Try Again':'↻ もう一度';$('clear').textContent=en()?'↺ Reset':'↺ リセット';$('practiceLang').querySelectorAll('span').forEach((el,i)=>el.classList.toggle('selected',i===(en()?0:1)));if(!active&&!$('learnAudio').getAttribute('src'))$('status').textContent=en()?'Choose a lesson and start reading.':'例文を選び、録音を開始してください。';$('journeySelf').textContent=en()?'I expressed the key words':'大切な語を意識できた（自己確認）';$('detailsOpen').textContent=en()?'Details ↗':'詳細分析 ↗';document.querySelector('.result-title h2').lastChild.textContent=en()?'Your Result':'音読の結果';for(const [i,txt] of (en()?['Express a wish','Show enthusiasm','Emphasize I']:['普通に希望を伝える','本当に行きたい！','ほかの人でなく私が']).entries())$('focusMode').options[i].textContent=txt;$('demoButton').textContent=en()?'▶ Listen':'▶ 参考音声を聞く';window.CopeakProsodyToolbar?.sync();syncPassage();schedule();}
$('practiceLang').onclick=()=>{if($('sentenceSelect').disabled)return;stopDemo();uiLang=en()?'ja':'en';applyLanguage();};applyLanguage();
$('prev').onclick=()=>change(selected-1);$('next').onclick=()=>change(selected+1);$('sentenceSelect').onchange=()=>change(Number($('sentenceSelect').value));$('showGuide').onchange=schedule;$('focusMode').onchange=()=>change(selected);$('levelSelect').onchange=()=>change(selected);
window.CopeakLive=Object.freeze({begin,stop,reset,stopDemo,purgeSession(){resetJourney();journey.forget();customJourney.forget();$('journeySave').checked=false;game.forgetSession();research.clear();resetReview();renderResearch();custom=null;passage=false;clearPassage();populate();setSentence(0);$('customText').value='';$('customLink').value='';$('customLink').hidden=true;$('customStatus').textContent='';$('gameSave').checked=false;$('gameStorageNote').textContent='このページ内の記録のみ。以前保存した記録は有効化すると読み込みます。';for(const id of ['customDialog','detailsDialog','pickerDialog'])if($(id).open)$(id).close();try{L.discard(sessionStorage)}catch{}},armGame(){clearResearchLatest();armJourney();},cancelGame(){resetJourney();clearResearchLatest();game.cancel();},clearResearchLatest,completeGame(){journeyFinished=true;schedule();},muteGame(){game.mute();releaseJourneySound();},getWords(){return current().words.slice();},isPassage:passageActive,refresh(){syncPassage();schedule();},syncPassage,setWordResult(a,note){wordResult=a;if(note)wordNote=note;if(!a)$('wordTranscript').textContent='—';schedule();},setReference(a){reference=a;schedule();},setForced(a){if(!a)clearForced();else{forcedResult=a;forcedSignature='';}schedule();},setRefining(v){refining=v;schedule();},replaceFrames(data){if(!active&&Array.isArray(data)&&data.length<=2500){const inspected=O.inspect(data),filtered=inspected.frames,old=F.smooth(frames),next=F.smooth(filtered);if(next.points.length>=Math.max(8,old.points.length*.60)||old.points.length<8){frames=filtered;background=inspected.background;offline=true;$('sampleMode').textContent='録音全体を再解析済み';}else{$('sampleMode').textContent='ライブ測定を保持（録音再解析の検出不足）';}schedule();return offline;}return false;}});const resizeGuide=()=>{guideCache=null;schedule();};window.addEventListener('resize',resizeGuide);if(typeof ResizeObserver==='function'){const o=new ResizeObserver(resizeGuide);o.observe($('guideStage'));o.observe($('passagePitch'));o.observe($('liveCanvas'));o.observe($('stressCanvas'));o.observe($('rhythmCanvas'));}setSentence(0);
})();

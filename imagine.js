'use strict';
(() => {
const $=id=>document.getElementById(id);
const lesson={scenes:[
{en:"Last Saturday, Mia wanted to ride her bike in the park. The sky was clear, so she put on her helmet and left home.",ja:"先週の土曜日、ミアは公園で自転車に乗りたいと思いました。空が晴れていたので、ヘルメットをかぶって家を出ました。",title:"Leaving home"},
{en:"When she arrived at the park, she saw dark clouds. A few minutes later, it started raining.",ja:"公園に着くと、黒い雲が見えました。数分後、雨が降り始めました。",title:"At the park"},
{en:"Mia called her friend, and they met at a small café. They drank hot chocolate and talked until the rain stopped.",ja:"ミアは友達に電話し、小さなカフェで会いました。雨がやむまでホットチョコレートを飲んで話しました。",title:"At the café"}],questions:[
{q:"Why did Mia leave home?",opts:["To buy a helmet.","To ride her bike in the park.","To go to school."],correct:1},
{q:"What happened after Mia arrived at the park?",opts:["It started raining.","Her friend arrived on a bike.","The sky became clear."],correct:0},
{q:"What did Mia and her friend do at the café?",opts:["They waited for a bus.","They bought a bike.","They drank hot chocolate and talked."],correct:2}]};
const stages=[{name:"音声化",en:"Decoding",title:"音声と意味を確認する",support:"音声+画像",coach:"まず音読して、場面の意味を確認しましょう。"},{name:"翻訳理解",en:"Translation",title:"意味を理解しながら読む",support:"日本語訳＋画像",coach:"英文と日本語訳、画像の意味を結びつけよう。"},{name:"直接理解",en:"Direct comprehension",title:"英語から直接理解する",support:"画像のみ",coach:"日本語に訳さず、場面と英文を結びつけよう。"},{name:"心的シミュレーション",en:"Mental simulation",title:"場面を自分で思い浮かべる",support:"画像なし",coach:"出来事の順序や登場人物の行動を頭の中で描いてみよう。"}];
const full=lesson.scenes.map(s=>s.en).join(' ');
// Scene boundaries estimated from the supplied recording's major silences.
const sceneStarts=[0,8.803,16.325];
const audio=$('modelAudio');
const sync=window.CopeakAudioSync;
const bundled=window.CopeakImagineTiming;
const syncData=sync?.valid(bundled,full.split(/\s+/).length,23.832)&&bundled.text===full&&bundled.audioFile===audio.getAttribute('src')?bundled:null;
const syncEnabled=!!syncData;
let syncFrame=0;
$('syncStatus').textContent=syncEnabled?'事前同期済み':'同期データなし · 通常再生';
function paintSync(){syncFrame=0;if(!unlocked)return;sync.paint(document.querySelectorAll('.cp-sync-word'),syncData?.times,audio.currentTime,!!(syncEnabled&&!recording&&stage!==3&&(audio.currentTime>0||!audio.paused)));if(!audio.paused&&!audio.ended)syncFrame=requestAnimationFrame(paintSync)}
function queueSync(){if(!syncFrame)syncFrame=requestAnimationFrame(paintSync)}
audio.addEventListener('play',queueSync);
for(const event of ['pause','ended','seeked','timeupdate'])audio.addEventListener(event,queueSync);

let stage=0,size=22,recognition=null,recording=false,unlocked=false,failures=0,waitUntil=0,scenePage=0,paged=false,sceneLimit=null,questionIndex=0,results=[],checked=false;
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
function setAudioButton(){const playing=!audio.paused&&!audio.ended;$('model').textContent=playing?'Ⅱ':'▶';$('model').setAttribute('aria-label',playing?'モデル音声を一時停止':'モデル音声を再生')}
function cancelAudio(){audio.pause();sceneLimit=null;audio.currentTime=0;setAudioButton();if(recognition){const r=recognition;recognition=null;try{r.stop()}catch{}}recording=false;$('record').disabled=false;$('stop').disabled=true}
function lock(){unlocked=false;cancelAudio();$('app').hidden=true;$('gate').hidden=false;$('pin').value='';$('pin').focus()}
$('pinForm').addEventListener('submit',async e=>{e.preventDefault();if(Date.now()<waitUntil){$('gateError').textContent='少し待ってから再試行してください。';return}
const pin=$('pin').value;$('unlockButton').disabled=true;$('gateError').textContent='確認中…';
try{const r=await fetch('/api/imagine-unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pin}),cache:'no-store'});const data=await r.json();if(!r.ok||!data.ok){if(r.status===401){failures++;if(failures>=5){waitUntil=Date.now()+30000;failures=0}$('gateError').textContent='PINが正しくありません。';}else $('gateError').textContent='開発者認証がまだ設定されていません。';return}
unlocked=true;failures=0;$('pin').value='';$('gate').hidden=true;$('app').hidden=false;$('wordCount').textContent=full.split(/\s+/).length+' words';audio.playbackRate=Number($('rate').value);renderStage(0);
}catch{$('gateError').textContent='認証に接続できません。接続を確認してください。'}finally{$('unlockButton').disabled=false}});
$('lock').addEventListener('click',lock);
function desktopFit(){return window.innerWidth>=768&&window.innerHeight>=500}
function displayPage(i){scenePage=Math.max(0,Math.min(lesson.scenes.length-1,i));const items=[...$('passage').children];items.forEach((el,j)=>{el.hidden=paged&&j!==scenePage});$('pageLabel').textContent='場面 '+(scenePage+1)+' / '+items.length;$('prevScene').disabled=scenePage===0;$('nextScene').disabled=scenePage===items.length-1;}
function fitPassage(){if(!unlocked||$('workspace').hidden)return;const p=$('passage');if(!p.children.length)return;document.documentElement.style.setProperty('--reading-size',size+'px');paged=false;p.classList.remove('paged');$('scenePager').hidden=true;displayPage(scenePage);if(!desktopFit())return;
const total=[...p.children].reduce((a,b)=>a+b.getBoundingClientRect().height,0);
if(total>p.clientHeight+1){paged=true;p.classList.add('paged');$('scenePager').hidden=false;displayPage(scenePage);let fit=size;while(p.children[scenePage].scrollHeight>p.clientHeight+1&&fit>15){fit--;document.documentElement.style.setProperty('--reading-size',fit+'px')}}
}
let fitPending=false;function queueFit(){if(fitPending)return;fitPending=true;requestAnimationFrame(()=>{fitPending=false;fitPassage()})}
window.addEventListener('resize',queueFit);if(window.visualViewport)window.visualViewport.addEventListener('resize',queueFit);
$('prevScene').onclick=()=>{audio.pause();displayPage(scenePage-1);queueFit()};$('nextScene').onclick=()=>{audio.pause();displayPage(scenePage+1);queueFit()};
function renderStage(i){if(!unlocked)return;cancelAudio();stage=i;scenePage=0;$('syncStatus').parentElement.hidden=i===3;$('quiz').hidden=true;$('workspace').hidden=false;$('stages').replaceChildren();stages.forEach((s,j)=>{let b=node('button','stage'+(i===j?' active':''));b.type='button';b.setAttribute('aria-pressed',String(i===j));b.append(node('i','',String(j+1)));let p=node('span','',s.name);p.append(node('small','',s.en));b.append(p);b.addEventListener('click',()=>renderStage(j));$('stages').append(b)});$('stageTitle').textContent=stages[i].title;$('supportTag').textContent=stages[i].support;$('coach').textContent=stages[i].coach;$('passage').replaceChildren();lesson.scenes.forEach((s,j)=>{let p=node('div','passage-item');p.dataset.scene=j;let en=node('p','english');s.en.split(/(\s+)/).forEach(w=>en.append(w.trim()?node('span','cp-sync-word',w):document.createTextNode(w)));p.append(en);if(i===1)p.append(node('p','ja',s.ja));$('passage').append(p)});$('supportArea').replaceChildren();if(i===3){let b=node('div','hidden-scene');b.append(node('strong','','◈'),node('p','','画像なしで、場面を自分で思い浮かべよう。'));let hint=node('button','ghost','ヒントを表示');hint.addEventListener('click',()=>{showScenes();$('supportTag').textContent='ヒント表示中';});b.append(hint);$('supportArea').append(b)}else showScenes();$('nextStage').textContent=i===3?'理解チェックへ →':'次のステージへ →';$('quizButton').hidden=i===3;$('speechState').textContent='準備ができたら音読を始めましょう。';$('speechResult').hidden=true;queueFit();updateAudio();queueSync()}
function showScenes(){$('supportArea').replaceChildren();lesson.scenes.forEach((s,i)=>{let r=node('button','scene');r.type='button';r.dataset.scene=i;r.setAttribute('aria-label',s.title+' のモデル音声を再生');let img=node('div','scene-img');img.setAttribute('role','img');img.setAttribute('aria-label',s.title);let desc=node('div');desc.append(node('span','','SCENE '+(i+1)),node('strong','',s.title),node('span','scene-play','▶ 場面別再生'));r.append(img,desc);r.onclick=()=>playScene(i);$('supportArea').append(r)})}
$('smaller').onclick=()=>{size=Math.max(16,size-2);queueFit()};$('larger').onclick=()=>{size=Math.min(34,size+2);queueFit()};
function formatTime(t){const n=Math.max(0,Math.floor(Number.isFinite(t)?t:0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
function updateAudio(){if(!unlocked)return;const time=audio.currentTime||0;const duration=Number.isFinite(audio.duration)?audio.duration:23.832;$('seek').max=duration;$('seek').value=time;$('audioTime').textContent=formatTime(time)+' / '+formatTime(duration);setAudioButton();if(sceneLimit!==null&&time>=sceneLimit){audio.pause();sceneLimit=null}
let active=0;for(let i=0;i<sceneStarts.length;i++)if(time>=sceneStarts[i])active=i;
const show=time>0||!audio.paused;
document.querySelectorAll('#supportArea [data-scene]').forEach(el=>el.classList.toggle('playing',show&&Number(el.dataset.scene)===active));
if(!audio.paused&&paged&&scenePage!==active){displayPage(active);queueFit()}}
['timeupdate','loadedmetadata','play','pause','ended','seeked'].forEach(e=>audio.addEventListener(e,updateAudio));
audio.addEventListener('error',()=>{if(unlocked)$('speechState').textContent='モデル音声の読み込みに失敗しました。再接続してください。'});
async function playAudio(){if(recording){$('speechState').textContent='音読終了後にモデル音声を再生してください。';return}try{audio.playbackRate=Number($('rate').value);await audio.play()}catch{$('speechState').textContent='モデル音声を再生できませんでした。'}}
function playScene(i){if(!unlocked||recording)return;sceneLimit=i+1<sceneStarts.length?sceneStarts[i+1]-0.04:null;audio.currentTime=sceneStarts[i];if(paged){displayPage(i);queueFit()}playAudio()}
$('model').onclick=()=>{if(!unlocked)return;if(!audio.paused){audio.pause();return}sceneLimit=null;if(audio.ended)audio.currentTime=0;playAudio()};
$('rewind').onclick=()=>{sceneLimit=null;audio.currentTime=0;if(paged){displayPage(0);queueFit()}};
$('seek').addEventListener('input',()=>{sceneLimit=null;audio.currentTime=Number($('seek').value);updateAudio()});$('rate').onchange=()=>{audio.playbackRate=Number($('rate').value)};
$('record').onclick=()=>{if(!unlocked||recording)return;audio.pause();sceneLimit=null;const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('speechState').textContent='音声認識が非対応です。声に出して読んだら次に進みましょう。';return}
 const r=new SR();recognition=r;r.lang='en-US';r.continuous=true;r.interimResults=true;let spoken='';r.onresult=e=>{if(recognition!==r)return;spoken=Array.from(e.results).map(x=>x[0].transcript).join(' ');$('transcript').textContent=spoken;$('speechResult').hidden=false;queueFit()};r.onerror=()=>{$('speechState').textContent='音声認識が利用できません。マイクの許可を確認するか、そのまま練習してください。'};r.onend=()=>{if(recognition!==r)return;recording=false;recognition=null;$('record').disabled=false;$('stop').disabled=true;if(spoken)$('speechState').textContent='音声認識結果（発音・意味理解の採点ではありません）';queueFit()};try{r.start();recording=true;queueSync();$('record').disabled=true;$('stop').disabled=false;$('speechState').textContent='音読中…';$('transcript').textContent='';$('speechResult').hidden=true;queueFit()}catch{$('speechState').textContent='音声認識を開始できませんでした。';recognition=null}};
$('stop').onclick=()=>{if(recognition)try{recognition.stop()}catch{}};
$('nextStage').onclick=()=>stage===3?openQuiz():renderStage(stage+1);$('quizButton').onclick=openQuiz;
function openQuiz(){if(!unlocked)return;cancelAudio();$('workspace').hidden=true;$('quiz').hidden=false;$('reflection').hidden=true;$('recordResult').textContent='';$('quizTitle').textContent='意味を確認しよう';$('quizIntro').textContent='画像を見ずに、英文で答えましょう。';results=[];questionIndex=0;renderQuestion()}
function renderQuestion(){checked=false;$('questions').replaceChildren();$('feedback').textContent='';$('quizProgress').textContent='QUESTION '+(questionIndex+1)+' / '+lesson.questions.length;$('check').hidden=false;$('check').disabled=false;$('nextQuestion').hidden=true;$('finish').hidden=true;const q=lesson.questions[questionIndex];let fs=node('fieldset');fs.append(node('legend','',q.q));q.opts.forEach((v,j)=>{let lab=node('label','option');let inp=node('input');inp.type='radio';inp.name='question';inp.value=j;lab.append(inp,node('span','',v));fs.append(lab)});$('questions').append(fs)}
$('check').onclick=()=>{if(!unlocked||checked)return;const selected=document.querySelector('input[name="question"]:checked');if(!selected){$('feedback').textContent='回答を選択してください。';return}const q=lesson.questions[questionIndex];const correct=Number(selected.value)===q.correct;results[questionIndex]=correct;checked=true;$('check').hidden=true;document.querySelectorAll('#questions input').forEach(x=>x.disabled=true);$('feedback').replaceChildren(node('p',correct?'good':'bad',correct?'正解！':'正解：'+q.opts[q.correct]));$('nextQuestion').textContent=questionIndex+1===lesson.questions.length?'振り返りへ →':'次の問題へ →';$('nextQuestion').hidden=false};
$('nextQuestion').onclick=()=>{if(!checked)return;if(questionIndex+1<lesson.questions.length){questionIndex++;renderQuestion();return}showReflection()};
function showReflection(){$('questions').replaceChildren();$('quizTitle').textContent='理解チェック完了';$('quizIntro').textContent='内容理解：'+results.filter(Boolean).length+' / '+results.length;$('quizProgress').textContent='REFLECTION';$('feedback').textContent='';$('nextQuestion').hidden=true;$('check').hidden=true;$('reflection').hidden=false;$('finish').hidden=false;$('reflectionChoices').replaceChildren();['文字や発音を意識した','日本語訳が浮かんだ','英語のまま意味を理解した','場面が自然に浮かんだ','よくわからない・その他'].forEach((v,i)=>{let lab=node('label','option');let inp=node('input');inp.type='radio';inp.name='reflect';inp.value=i;lab.append(inp,node('span','',v));$('reflectionChoices').append(lab)})}
$('finish').onclick=()=>{if(!unlocked||results.length!==lesson.questions.length)return;const ref=document.querySelector('input[name="reflect"]:checked');if(!ref){$('recordResult').textContent='振り返りを選択してください。';return}try{localStorage.setItem('copeakImagineA2Last',JSON.stringify({date:new Date().toISOString(),correct:results.filter(Boolean).length,total:results.length,reflection:Number(ref.value),practiceStage:stage+1}));$('recordResult').textContent='この端末に練習を記録しました。'}catch{$('recordResult').textContent='記録の保存ができませんでした。'}};
$('backPractice').onclick=()=>renderStage(stage);window.addEventListener('pagehide',cancelAudio);
})();

(()=>{'use strict';const $=id=>document.getElementById(id);const MAX_BYTES=12*1024*1024;
let wordSession=null,finishingWords=null,wordEpoch=0,wordMode='none',wordPack='unknown',browserConsent=null,localFailed=false,reference=null,learner=null,stream=null,recorder=null,timer=null,urls={},busy=false,starting=false,epoch=0,cancelWorker=null,recordedBlob=null,activeContext=null;
const W=window.CopeakWordAlignment,C=window.SpeechRecognition||window.webkitSpeechRecognition;
const status=s=>$('status').textContent=s;function controls(){const recording=!!recorder||starting,settling=!!finishingWords;$('demoButton').disabled=busy||recording||settling;$('record').disabled=busy||settling||starting||(!!recorder&&recorder.state!=='recording');const on=recorder?.state==='recording';$('record').classList.toggle('recording-now',!!on);$('record').setAttribute('aria-pressed',String(!!on));$('recordLabel').textContent=on?'■ Finish Reading':busy||settling?'分析中…':starting?'マイク準備中…':learner?'↻ Try Again':'▶ Start Reading';$('recordSub').textContent=on?'もう一度押して終了':'録音開始';$('stop').disabled=!recorder||recorder.state!=='recording';$('compare').disabled=busy||recording||!reference||!learner;$('prepareReference').disabled=busy||recording||!reference;$('reference').disabled=busy||recording;$('learner').disabled=busy||recording;$('replay').disabled=busy||recording||!learner;for(const id of ['prev','next','sentenceSelect','focusMode','customOpen','standardBack'])$(id).disabled=busy||recording||settling;window.CopeakProsodyToolbar?.sync();}
function clearAudio(kind){const id=kind==='reference'?'refAudio':'learnAudio',audio=$(id);audio.pause();audio.removeAttribute('src');audio.load();audio.hidden=true;if(urls[id])URL.revokeObjectURL(urls[id]);delete urls[id];if(kind==='reference'){reference=null;window.CopeakLive?.setReference(null);}else{learner=null;recordedBlob=null;}$('result').hidden=true;controls();}
function setAudio(kind,blob,recorded=false){clearAudio(kind);const id=kind==='reference'?'refAudio':'learnAudio',audio=$(id);if(!blob.size||blob.size>MAX_BYTES){status('12MB以下の音声を使用してください。');return;}urls[id]=URL.createObjectURL(blob);audio.src=urls[id];audio.hidden=false;if(kind==='reference')reference=blob;else{learner=blob;recordedBlob=recorded?blob:null;}controls();status(kind==='learner'?'録音・音声の準備ができました。Replay で確認できます。':'モデル音声を読み込みました。');}
for(const id of ['reference','learner'])$(id).onchange=()=>{const f=$(id).files[0];if(f){if(id==='learner')window.CopeakLive?.clearResearchLatest();setAudio(id,f);}};
function abortWords(){wordEpoch++;for(const s of [wordSession,finishingWords])if(s)try{s.abort()}catch{}wordSession=finishingWords=null;}
function cleanup(){if(wordSession){const session=wordSession;finishingWords=session;wordSession=null;session.finish();}window.CopeakLive?.stop();clearTimeout(timer);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;recorder=null;starting=false;controls();}
function cancelRecording(){window.CopeakLive?.cancelGame();epoch++;abortWords();window.CopeakLive?.setWordResult(null,'録音開始時に音声認識を自動準備');if(recorder){const old=recorder;old.ondataavailable=old.onstop=old.onerror=null;if(old.state!=='inactive')try{old.stop()}catch{}}cleanup();}
function clearAll(){cancelRecording();window.CopeakLive?.reset();if(cancelWorker)cancelWorker();if(activeContext)activeContext.close().catch(()=>{});clearAudio('reference');clearAudio('learner');$('reference').value='';$('learner').value='';$('metrics').replaceChildren();$('summary').textContent='';const c=$('chart');c.getContext('2d')?.clearRect(0,0,c.width,c.height);status('音声と分析結果を消去しました。');}
$('detailsOpen').onclick=()=>{window.CopeakLive?.stopDemo();$('detailsDialog').showModal();window.CopeakLive?.refresh();};$('detailsClose').onclick=()=>$('detailsDialog').close();$('clear').onclick=clearAll;window.CopeakLabReset=clearAll;$('replay').onclick=()=>{window.CopeakLive?.muteGame();window.CopeakLive?.stopDemo();const a=$('learnAudio');if(learner){a.currentTime=0;a.play().catch(()=>status('再生できません。'));}};
$('record').onclick=async()=>{if(recorder?.state==='recording'){recorder.stop();controls();return;}if(starting||recorder||busy||finishingWords)return;window.CopeakLive?.stopDemo();window.CopeakLive?.armGame();abortWords();const token=++epoch;starting=true;controls();try{
if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('HTTPS対応のブラウザで録音するか、音声ファイルを選択してください。');
$('refAudio').pause();$('learnAudio').pause();
status('音声認識を準備中…');wordMode=await prepareWords(token);if(token!==epoch||document.hidden){if(token===epoch)cleanup();return;}
const acquired=await navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},echoCancellation:{ideal:true},noiseSuppression:{ideal:true},autoGainControl:{ideal:true}}});
if(token!==epoch||document.hidden){acquired.getTracks().forEach(t=>t.stop());if(token===epoch){window.CopeakLive?.cancelGame();cleanup();}return;}
stream=acquired;clearAudio('learner');for(const track of stream.getAudioTracks())track.addEventListener('ended',()=>{if(token===epoch&&recorder){cancelRecording();status('マイク接続が終了しました。もう一度録音を開始してください。');}},{once:true});const rec=new MediaRecorder(stream);recorder=rec;const chunks=[];let bytes=0,overflow=false;
rec.ondataavailable=e=>{if(token!==epoch)return;if(e.data.size){bytes+=e.data.size;if(bytes>MAX_BYTES){overflow=true;if(rec.state==='recording')rec.stop();return;}chunks.push(e.data);}};
rec.onerror=()=>{if(token!==epoch)return;cancelRecording();status('録音に失敗しました。');};
rec.onstop=()=>{if(token!==epoch)return;const blob=new Blob(chunks,{type:rec.mimeType||chunks[0]?.type||'audio/webm'});window.CopeakLive?.setRefining(true);cleanup();if(overflow){window.CopeakLive?.setRefining(false);window.CopeakLive?.cancelGame();status('録音サイズが上限を超えました。');return;}if(blob.size){setAudio('learner',blob,true);void refineRecording(blob,token);}else{window.CopeakLive?.setRefining(false);window.CopeakLive?.cancelGame();status('録音データがありません。');}};
const ready=window.CopeakLive?.begin(stream);rec.start(500);startWords(stream,token);starting=false;controls();status('録音中');Promise.resolve(ready).then(ok=>{if(token===epoch&&recorder===rec&&!ok)status('録音中。ライブ表示が利用できないため終了後に解析します。');});timer=setTimeout(()=>{if(recorder===rec&&rec.state==='recording')rec.stop()},59000);
}catch(e){if(token===epoch){abortWords();window.CopeakLive?.cancelGame();cleanup();status(e.message||'録音を開始できません。');}}};
$('stop').onclick=()=>{if(recorder?.state==='recording'){recorder.stop();controls();}};
// First choice: on-device recognition, including automatic language pack installation.
// Browser recognition can send audio to the browser/OS provider: never start it without explicit consent.
function bounded(p,ms,fallback){return new Promise(resolve=>{const t=setTimeout(()=>resolve(fallback),ms);Promise.resolve(p).then(v=>{clearTimeout(t);resolve(v);},()=>{clearTimeout(t);resolve(fallback);});});}
async function prepareWords(token){
 if(typeof C!=='function')return 'none';
 if(W.supported(C)&&!localFailed){
  wordPack=await bounded(W.availability(C),2200,'unavailable');
  if(token!==epoch||document.hidden)return 'none';
  if(wordPack==='downloadable'){
   status('英語認識を自動準備中…');
   const installed=await bounded(W.install(C),15000,false);
   if(token!==epoch||document.hidden)return 'none';
   if(installed)wordPack=await bounded(W.availability(C),2200,'unavailable');
  }
  if(token!==epoch||document.hidden)return 'none';
  if(wordPack==='available')return 'local';
 }
 if(token!==epoch||document.hidden)return 'none';
 if(browserConsent===null)browserConsent=window.confirm('この端末では端末内専用の英語認識を利用できないため、ブラウザ標準の音声認識を使用します。文字起こしのため、音声がブラウザ・OS提供元のサービスに送信される場合があります。Copeakのサーバーには録音や文字起こしを送信しません。利用しますか？\n\nキャンセルすると音響練習のみになります。');
 return W.chooseMode(C,localFailed?'unavailable':wordPack,browserConsent);
}
function startWords(s,token){
 abortWords();const id=++wordEpoch,words=window.CopeakLive?.getWords()||[],mode=wordMode;
 window.CopeakLive?.setWordResult(null,'音声認識を自動準備');
 if(mode==='none'){window.CopeakLive?.setWordResult({...W.align(words,''),state:'unavailable',error:browserConsent===false?'consent-declined':'unsupported'},'音声認識を利用できません');return;}
 try{let ended=false;const session=W.session(C,s.getAudioTracks()[0],words,result=>{
  if(id!==wordEpoch||token!==epoch||document.hidden)return;
  window.CopeakLive?.setWordResult(result);
  if(['finished','unavailable','cancelled'].includes(result.state)){
   if(mode==='local'&&result.state==='unavailable'&&['start-failed','language-not-supported','service-not-allowed','audio-capture'].includes(result.error))localFailed=true;
   ended=true;wordSession=finishingWords=null;controls();
  }
 },{mode,consent:browserConsent===true});if(!ended)wordSession=session;
 }catch{if(mode==='local')localFailed=true;window.CopeakLive?.setWordResult({...W.align(words,''),state:'unavailable',error:'start-failed',source:mode},'音声認識を開始できませんでした');}
}
function metadata(blob){return new Promise((resolve,reject)=>{const audio=document.createElement('audio'),url=URL.createObjectURL(blob);let done=false;const finish=(err,d)=>{if(done)return;done=true;clearTimeout(timeout);audio.onloadedmetadata=audio.onerror=null;audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);err?reject(err):resolve(d);};const timeout=setTimeout(()=>finish(Error('音声の情報を確認できませんでした。')),8000);audio.preload='metadata';audio.onloadedmetadata=()=>{const d=audio.duration;if(!Number.isFinite(d)||d<.5||d>60)finish(Error('長さを確認できる0.5〜60秒の音声を使用してください。'));else finish(null,d);};audio.onerror=()=>finish(Error('対応していない音声形式です。'));audio.src=url;});}
function analyzeWorker(pcm,sampleRate,mode='compare'){return new Promise((resolve,reject)=>{let w;try{w=new Worker('./copeak-prosody-worker.js?v=15-8');}catch{reject(Error('音声解析用Workerを起動できません。'));return;}let settled=false;const finish=(err,result)=>{if(settled)return;settled=true;clearTimeout(timeout);w.terminate();cancelWorker=null;err?reject(err):resolve(result);};const timeout=setTimeout(()=>finish(Error('解析時間の上限に達しました。短い音声でお試しください。')),15000);cancelWorker=()=>finish(Error('解析を中止しました。'));w.onmessage=({data})=>data?.ok?finish(null,data.result):finish(Error(data?.error||'解析できません。'));w.onerror=()=>finish(Error('音声解析Workerでエラーが発生しました。'));w.onmessageerror=()=>finish(Error('解析データが不正です。'));try{w.postMessage({pcm,sampleRate,mode},[pcm.buffer]);}catch{finish(Error('音声データの転送に失敗しました。'));}});}
async function decode(ctx,blob,token,mode='compare'){if(!blob||!blob.size||blob.size>MAX_BYTES)throw Error('ファイルサイズが上限を超えています。');if(blob!==recordedBlob)await metadata(blob);if(token!==epoch)throw Error('解析を中止しました。');const bytes=await blob.arrayBuffer();if(token!==epoch||document.hidden)throw Error('解析を中止しました。');let a;try{a=await ctx.decodeAudioData(bytes);}catch{throw Error('このブラウザで録音形式を読み込めません。');}if(token!==epoch)throw Error('解析を中止しました。');if(!Number.isFinite(a.duration)||!Number.isInteger(a.sampleRate)||a.sampleRate<8000||a.duration>60||a.duration<.5||a.numberOfChannels<1||a.numberOfChannels>2||a.sampleRate>96000||a.length>5760000)throw Error('0.5〜60秒、モノラルまたはステレオの音声を使用してください。');const pcm=new Float32Array(a.length);for(let k=0;k<a.numberOfChannels;k++){const channel=a.getChannelData(k);for(let i=0;i<pcm.length;i++)pcm[i]+=channel[i]/a.numberOfChannels;}window.CopeakProsody.normalizeDecoded(pcm);
// Keep a bounded copy only for short recorded speech; transferred buffers are detached.
const backup=mode==='live'&&a.duration<=12?pcm.slice():null;
try{return await analyzeWorker(pcm,a.sampleRate,mode);}catch(e){
 if(!backup||token!==epoch||document.hidden)throw e;
 const E=window.CopeakProsody,size=Math.ceil(a.sampleRate*.05),hop=Math.round(a.sampleRate*.025),frames=[];
 for(let i=0;i+size<=backup.length;i+=hop){
  if(token!==epoch||document.hidden)throw Error('解析を中止しました。');
  const w=backup.subarray(i,i+size),p=E.liveFrame(w,a.sampleRate);
  frames.push({t:(i+size/2)/a.sampleRate,hz:p?.hz??null,confidence:p?.confidence??null,db:E.frameEnergy(w,a.sampleRate)});
  if(frames.length%6===0)await new Promise(resolve=>setTimeout(resolve,0));
 }
 return frames;
}}
async function refineRecording(blob,token){if(busy||token!==epoch)return;busy=true;controls();window.CopeakLive?.setRefining(true);let ctx;try{await new Promise(resolve=>setTimeout(resolve,0));if(token!==epoch||document.hidden)throw Error('解析を中止しました。');const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('音声解析非対応');ctx=new Audio();activeContext=ctx;const result=await decode(ctx,blob,token,'live');if(token===epoch){const accepted=window.CopeakLive?.replaceFrames(result);status(accepted?'分析完了':'録音再解析の検出不足：ライブ測定を表示します。');}}catch(e){if(token===epoch)status('再解析不可：'+(e?.message||'不明なエラー')+' ライブ測定を表示します。');}finally{if(ctx)try{await ctx.close()}catch{}if(activeContext===ctx)activeContext=null;if(token===epoch){window.CopeakLive?.setRefining(false);window.CopeakLive?.completeGame();}busy=false;controls();}}
$('prepareReference').onclick=async()=>{if(busy||recorder||starting||!reference)return;busy=true;const token=++epoch;controls();$('refAudio').pause();$('learnAudio').pause();status('モデル音声を解析しています…');let ctx;try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('音声解析非対応');ctx=new Audio();activeContext=ctx;const a=await decode(ctx,reference,token);if(token!==epoch)return;if(!a.ok)throw Error(a.reasons.join(' ／ '));window.CopeakLive?.setReference(a);status('モデル音声のラインを表示しました。音読開始位置・速度の差に注意してください。');}catch(e){if(token===epoch)status('モデル音声を解析できません：'+e.message);}finally{if(ctx)try{await ctx.close()}catch{}if(activeContext===ctx)activeContext=null;busy=false;controls();}};
function draw(r){const canvas=$('chart'),w=canvas.clientWidth,h=240,dpr=Math.min(devicePixelRatio||1,2);canvas.width=w*dpr;canvas.height=h*dpr;const c=canvas.getContext('2d');c.scale(dpr,dpr);const pad=30,all=[...r.referenceContour,...r.learnerContour],m=Math.max(6,...all.map(Math.abs));const y=v=>h/2-v/m*(h/2-pad),x=i=>pad+i*(w-2*pad)/63;c.font='11px system-ui';c.strokeStyle='#d4ddea';c.fillStyle='#53677c';for(let j=-2;j<=2;j++){const v=j*m/2;c.beginPath();c.moveTo(pad,y(v));c.lineTo(w-8,y(v));c.stroke();c.fillText(v.toFixed(0),3,y(v)+4);}for(const [arr,color] of [[r.referenceContour,'#295ac7'],[r.learnerContour,'#007f73']]){c.strokeStyle=color;c.lineWidth=2.5;c.beginPath();arr.forEach((v,i)=>i?c.lineTo(x(i),y(v)):c.moveTo(x(i),y(v)));c.stroke();}}
$('compare').onclick=async()=>{if(busy||!reference||!learner)return;busy=true;const token=++epoch;controls();$('refAudio').pause();$('learnAudio').pause();$('result').hidden=true;status('端末内で音声を解析しています…');let ctx;try{await new Promise(r=>setTimeout(r,40));const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('このブラウザは音声解析に対応していません。');if(token!==epoch)return;ctx=new Audio();activeContext=ctx;const a=await decode(ctx,reference,token);if(token!==epoch)return;window.CopeakLive?.setReference(a);const b=await decode(ctx,learner,token);if(token!==epoch)return;const r=window.CopeakProsody.compare(a,b);if(!r.ok)throw Error(r.reasons.join(' ／ '));const metrics=$('metrics');metrics.replaceChildren();for(const [label,value] of [['抑揚パターン一致度',r.pitchContourSimilarity+'%'],['抑揚幅（自分 / お手本）',r.learnerRangeSt+' / '+r.referenceRangeSt+' st'],['発声区間の長さ比',r.durationRatio+' 倍'],['無音区間（自分 / お手本）',r.learnerPauses+' / '+r.referencePauses],['無音時間（自分 / お手本）',r.learnerPauseSeconds+' / '+r.referencePauseSeconds+' 秒']]){const m=document.createElement('div');m.className='metric';const title=document.createElement('small'),v=document.createElement('strong');title.textContent=label;v.textContent=value;m.append(title,v);metrics.append(m);}$('summary').textContent='基準の声の高さ：お手本 '+a.baseHz+' Hz ／ 自分 '+b.baseHz+' Hz。各話者の中央値で正規化しています。';$('result').hidden=false;draw(r);status('分析完了（実験的な音響指標）。');}catch(e){if(token===epoch)status('分析できません：'+(e.message||'不明なエラー'));}finally{if(ctx)try{await ctx.close()}catch{}if(activeContext===ctx)activeContext=null;busy=false;controls();}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)return;window.CopeakLive?.stopDemo();window.CopeakLive?.muteGame();$('refAudio').pause();$('learnAudio').pause();if(recorder||starting||busy||finishingWords){clearAll();status('画面が非表示になったため録音・解析を中止しました。');}else{abortWords();}});window.addEventListener('pagehide',()=>{clearAll();window.CopeakLive?.purgeSession();});controls();
})();

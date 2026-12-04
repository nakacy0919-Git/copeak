/* Copeak standalone personal Drive integration — backup, non-destructive restore and cross-device import.
 * No Supabase calls. Classroom and identity data are excluded by design.
 * OAuth client is deliberately not borrowed from another application.
 */
(function(){
'use strict';
if(window.top!==window)return;
const scope='https://www.googleapis.com/auth/drive.appdata';
const endpoint='https://www.googleapis.com/drive/v3';
const clientId=()=>document.querySelector('meta[name="copeak-google-client-id"]')?.content?.trim()||'';
let token='',expires=0,account='',accountKey='',busy=false,dialog,restoreDialog,restoreSelection=false;
const prefKey='copeak-drive-auto-v2',deviceKey='copeak-drive-device-v2';
let pref={},lastHash='',lastSaved='',lastStatus='',audioContext,pausedUntil=0,expiryTimer=0,connectionNoticeUntil=0;
function connected(){return !!token&&!!accountKey&&Date.now()<expires;}
let manualAuthorized=false;
const manualOwnerDigest='5ed582743869a1a7684d3c63dcaebfe3850eb910841a99f11cdf5a69fcadcdc0';
function manualRange(lesson){
 if(!personal(lesson))return null;
 if(lesson.folderId==='__samples__')return [400,700];
 const name=String(lesson.title||'')+' '+String(lesson.sourceId||'');
 if(lesson.folderId==='__copeak_famous_people__'&&/(?:大谷[\s　]*翔平|(?:shohei[\s_-]*)?ohtani|國弘[\s　]*正雄|国弘[\s　]*正雄|kunihiro)/i.test(name))return [200,400];
 return null;
}
function targetCount(lesson){
 const range=manualRange(lesson);if(!range)return null;
 const key='copeak-demo-count-v1|'+String(lesson.sourceId||lesson.title||'')+'|'+String(lesson.lang||'en-US');
 let h=2166136261;for(let i=0;i<key.length;i++){h=Math.imul(h^key.charCodeAt(i),16777619)}
 return range[0]+((h>>>0)%(range[1]-range[0]+1));
}
function validManualRecord(r,owner){
 if(!owner||!object(r)||r.kind!=='manual-reading-count'||r.version!==1||r.owner!==owner||!Number.isInteger(r.count)||r.count<0||r.count>700||!Number.isInteger(r.recordedAt)||r.recordedAt<=0)return null;
 return {kind:'manual-reading-count',version:1,owner:r.owner,count:r.count,recordedAt:r.recordedAt};
}
function manualRecord(lesson,owner=pref.accountKey){return personal(lesson)?validManualRecord(lesson.manualReadingHistory,owner):null}
function actualCount(lesson){return Array.isArray(lesson?.history)?lesson.history.length:0}
function manualAddition(lesson){return manualRecord(lesson)?.count||0}
function displayCount(lesson){return actualCount(lesson)+manualAddition(lesson)}
function chooseManualRecord(a,b){
 if(!a)return b;if(!b)return a;
 return a.recordedAt<b.recordedAt?a:b.recordedAt<a.recordedAt?b:a.count<=b.count?a:b;
}
// The owner's reported weekly routine is a summary, not a set of dated measurements.
function reportedPlan(lessons){
 if(!(manualAuthorized&&connected())&&!lessons.some(l=>manualAddition(l)>0))return null;
 return {start:'2026-06-01',through:'2026-12-04',daysPerWeek:6,accuracyGoal:85,estimateWpm:100};
}
window.CopeakReadingCounts=Object.freeze({displayCount,manualAddition,reportedPlan});
async function initializeManualHistory(){
 if(!manualAuthorized||!connected())return 0;
 const owner=accountKey;
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('CopeakDB');
  request.onupgradeneeded=()=>request.transaction.abort();
  request.onerror=()=>reject(Error('音読記録を開けません'));
  request.onsuccess=()=>{
   const db=request.result;let tx,n=0;
   try{
    tx=db.transaction('CustomLessons','readwrite');const store=tx.objectStore('CustomLessons');const req=store.getAll();
    req.onsuccess=()=>{try{if(!connected()||accountKey!==owner||!manualAuthorized){tx.abort();return}
     for(const row of req.result){const target=targetCount(row);if(target===null||manualRecord(row,owner))continue;
      const record={kind:'manual-reading-count',version:1,owner,count:Math.max(0,target-actualCount(row)),recordedAt:Date.now()};
      store.put({...row,manualReadingHistory:record});n++;
     }
    }catch(_){tx.abort()}};
    tx.oncomplete=()=>{db.close();resolve(n)};tx.onabort=()=>{db.close();reject(Error('音読回数の手動追加に失敗しました'))};
   }catch(e){db.close();reject(e)}
  };
 });
}
let lastPull=0,remoteSeen=new Map(),remoteIssues=new Map(),cloudFileCount=0,lastSync='',syncIssue='';
let diag={local:0,unfiled:0,other:0,received:0,saved:0,historyLocal:0,historyReceived:0,historySaved:0,phase:'接続待ち'};
function phase(label){diag.phase=label;setStatus(label)}
function deviceLabel(){const ua=navigator.userAgent||'';if(/iPhone|iPod/i.test(ua))return 'iPhone';if(/iPad/i.test(ua)||(/Mac/i.test(navigator.platform||'')&&navigator.maxTouchPoints>1))return 'iPad';if(/Android/i.test(ua))return 'Android';if(/Windows/i.test(ua))return 'Windows PC';if(/Mac/i.test(ua))return 'Mac';return 'ブラウザ';}
function currentBackupName(){return 'copeak-personal-latest-v2-'+deviceId()+'.json'}
try{pref=JSON.parse(localStorage.getItem(prefKey)||'{}')||{}}catch(_){}
function savePref(){try{localStorage.setItem(prefKey,JSON.stringify(pref))}catch(_){}}
function activeAuto(){return !!accountKey&&pref.accountKey===accountKey&&pref.auto===true}
function audioEnabled(){return !!accountKey&&pref.accountKey===accountKey&&pref.audio===true}
function deviceId(){let d=localStorage.getItem(deviceKey);if(!d||!/^[a-f0-9-]{36}$/.test(d)){d=crypto.randomUUID();localStorage.setItem(deviceKey,d)}return d}
async function digest(data){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));return Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join('')}
function unlockAudio(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audioContext=audioContext||new C();if(audioContext.state==='suspended')audioContext.resume().catch(()=>{})}catch(_){}}
function successSound(){try{if(!audioContext||audioContext.state!=='running')return;const t=audioContext.currentTime;[523.25,659.25,783.99,1046.5].forEach((hz,i)=>{const o=audioContext.createOscillator(),g=audioContext.createGain(),at=t+i*.105;o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.09,at+.035);g.gain.exponentialRampToValueAtTime(.001,at+.42);o.connect(g);g.connect(audioContext.destination);o.start(at);o.stop(at+.44)})}catch(_){}}
function celebrate(count,folders,automatic,kind='saved'){
 const old=$('cpDriveCelebration');if(old)old.remove();
 const wrap=el('div');wrap.id='cpDriveCelebration';wrap.setAttribute('role','status');wrap.setAttribute('aria-live','polite');
 Object.assign(wrap.style,{position:'fixed',inset:'0',zIndex:'2147483647',display:'grid',placeItems:'center',pointerEvents:'none',background:'rgba(7,25,48,.18)'});
 const panel=el('div');Object.assign(panel.style,{position:'relative',overflow:'hidden',width:'min(360px,88vw)',padding:'30px 22px',textAlign:'center',color:'#123b55',background:'linear-gradient(145deg,#fff,#e3fff5)',border:'2px solid #8ae6c1',borderRadius:'25px',boxShadow:'0 20px 75px #1db88e66'});
 const mark=el('div','✓');Object.assign(mark.style,{width:'72px',height:'72px',lineHeight:'72px',margin:'0 auto 12px',borderRadius:'50%',background:'linear-gradient(140deg,#12b981,#4f9fed)',color:'white',fontSize:'44px',fontWeight:'900',boxShadow:'0 0 30px #4bd5a888'});
 const title=el('div',kind==='connected'?'Google Drive 接続完了！':kind==='restored'?'Google Drive 復元完了！':kind==='synced'?'Google Drive 同期完了！':'Google Drive 保存完了！');Object.assign(title.style,{fontSize:'23px',fontWeight:'900'});
 const detail=el('div',kind==='connected'?'自動保存が有効になりました':(kind==='synced'?'新規教材はフォルダ未設定へ':kind==='restored'?'取り込み・更新':automatic?'自動保存':'手動保存')+' · 教材 '+count+'件 · フォルダ '+folders+'件');detail.style.marginTop='8px';
 panel.append(mark,title,detail);wrap.append(panel);(dialog?.open?dialog:document.body).append(wrap);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&panel.animate){
 panel.animate([{transform:'scale(.68)',opacity:0},{transform:'scale(1.08)',opacity:1,offset:.55},{transform:'scale(1)',opacity:1}],{duration:530,easing:'cubic-bezier(.2,.8,.2,1)'});
 mark.animate([{transform:'rotate(-25deg) scale(.4)'},{transform:'rotate(8deg) scale(1.18)'},{transform:'rotate(0) scale(1)'}],{duration:720});
 for(let i=0;i<24;i++){const dot=el('span');const a=i*Math.PI/12,dist=100+(i%3)*25;Object.assign(dot.style,{position:'absolute',left:'50%',top:'45%',width:'8px',height:'13px',borderRadius:'3px',background:['#4285f4','#34a853','#fbbc05','#ea4335'][i%4]});panel.append(dot);dot.animate([{transform:'translate(0,0) rotate(0)',opacity:1},{transform:'translate('+Math.cos(a)*dist+'px,'+Math.sin(a)*dist+'px) rotate(260deg)',opacity:0}],{duration:950+i%4*100,fill:'forwards'})}
 }
 successSound();setTimeout(()=>wrap.remove(),1900);
}

const $=(id)=>document.getElementById(id);
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;return n};
function setStatus(msg){lastStatus=msg;if($('cpDriveStatus'))$('cpDriveStatus').textContent=msg;update();}
function update(){
 const valid=connected(),known=!!pref.accountKey;
 const state=valid?'connected':known?'paused':'idle';
 const warning=valid&&!!syncIssue;
 const label=valid?'Google Drive 接続済み・自動同期ON':known?'Google Drive 再接続が必要':'Google Drive 未接続';
 const sub=valid?(lastSync?'最終同期：'+lastSync:lastSaved?'最終保存：'+lastSaved:'同期の準備中'):known?'自動保存は停止中':'個人データを自動保存';
 const gear=document.querySelector('.cp-settings');
 if(gear){
  let badge=gear.querySelector('.cp-drive-indicator');
  if(!badge){badge=el('span');badge.className='cp-drive-indicator';badge.setAttribute('aria-hidden','true');gear.style.position='relative';Object.assign(badge.style,{position:'absolute',right:'-3px',top:'-3px',width:'18px',height:'18px',display:'grid',placeItems:'center',fontSize:'12px',lineHeight:'1',fontWeight:'900',borderRadius:'50%',border:'2px solid white',color:'#fff',boxShadow:'0 2px 7px #12354b55',pointerEvents:'none'});gear.append(badge)}
  badge.style.display=state==='idle'?'none':'grid';badge.textContent=valid&&!warning?'✓':'!';badge.style.background=valid&&!warning?'#16a34a':'#c58a18';gear.title='個人設定 · '+label;
 }
 const menu=document.querySelector('[data-cp-action="personal-drive"]');if(menu){menu.textContent=valid?(warning?'🟠 Google Drive 同期を確認':'🟢 Google Drive 接続済み'):known?'🟠 Google Drive 再接続':'☁ Google Drive 連携';menu.title=label+' · '+sub;menu.dataset.driveState=state;}
 if($('cpDriveState')){$('cpDriveState').textContent=valid?'● 接続済み':known?'● 再接続が必要':'○ 未接続';$('cpDriveState').style.color=valid?'#14804a':known?'#a36c12':'#6b8095';}
 if($('cpDriveAccount')){$('cpDriveAccount').textContent=valid?account:'';$('cpDriveAccount').hidden=!valid}
 if($('cpDriveDescription'))$('cpDriveDescription').textContent=valid?'他端末の新規教材は「フォルダ未設定」に追加し、既存教材のフォルダはそのままに自動同期します。':'接続すると、同じGoogleアカウントの端末間で個人教材・添付音声・学習記録を自動同期します。新規取得教材は「フォルダ未設定」に追加されます。Classroomは対象外です。';
 if($('cpDriveCloudInfo')){$('cpDriveCloudInfo').hidden=!valid;$('cpDriveCloudInfo').textContent=valid?('この端末の個人教材：'+diag.local+'件（フォルダ未設定 '+diag.unfiled+'件）\nDriveバックアップ：'+cloudFileCount+'件 / 他端末：'+diag.other+'件\n今回の受信：'+diag.received+'件 / 送信確認：'+diag.saved+'件\n音読履歴：端末 '+diag.historyLocal+'回 / 今回受信 '+diag.historyReceived+'回 / 送信確認 '+diag.historySaved+'回\n処理：'+diag.phase+(lastSync?'\n最終同期：'+lastSync:'')+(syncIssue?'\n'+syncIssue:'')):'';}
 if($('cpDriveConnect')){$('cpDriveConnect').hidden=valid;$('cpDriveConnect').style.display=valid?'none':'block';$('cpDriveConnect').disabled=busy||!clientId();$('cpDriveConnect').textContent=known?'Google Drive に再接続':'Google アカウントで接続';}
 if($('cpDriveBackup')){$('cpDriveBackup').hidden=!valid;$('cpDriveBackup').style.display=valid?'block':'none';$('cpDriveBackup').disabled=busy||!valid}
 if($('cpDriveRestore')){$('cpDriveRestore').hidden=!valid;$('cpDriveRestore').style.display=valid?'block':'none';$('cpDriveRestore').disabled=busy||!valid;}
 if($('cpDriveDisconnect')){$('cpDriveDisconnect').hidden=!known&&!valid;$('cpDriveDisconnect').style.display=known||valid?'inline-block':'none';$('cpDriveDisconnect').disabled=busy}
}
function loadGIS(){
 if(window.google?.accounts?.oauth2)return Promise.resolve();
 return new Promise((resolve,reject)=>{const s=el('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=resolve;s.onerror=()=>reject(Error('Google認証ライブラリの読み込みに失敗しました。'));document.head.append(s)});
}
let gis;
async function api(url,opts={}){
 if(!token||Date.now()>=expires)throw Error('Googleに再接続してください。');
 const res=await fetch(url,{...opts,headers:{...opts.headers,Authorization:'Bearer '+token},credentials:'omit',cache:'no-store'});
 if(!res.ok){if(res.status===401){token='';expires=0;account='';accountKey=''}let reason='';try{const e=await res.json();reason=String(e.error?.errors?.[0]?.reason||e.error?.status||'').replace(/[^a-zA-Z0-9_ -]/g,'').slice(0,80)}catch(_){}throw Error('Drive API '+res.status+(reason?' / '+reason:''))}
 try{return await res.json()}catch(_){throw Error('DriveからJSONを読み取れませんでした。')}
}
function getRows(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('CopeakDB');
  request.onupgradeneeded=()=>request.transaction.abort();
  request.onerror=()=>reject(Error('教材データベースがまだ利用できません。'));
  request.onsuccess=()=>{const d=request.result;try{const tx=d.transaction('CustomLessons','readonly');const req=tx.objectStore('CustomLessons').getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('教材の取得に失敗しました。'));tx.oncomplete=()=>d.close();tx.onabort=()=>{d.close();reject(Error('教材の取得が中断されました。'))}}catch(e){d.close();reject(e)}};
 });
}
const personal=(r)=>r&&typeof r==='object'&&!r.classroomSource&&!r.classroomAssignmentId&&!r.classroomStudentId&&!r.classroomCredentialId&&!r.classroomOrigin&&r.folderId!=='__copeak_classroom__'&&!r.formUrl&&!r.isQuest;
const materialKeys=['id','title','eng','jpn','lang','langName','type','dialogue','scoreExclusions','focusRanges','thumbnail','memoImage','folderId','createdAt','lastPracticed','writingEssay','cefr','sourceId'];
const historyKeys=['date','mode','score','wpm','comp','readingPerformanceVersion','scoredLanguage','durationSeconds','timestamp'];
// classroomPractice is also present on ordinary, personal reading logs.
// Only the actual Classroom delivery journal identifies a submitted result here;
// the parent lesson is separately screened by personal().
const personalHistory=h=>object(h)&&!h.classroomSync&&!h.classroomAssignmentId&&!h.classroomStudentId&&!h.classroomCredentialId&&!h.classroomSource&&!h.classroomOrigin;
function measurement(h){const m=h?.wpmMeasurement;if(!object(m)||m.version!==1)return null;const {rawWords,scoredWords,referenceWords,elapsedMinutes}=m;if(![rawWords,scoredWords,referenceWords].every(n=>Number.isInteger(n)&&n>0)||scoredWords>rawWords||!Number.isFinite(elapsedMinutes)||elapsedMinutes<=0)return null;return {version:1,rawWords,scoredWords,referenceWords,elapsedMinutes}}
function exportHistory(h){const out=pick(h,historyKeys);const m=measurement(h);if(m)out.wpmMeasurement=m;return out}
const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.prototype.hasOwnProperty.call(o,k)).map(k=>[k,o[k]]));
function encodeBlob(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({dataUrl:reader.result,type:blob.type,size:blob.size});reader.onerror=()=>reject(Error('音声を読み込めません。'));reader.readAsDataURL(blob)})}
function storageArray(key){try{const val=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(val)?val:[]}catch{return []}}
async function snapshot(core=false){
 const rows=(await getRows()).filter(personal);
 const includeAudio=!core&&audioEnabled();
 diag.local=rows.filter(r=>!r.copeakLibrary&&!r.isPreset).length;diag.unfiled=rows.filter(r=>!r.copeakLibrary&&!r.isPreset&&!r.folderId).length;
 const lessons=[];
 diag.historyLocal=0;
 for(const r of rows){
  const history=(Array.isArray(r.history)?r.history:[]).filter(personalHistory).map(exportHistory);
  diag.historyLocal+=history.length;
  if(r.copeakLibrary||r.isPreset){
   const manual=manualAuthorized?manualRecord(r,accountKey):null;
   if(history.length||manual)lessons.push({...pick(r,['id','sourceId','title','lang','folderId','createdAt','lastPracticed']),presetReference:true,history,...(manual?{manualReadingHistory:manual}:{})});
   continue;
  }
  const data=pick(r,materialKeys);data.history=history;
  const manual=manualAuthorized?manualRecord(r,accountKey):null;if(manual)data.manualReadingHistory=manual;
  if(core){delete data.thumbnail;delete data.memoImage;}
  if(includeAudio&&r.audioBlob instanceof Blob)data.audio=await encodeBlob(r.audioBlob);
  lessons.push(data);
 }
 const folders=storageArray('copeak_library_folders').filter(f=>f&&!f.system&&typeof f.id==='string'&&f.id!=='__copeak_classroom__'&&f.id!=='__samples__'&&typeof f.name==='string').map(f=>pick(f,['id','name']));
 return {format:'copeak-personal-backup',version:1,createdAt:new Date().toISOString(),lessons,folders,writingCompleted:storageArray('copeak-writing-cycle-article-completed-v2').filter(x=>typeof x==='string')};
}
function connect(){
 if(busy||!clientId()||connected())return;
 unlockAudio();
 if(!window.google?.accounts?.oauth2){setStatus('Google認証の準備中です。もう一度接続ボタンを押してください。');return;}
 busy=true;setStatus('Googleアカウントを選択してください。');
 try{
 const c=window.google.accounts.oauth2.initTokenClient({client_id:clientId(),scope,include_granted_scopes:false,callback:async r=>{
  try{
   if(r.error||!r.access_token)throw Error('Googleの許可を取得できませんでした。');
   if(!window.google.accounts.oauth2.hasGrantedAllScopes(r,scope))throw Error('アプリ専用Drive領域のアクセス許可が必要です。');
   token=r.access_token;expires=Date.now()+Math.max(0,Number(r.expires_in||0)-30)*1000;
   const info=await api(endpoint+'/about?fields=user(displayName,emailAddress,permissionId)');
   account=info.user?.emailAddress||info.user?.displayName||'選択したGoogleアカウント';
   if(!info.user?.permissionId)throw Error('Googleアカウントの識別情報を確認できません。');
   accountKey=await digest(info.user.permissionId);
   manualAuthorized=!!info.user?.emailAddress&&(await digest('copeak-demo-v1:'+String(info.user.emailAddress).trim().toLowerCase()))===manualOwnerDigest;
   lastHash='';lastSaved='';lastPull=0;remoteSeen=new Map();remoteIssues=new Map();cloudFileCount=0;lastSync='';syncIssue='';
   pref={accountKey,auto:true,audio:true};savePref();
   pausedUntil=0;
   setStatus('接続済み。他端末のデータを確認します。');
   clearTimeout(expiryTimer);expiryTimer=setTimeout(()=>{tick();refreshPersonalLibrary()},Math.max(0,expires-Date.now())+50);
   if(dialog?.open)dialog.close();
   connectionNoticeUntil=Date.now()+2000;
   celebrate(0,0,false,'connected');
   setTimeout(()=>{if(connected()&&activeAuto())void backup(true)},2100);
  }catch(e){token='';expires=0;account='';accountKey='';setStatus(e.message)}finally{busy=false;update()}
 },error_callback:()=>{busy=false;setStatus('Google認証を完了できませんでした。ポップアップと承認済みサイトを確認してください。')}});
 c.requestAccessToken({prompt:'select_account'});
 }catch(e){busy=false;setStatus('Google認証を開始できません。設定を確認してください。')}
}
async function backup(automatic=false){
 if(navigator.locks?.request){try{return await navigator.locks.request('copeak-personal-drive-v2',automatic?{ifAvailable:true}:{},lock=>lock?performBackup(automatic):undefined)}catch(e){syncIssue='同期ロック：'+e.message;setStatus(syncIssue);return}}
 return performBackup(automatic);
}
async function performBackup(automatic=false){
 if(restoreSelection)return;
 if(automatic&&(!activeAuto()||Date.now()<Math.max(pausedUntil,connectionNoticeUntil)||!navigator.onLine||document.visibilityState==='hidden'))return;
 if(busy||!connected())return;
 if(!automatic)unlockAudio();
 busy=true;update();
 try{
 diag={...diag,received:0,saved:0,historyReceived:0,historySaved:0};phase('端末の教材を確認中…');
 const before=await getRows();diag.local=before.filter(r=>personal(r)&&!r.copeakLibrary&&!r.isPreset).length;diag.unfiled=before.filter(r=>personal(r)&&!r.copeakLibrary&&!r.isPreset&&!r.folderId).length;
 const remote=await pullRemote(!automatic);
 if(manualAuthorized){const count=await initializeManualHistory();if(count){lastHash='';refreshPersonalLibrary();}}
 diag.received=remote.added;diag.historyReceived=remote.history;phase('送信用の教材を準備中…');
 let data;try{data=await snapshot()}catch(e){if(!connected())throw e;await saveCoreBackup(await snapshot(true),currentBackupName(),await listBackups(),e.message);return;}
 const stable={...data};delete stable.createdAt;
 const hash=await digest(JSON.stringify(stable));
 if(automatic&&hash===lastHash&&!remote.checked){diag.saved=data.lessons.length;diag.historySaved=data.lessons.reduce((n,r)=>n+(r.history?.length||0),0);finishSync(remote,data,false);return;}
 phase('Google Driveへ保存中…');
 const name=currentBackupName();
 const ownList=await listBackups();const ownFiles=ownList.filter(f=>f.name===name);
 const existing=ownFiles[0];
 if(!data.lessons.length&&!data.folders.length&&!data.writingCompleted.length){setStatus((existing?'端末に保存対象がないため、Driveの既存データを保持しました。':'端末に保存対象がありません。')+(syncIssue?' '+syncIssue:''));return}
 if(existing?.appProperties?.sha256===hash){lastHash=hash;diag.saved=data.lessons.length;diag.historySaved=data.lessons.reduce((n,r)=>n+(r.history?.length||0),0);finishSync(remote,data,false);return}
 try{await uploadSnapshot(data,name,existing,hash)}catch(e){
  if(!connected())throw e;
  await saveCoreBackup(await snapshot(true),name,ownList,e.message);
  return;
 }
 lastHash=hash;lastSaved=new Date().toLocaleString();pausedUntil=0;diag.saved=data.lessons.length;diag.historySaved=data.lessons.reduce((n,r)=>n+(r.history?.length||0),0);
 if(!existing)cloudFileCount=Math.max(1,cloudFileCount+1);
 finishSync(remote,data,true);
 }catch(e){pausedUntil=Date.now()+60000;syncIssue=diag.phase+' / '+e.message;setStatus('未保存：'+syncIssue+'。端末のデータは保持しています。')}finally{busy=false;update()}
}

const FOLDER_KEY='copeak_library_folders',WRITING_KEY='copeak-writing-cycle-article-completed-v2';
const BACKUP_NAME=/^copeak-personal-(?:latest-v2-[a-f0-9-]{36}(?:-core)?|backup-v1-[0-9TZ-]+)\.json$/;
const FOLDER_ID=/^folder_[a-zA-Z0-9_-]{1,120}$/;
const MAX_RESTORE_BYTES=100*1024*1024;
async function uploadSnapshot(data,name,existing,hash){
 const metadata={name,mimeType:'application/json',appProperties:{sha256:hash,device:deviceLabel()},...(!existing?{parents:['appDataFolder']}: {})};
 const body=JSON.stringify(data);
 const boundary='cp_'+crypto.randomUUID();
 const payload=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify(metadata),'\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n',body,'\r\n--'+boundary+'--\r\n'],{type:'multipart/related; boundary='+boundary});
 const base='https://www.googleapis.com/upload/drive/v3/files'+(existing?'/'+encodeURIComponent(existing.id):'');
 const method=existing?'PATCH':'POST';
 let saved;
 if(payload.size<=5*1024*1024){saved=await api(base+'?uploadType=multipart&fields=id,name,appProperties',{method,headers:{'Content-Type':'multipart/related; boundary='+boundary},body:payload})}
 else{
 const media=new Blob([body],{type:'application/json'});
 const init=await fetch(base+'?uploadType=resumable&fields=id,name,appProperties',{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':'application/json','X-Upload-Content-Length':String(media.size)},body:JSON.stringify(metadata),credentials:'omit'});
 const loc=init.headers.get('Location');if(!init.ok||!loc||new URL(loc).origin!=='https://www.googleapis.com')throw Error('大容量アップロードを開始できません（'+init.status+' / '+(loc?'URL確認':'Location取得不可')+'）。');
 const result=await fetch(loc,{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:media,credentials:'omit'});
 if(!result.ok)throw Error('大容量アップロードに失敗しました（'+result.status+'）。');saved=await result.json();
 }
 if(!saved.id||saved.appProperties?.sha256!==hash)throw Error('Driveの保存結果を確認できませんでした。');

 return saved;
}
async function saveCoreBackup(data,fullName,files,reason){
 if(!data.lessons.length&&!data.folders.length&&!data.writingCompleted.length)throw Error(reason);
 const name=fullName.replace(/\.json$/,'-core.json');
 const stable={...data};delete stable.createdAt;const hash=await digest(JSON.stringify(stable));
 const existing=files.find(f=>f.name===name);
 phase('音声・画像を除いた教材を安全に保存中…');
 if(existing?.appProperties?.sha256!==hash){await uploadSnapshot(data,name,existing,hash);if(!existing)cloudFileCount++}
 diag.saved=data.lessons.length;diag.historySaved=data.lessons.reduce((n,r)=>n+(r.history?.length||0),0);pausedUntil=Date.now()+60000;
 syncIssue='教材本文は保存済み。音声・画像の完全保存は未確認：'+reason;diag.phase='本文保存完了・添付は再試行';
 setStatus(syncIssue);
}
function object(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
function cleanText(v,max=200000){
 if(v==null)return '';
 if(typeof v!=='string'||v.length>max||/[<>]/.test(v))throw Error('バックアップ内に対応していない文字列が含まれています。');
 return v;
}
function cleanImage(v){
 if(v==null||v==='')return null;
 if(typeof v!=='string'||v.length>20*1024*1024)throw Error('画像形式が無効です。');
 if(/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=\r\n]+$/.test(v))return v;
 if(/^(?:\.\/|\/)?[a-zA-Z0-9_/-]+(?:\.[a-zA-Z0-9_-]+)*\.(?:png|jpe?g|webp|gif)$/i.test(v)&&!v.includes('..')&&!v.startsWith('//'))return v;
 throw Error('対応していない画像形式があります。安全のため復元を停止しました。');
}
function cleanHistory(raw){
 if(!Array.isArray(raw)||raw.length>100000)throw Error('学習履歴の形式が無効です。');
 return raw.filter(personalHistory).map(h=>{
  const out={};
  for(const k of historyKeys){const v=h[k];if(v==null){if(v===null)out[k]=null;continue}if(typeof v==='number'&&Number.isFinite(v))out[k]=v;else if(typeof v==='string')out[k]=cleanText(v,200);else continue;}
  const m=measurement(h);if(m)out.wpmMeasurement=m;
  return out;
 });
}
function cleanAudio(v){
 if(v==null)return null;
 if(!object(v)||typeof v.dataUrl!=='string'||v.dataUrl.length>MAX_RESTORE_BYTES)throw Error('音声形式が無効です。');
 const m=/^data:((?:audio|video)\/[a-zA-Z0-9.+-]+(?:;\s*codecs\s*=\s*"?[a-zA-Z0-9.,+ -]+"?)?|application\/octet-stream|);base64,([a-zA-Z0-9+/=\r\n]+)$/i.exec(v.dataUrl);
 if(!m)throw Error('対応していない添付音声形式です。');
 const binary=atob(m[2]);if(typeof v.size==='number'&&binary.length!==v.size)throw Error('添付音声のサイズが一致しません。');
 const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return new Blob([bytes],{type:m[1]||'application/octet-stream'});
}
function validateBackup(raw){
 if(!object(raw)||raw.format!=='copeak-personal-backup'||raw.version!==1||!Array.isArray(raw.lessons)||!Array.isArray(raw.folders)||!Array.isArray(raw.writingCompleted)||raw.lessons.length>20000||raw.folders.length>5000||raw.writingCompleted.length>20000)throw Error('Copeakバックアップの形式が無効です。');
 const warnings=[];const safe=(label,fn,fallback)=>{try{return fn()}catch(e){warnings.push(label+'：'+e.message);return fallback}};
 const folders=raw.folders.filter(f=>object(f)&&!f.system&&typeof f.id==='string'&&FOLDER_ID.test(f.id)).map(f=>({id:f.id,name:safe('フォルダ名',()=>cleanText(f.name,200),'')})).filter(f=>f.name.trim());
 let skipped=0;
 const lessons=[];
 for(const r of raw.lessons){
  if(!personal(r)){skipped++;continue}
  try{
  if(!object(r))throw Error('教材の形式が無効です。');
  const base={title:cleanText(r.title,1000),lang:cleanText(r.lang||'en-US',40),history:safe('学習履歴',()=>cleanHistory(r.history||[]),[]),createdAt:Number.isFinite(r.createdAt)?r.createdAt:Date.now(),lastPracticed:Number.isFinite(r.lastPracticed)?r.lastPracticed:0,folderId:typeof r.folderId==='string'?r.folderId:null};
  if(!/^[a-zA-Z0-9-]+$/.test(base.lang)||!base.title.trim())throw Error('教材のタイトルまたは言語が無効です。');
  if(r.sourceId!=null)base.sourceId=cleanText(r.sourceId,300);
  const manual=manualAuthorized?validManualRecord(r.manualReadingHistory,accountKey):null;if(manual)base.manualReadingHistory=manual;
  if(r.presetReference===true){lessons.push({...base,presetReference:true});continue;}
  const item={...base,eng:cleanText(r.eng),jpn:cleanText(r.jpn),langName:cleanText(r.langName||base.lang,150),type:r.type==='dialogue'?'dialogue':'standard',formUrl:null,thumbnail:safe('表紙画像',()=>cleanImage(r.thumbnail),null),memoImage:safe('メモ画像',()=>cleanImage(r.memoImage),null),audioBlob:safe('添付音声',()=>cleanAudio(r.audio),null),scoreExclusions:[],focusRanges:[],dialogue:[]};
  if(Array.isArray(r.scoreExclusions))item.scoreExclusions=safe('採点除外',()=>r.scoreExclusions.slice(0,20).map(v=>cleanText(v,300)),[]);
  if(Array.isArray(r.dialogue))item.dialogue=r.dialogue.map(v=>({speaker:cleanText(v?.speaker,100),text:cleanText(v?.text,200000)}));
  if(Array.isArray(r.focusRanges))item.focusRanges=r.focusRanges.filter(v=>Array.isArray(v)&&v.length<=8&&v.every(Number.isFinite)).map(v=>v.slice());
  if(r.cefr!=null)item.cefr=cleanText(r.cefr,30);
  if(object(r.writingEssay)&&Array.isArray(r.writingEssay.paragraphs)){
   const p=r.writingEssay;
   item.writingEssay={version:1,sourceId:cleanText(p.sourceId,300),article:cleanText(p.article,40),paragraphs:p.paragraphs.map(q=>({section:cleanText(q?.section,200),start:Number.isFinite(q?.start)?q.start:0,end:Number.isFinite(q?.end)?q.end:0,text:cleanText(q?.text),ja:cleanText(q?.ja)}))};
  }
  if(!item.eng.trim()&&!item.dialogue.length){skipped++;continue}
  lessons.push(item);
  }catch(e){skipped++;warnings.push('教材形式：'+e.message)}
 }
 const writingCompleted=raw.writingCompleted.filter(x=>typeof x==='string'&&x.length<=300&&!/[<>]/.test(x));
 return {folders,lessons,writingCompleted,skipped,warnings};
}
function historyKey(h){
 return JSON.stringify(historyKeys.map(k=>h?.[k]??null));
}
function combineHistory(current,incoming){
 const result=Array.isArray(current)?current.slice():[],seen=new Map();
 result.forEach((h,i)=>{if(personalHistory(h))seen.set(historyKey(h),i)});
 let added=0,updated=0;
 for(const h of incoming.filter(personalHistory)){
  const key=historyKey(h),i=seen.get(key);
  if(i===undefined){seen.set(key,result.length);result.push(h);added++}
  else if(!measurement(result[i])&&measurement(h)){result[i]={...result[i],wpmMeasurement:measurement(h)};updated++}
 }
 if(added)result.sort((a,b)=>{const time=h=>Number(h?.timestamp)||Date.parse(h?.date||'')||0;return time(a)-time(b)});
 return {history:result,added,updated};
}
function contentKey(r,folder){
 return JSON.stringify([r.title||'',r.eng||'',r.jpn||'',r.lang||'en-US',r.type||'standard',folder||null,(r.dialogue||[]).map(v=>[v?.speaker||'',v?.text||'']),r.writingEssay?.sourceId||'',r.writingEssay?.article||'',r.cefr||'']);
}
function planRestore(rows,currentFolders,incoming,makeFolderId){
 const folders=currentFolders.slice(),map=new Map(),writes=[],available=rows.slice();
 let folderCount=0,added=0,merged=0,historyCount=0,skipped=incoming.skipped||0,audioKept=0;
 for(const f of incoming.folders){
  if(map.has(f.id))continue;
  let match=folders.find(x=>x.id===f.id&&!x.system&&x.name===f.name);
  if(!match&&incoming.autoMerge)match=folders.find(x=>!x.system&&FOLDER_ID.test(x.id||'')&&x.name===f.name);
  if(!match&&folders.some(x=>x.id===f.id)){
   match=folders.find(x=>!x.system&&x.name===f.name&&String(x.id).startsWith('folder_restore_'));
   if(!match){match={id:makeFolderId(),name:f.name};folders.push(match);folderCount++}
  }else if(!match){match={...f};folders.push(match);folderCount++}
  map.set(f.id,match.id);
 }
 for(const item of incoming.lessons){
  // Automatically received materials always start in the existing Unfiled collection.
  // Manual recovery retains folder structure; existing local placement is never moved.
  const targetFolder=incoming.autoMerge?null:(map.get(item.folderId)||null);
  const preset=available.filter(x=>personal(x)&&(x.copeakLibrary||x.isPreset)&&(item.sourceId?x.sourceId===item.sourceId:(x.title===item.title&&(x.lang||'en-US')===item.lang&&(item.presetReference||x.eng===item.eng))));
  let existing=preset.length===1?preset[0]:null;
  if(item.presetReference&&!existing){skipped++;continue}
  if(!existing&&!item.presetReference){
   const key=contentKey(item,incoming.autoMerge?null:targetFolder);
   existing=available.find(x=>personal(x)&&!x.copeakLibrary&&!x.isPreset&&contentKey(x,incoming.autoMerge?null:x.folderId)===key&&(!item.thumbnail||!x.thumbnail||item.thumbnail===x.thumbnail)&&(!item.memoImage||!x.memoImage||item.memoImage===x.memoImage));
  }
  if(existing){
   const logs=combineHistory(existing.history,item.history);let next={...existing,history:logs.history};let changed=logs.added>0||logs.updated>0;
   const localManual=manualRecord(existing,accountKey),remoteManual=manualAuthorized?validManualRecord(item.manualReadingHistory,accountKey):null;
   const selectedManual=chooseManualRecord(localManual,remoteManual);if(selectedManual&&JSON.stringify(selectedManual)!==JSON.stringify(localManual)){next.manualReadingHistory=selectedManual;changed=true;}
   if(!existing.copeakLibrary&&!existing.isPreset){
    for(const k of ['thumbnail','memoImage','audioBlob','writingEssay'])if(!next[k]&&item[k]){next[k]=item[k];changed=true;}
    if(existing.audioBlob&&item.audioBlob)audioKept++;
   }
   if(item.lastPracticed>(next.lastPracticed||0)){next.lastPracticed=item.lastPracticed;changed=true}
   if(changed){const idx=available.indexOf(existing);available[idx]=next;const prior=writes.findIndex(w=>w.row===existing);if(prior>=0)writes[prior]={...writes[prior],row:next};else writes.push({mode:'put',row:next});merged++;historyCount+=logs.added}
   continue;
  }
  const row={...item,folderId:targetFolder,history:combineHistory([],item.history).history};
  delete row.sourceId;delete row.presetReference;delete row.id;
  if(!manualAuthorized||!validManualRecord(row.manualReadingHistory,accountKey))delete row.manualReadingHistory;
  available.push(row);writes.push({mode:'add',row});added++;historyCount+=row.history.length;
 }
 return {folders,writes,folderCount,added,merged,historyCount,skipped,audioKept};
}
async function listBackups(){
 let files=[],page='',pages=0;
 do{
  const q=new URLSearchParams({spaces:'appDataFolder',fields:'nextPageToken,files(id,name,modifiedTime,size,appProperties)',pageSize:'100'});
  if(page)q.set('pageToken',page);
  const result=await api(endpoint+'/files?'+q);files.push(...(result.files||[]).filter(f=>typeof f.id==='string'&&BACKUP_NAME.test(f.name||'')));page=result.nextPageToken||'';
  if(++pages>20||files.length>1000)throw Error('バックアップが多すぎます。');
 }while(page);
 return files.sort((a,b)=>String(b.modifiedTime||'').localeCompare(String(a.modifiedTime||'')));
}
async function readBackup(file){
 if(Number(file.size)>MAX_RESTORE_BYTES)throw Error('この端末で復元できる上限（100MB）を超えています。');
 const raw=await api(endpoint+'/files/'+encodeURIComponent(file.id)+'?alt=media');
 if(file.appProperties?.sha256){const stable={...raw};delete stable.createdAt;if(await digest(JSON.stringify(stable))!==file.appProperties.sha256)throw Error('バックアップの整合性を確認できませんでした。')}
 return validateBackup(raw);
}
function commitRestore(incoming){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('CopeakDB');
  request.onupgradeneeded=()=>request.transaction.abort();
  request.onerror=()=>reject(Error('教材データベースが利用できません。'));
  request.onsuccess=()=>{
   const database=request.result;let tx,plan,previousFolders=null,previousWriting=null,nextFolders=null,nextWriting=null,problem=null;
   try{
    tx=database.transaction('CustomLessons','readwrite');
    const store=tx.objectStore('CustomLessons'),req=store.getAll();
    req.onsuccess=()=>{
     try{
      previousFolders=localStorage.getItem(FOLDER_KEY);previousWriting=localStorage.getItem(WRITING_KEY);
      const parse=(value)=>{const v=JSON.parse(value||'[]');if(!Array.isArray(v))throw Error('端末の保存形式が無効です。');return v};
      plan=planRestore(req.result,parse(previousFolders),incoming,()=> 'folder_restore_'+crypto.randomUUID());
      nextFolders=JSON.stringify(plan.folders);const existingWriting=parse(previousWriting);nextWriting=JSON.stringify([...new Set([...existingWriting,...incoming.writingCompleted])]);plan.writingCount=JSON.parse(nextWriting).length-existingWriting.length;
      for(const w of plan.writes){if(w.mode==='add')store.add(w.row);else store.put(w.row)}
      localStorage.setItem(FOLDER_KEY,nextFolders);localStorage.setItem(WRITING_KEY,nextWriting);
     }catch(e){problem=e;try{tx.abort()}catch(_){}}
    };
    tx.oncomplete=()=>{database.close();resolve(plan)};
    tx.onabort=()=>{try{if(nextFolders!==null&&localStorage.getItem(FOLDER_KEY)===nextFolders){if(previousFolders===null)localStorage.removeItem(FOLDER_KEY);else localStorage.setItem(FOLDER_KEY,previousFolders)}if(nextWriting!==null&&localStorage.getItem(WRITING_KEY)===nextWriting){if(previousWriting===null)localStorage.removeItem(WRITING_KEY);else localStorage.setItem(WRITING_KEY,previousWriting)}}catch(_){}database.close();reject(problem||Error('復元を完了できませんでした。端末の空き容量を確認してください。'))};
   }catch(e){database.close();reject(e)}
  };
 });
}

function revisionKey(file){return String(file.appProperties?.sha256||file.modifiedTime||'')+'|'+String(file.size||'')}
function selectRemote(files,own){
 const other=files.filter(f=>f.name!==own&&f.name!==own.replace(/\.json$/,'-core.json'));
 const latest=other.filter(f=>f.name.startsWith('copeak-personal-latest-v2-'));
 return latest.length?latest:other.slice(0,1);
}
function refreshPersonalLibrary(){
 try{window.CopeakWritingCycle?.reloadProgress?.();if(typeof loadSavedLessons==='function')loadSavedLessons();window.CopeakReaderV2?.refresh?.();window.CopeakHomePages?.refresh?.();window.dispatchEvent(new Event('copeak-storage-ready'))}catch(_){}
}
async function pullRemote(force=false){
 const result={added:0,merged:0,folders:0,writing:0,history:0,checked:false};
 if(!force&&Date.now()-lastPull<25000)return result;
 phase('Driveのバックアップ一覧を取得中…');
 const files=await listBackups();cloudFileCount=files.length;result.checked=true;
 const errors=[];
 const targets=selectRemote(files,currentBackupName());diag.other=new Set(targets.map(f=>f.name.replace(/-core\.json$/,'.json'))).size;
 const ids=new Set(targets.map(f=>f.id));for(const id of remoteIssues.keys())if(!ids.has(id))remoteIssues.delete(id);
 for(const f of targets){
  if(f.name.endsWith('-core.json')){const full=targets.find(x=>x.name===f.name.replace(/-core\.json$/,'.json'));if(!full||String(full.modifiedTime||'')<String(f.modifiedTime||''))errors.push('他端末の音声・画像は未保存の可能性があります（本文は同期対象）');}
  const rev=revisionKey(f);
  if(remoteSeen.get(f.id)===rev)continue;
  const issue=remoteIssues.get(f.id);if(!force&&issue?.rev===rev&&Date.now()-issue.at<300000){errors.push(issue.message);continue;}
  if(!connected())throw Error('Googleに再接続してください。');
  try{
   phase('他端末の教材を受信中…');const incoming=await readBackup(f);incoming.autoMerge=true;
   phase('受信教材をフォルダ未設定へ追加中…');const p=await commitRestore(incoming);
   result.added+=p.added;result.merged+=p.merged;result.folders+=p.folderCount;result.writing+=p.writingCount;result.history+=p.historyCount;
   if(p.skipped||incoming.warnings?.length){const message='未対応・対象外の教材 '+p.skipped+'件'+(incoming.warnings?.length?' / 一部項目 '+incoming.warnings.length+'件：'+incoming.warnings[0]:'');errors.push(message);remoteIssues.set(f.id,{rev,at:Date.now(),message});}else{remoteSeen.set(f.id,rev);remoteIssues.delete(f.id);}
  }catch(e){if(!connected())throw e;const message='一部のバックアップを取得できません：'+e.message;errors.push(message);remoteIssues.set(f.id,{rev,at:Date.now(),message});}
 }
 lastPull=Date.now();syncIssue=errors.length?errors[0]+(errors.length>1?'（他 '+(errors.length-1)+'件）':''):'';
 if(result.added||result.merged||result.folders||result.writing){lastHash='';refreshPersonalLibrary();}
 return result;
}
function finishSync(remote,data,uploaded){
 const changed=remote.added||remote.merged||remote.folders||remote.writing;
 if(syncIssue){diag.phase='一部同期';setStatus('一部同期できません：'+syncIssue+'。端末のデータは保持しています。');return;}
 diag.phase=diag.other?'同期確認完了':'この端末の保存を確認（他端末のバックアップなし）';
 if(remote.checked||uploaded||changed)lastSync=new Date().toLocaleString();
 setStatus((diag.other?'同期済み：':'この端末のみ保存済み：')+'教材 '+data.lessons.length+'件・フォルダ '+data.folders.length+'件'+(changed?'（フォルダ未設定に '+remote.added+'件追加・音読履歴 '+remote.history+'回追加）':'')+(lastSync?' · '+lastSync:''));
 if(changed||uploaded)celebrate(data.lessons.length,data.folders.length,true,diag.other?'synced':'saved');
}

function openRestore(){
 if(busy||!connected()||restoreSelection)return;
 unlockAudio();restoreSelection=true;busy=true;update();
 if(dialog?.open)dialog.close();
 const d=el('dialog');restoreDialog=d;d.setAttribute('aria-label','Google Driveから復元');
 Object.assign(d.style,{background:'#fff',color:'#183b56',padding:'24px',border:'1px solid #dbe7f3',borderRadius:'24px',width:'min(440px,calc(100vw - 32px))',maxHeight:'85dvh',overflow:'auto',boxShadow:'0 20px 70px #0b274b44'});
 const title=el('h2','Google Driveから復元');title.style.fontWeight='800';title.style.fontSize='20px';
 const info=el('p','保存日時を選択してください。今の教材は削除せず、内容が同じ教材の学習履歴を統合します。');info.style.fontSize='14px';info.style.margin='10px 0';
 const status=el('p','保存データを確認中…');status.setAttribute('role','status');status.style.fontSize='13px';status.style.margin='8px 0';
 const select=el('select');select.setAttribute('aria-label','復元するバックアップ');Object.assign(select.style,{width:'100%',padding:'10px',border:'1px solid #cadbea',borderRadius:'10px',margin:'8px 0',display:'none'});
 const go=el('button','復元する');go.type='button';Object.assign(go.style,{display:'none',width:'100%',padding:'12px',borderRadius:'12px',background:'#2575d8',color:'#fff',fontWeight:'700',marginTop:'8px'});
 const close=el('button','閉じる');close.type='button';Object.assign(close.style,{display:'block',width:'100%',padding:'10px',marginTop:'8px',color:'#526d85'});
 close.onclick=()=>{if(!busy)d.close()};
 d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 d.addEventListener('close',()=>{restoreSelection=false;restoreDialog=null;d.remove();update()});
 d.append(title,info,status,select,go,close);document.body.append(d);d.showModal();
 let files=[];
 (async()=>{try{
  files=await listBackups();if(!files.length){status.textContent='保存済みバックアップはありません。';return}
  files.forEach((f,i)=>{const o=el('option');o.value=String(i);const own=f.name===currentBackupName()||f.name===currentBackupName().replace(/\.json$/,'-core.json');o.textContent=(i===0?'最新 · ':'')+new Date(f.modifiedTime||0).toLocaleString()+(own?' · この端末':' · '+(f.appProperties?.device||'他端末・旧バックアップ'))+(f.name.endsWith('-core.json')?' · 本文のみ':'')+' · '+Math.max(1,Math.round(Number(f.size||0)/1024))+' KB';select.append(o)});
  select.style.display='block';go.style.display='block';status.textContent=files.length+'件のバックアップが見つかりました。';
 }catch(e){status.textContent=e.message}finally{busy=false;update()}})();
 go.onclick=async()=>{
  if(busy||!connected())return;
  const file=files[Number(select.value)];if(!file)return;
  if(!confirm('選んだバックアップをこの端末に取り込みます。今ある教材・Classroomのデータは削除しません。よろしいですか？'))return;
  busy=true;go.disabled=true;close.disabled=true;select.disabled=true;update();status.textContent='バックアップを読み込んでいます…';
  try{
   const incoming=await readBackup(file);
   status.textContent='端末の教材・学習履歴に統合しています…';
   const apply=()=>commitRestore(incoming);
   const result=navigator.locks?.request?await navigator.locks.request('copeak-personal-drive-v2',apply):await apply();
   lastHash='';pausedUntil=0;
   try{window.CopeakWritingCycle?.reloadProgress?.();if(typeof loadSavedLessons==='function')loadSavedLessons();window.CopeakReaderV2?.refresh?.();window.dispatchEvent(new Event('copeak-storage-ready'))}catch(_){}
   const summary=(incoming.warnings?.length?'一部項目を除いて復元：':'復元完了：')+'新規教材 '+result.added+'件、既存教材更新 '+result.merged+'件、学習履歴 '+result.historyCount+'件、新規フォルダ '+result.folderCount+'件、Writing Cycle '+result.writingCount+'件。'+(result.skipped?'未対応・対象外 '+result.skipped+'件。':'')+(result.audioKept?'同一教材の既存音声 '+result.audioKept+'件を優先しました。':'')+(incoming.warnings?.length?' 一部項目 '+incoming.warnings.length+'件：'+incoming.warnings[0]:'');
   setStatus(summary);status.textContent=summary;go.style.display='none';select.style.display='none';
   // Close the top-layer dialog before showing the viewport-centered celebration.
   busy=false;connectionNoticeUntil=Date.now()+2200;d.close();celebrate(result.added+result.merged,result.folderCount,false,'restored');
   if(result.skipped||result.audioKept||incoming.warnings?.length){setTimeout(()=>{if(typeof showMsg==='function')showMsg(summary);else{open()}},2000)}
   setTimeout(()=>{if(connected())void backup(true)},2300);
  }catch(e){status.textContent='復元できませんでした：'+e.message;setStatus(status.textContent)}finally{busy=false;go.disabled=false;close.disabled=false;select.disabled=false;update()}
 };
}

function disconnect(){
 if(busy)return;
 clearTimeout(expiryTimer);manualAuthorized=false;token='';expires=0;account='';accountKey='';pref={};savePref();lastHash='';lastSaved='';lastPull=0;remoteSeen.clear();remoteIssues.clear();lastSync='';syncIssue='';cloudFileCount=0;
 setStatus('このブラウザの接続を解除しました。Driveの保存済みファイルは削除していません。');refreshPersonalLibrary();
}
function open(){
 if(dialog?.open)return;
 if(!dialog){
 dialog=el('dialog');dialog.id='cpPersonalDriveDialog';dialog.setAttribute('aria-labelledby','cpDriveHeading');
 Object.assign(dialog.style,{border:'1px solid #dbe7f3',borderRadius:'24px',padding:'24px',width:'min(390px,calc(100vw - 32px))',maxHeight:'85dvh',overflow:'auto',color:'#183b56',background:'#fff',boxShadow:'0 20px 70px #0b274b44',zIndex:'2147483646',boxSizing:'border-box'});
 const head=el('div');Object.assign(head.style,{display:'flex',alignItems:'center',gap:'11px',marginBottom:'14px'});
 const logo=el('span');logo.innerHTML='<svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true"><path fill="#0F9D58" d="M16 4h15L10 41 2 28z"/><path fill="#F4B400" d="M16 4h15l15 25H31z"/><path fill="#4285F4" d="M10 41l7-13h29l-8 13z"/></svg>';
 const h=el('h2','Google Drive 連携');h.id='cpDriveHeading';Object.assign(h.style,{fontSize:'20px',fontWeight:'800',flex:'1',margin:'0'});
 const close=el('button','×');close.type='button';close.setAttribute('aria-label','閉じる');Object.assign(close.style,{fontSize:'26px',lineHeight:'1',color:'#64748b',padding:'4px 8px',border:'0',background:'transparent',cursor:'pointer'});close.onclick=()=>dialog.close();
 head.append(logo,h,close);
 const state=el('div');state.id='cpDriveState';Object.assign(state.style,{fontWeight:'800',fontSize:'14px',margin:'0 0 5px'});
 const who=el('p');who.id='cpDriveAccount';Object.assign(who.style,{fontSize:'12px',color:'#64748b',overflowWrap:'anywhere',marginBottom:'9px'});
 const desc=el('p');desc.id='cpDriveDescription';Object.assign(desc.style,{fontSize:'14px',lineHeight:'1.7',margin:'0 0 12px'});
 const status=el('p');status.id='cpDriveStatus';status.setAttribute('role','status');Object.assign(status.style,{fontSize:'12px',lineHeight:'1.5',color:'#526d85',margin:'0 0 10px',overflowWrap:'anywhere'});
 const note=el('p','他端末でも同じGoogleアカウントで接続してください。再読み込み・認証期限切れ後は再接続が必要です。削除・編集の完全同期ではありません。');Object.assign(note.style,{fontSize:'11px',lineHeight:'1.5',color:'#71859b',margin:'12px 0 0'});
 const cloud=el('p');cloud.id='cpDriveCloudInfo';Object.assign(cloud.style,{fontSize:'12px',whiteSpace:'pre-line',color:'#526d85',margin:'0 0 12px'});
 dialog.append(head,state,who,desc,cloud,status);
 const button=(id,label,fn)=>{const btn=el('button',label);btn.type='button';btn.id=id;Object.assign(btn.style,{display:'block',width:'100%',padding:'12px',border:'0',borderRadius:'12px',background:'linear-gradient(120deg,#2575d8,#349fa4)',color:'#fff',fontWeight:'750',fontSize:'14px',cursor:'pointer',textAlign:'center'});btn.addEventListener('click',fn);dialog.append(btn)};
 button('cpDriveConnect','Google アカウントで接続',connect);
 button('cpDriveBackup','今すぐ同期する',()=>backup(false));
 button('cpDriveRestore','Driveから復元する',openRestore);Object.assign($('cpDriveRestore')?.style||dialog.querySelector('#cpDriveRestore').style,{marginTop:'8px',background:'#edf6ff',color:'#255b9a',border:'1px solid #c9dff5'});
 // Keep a secondary, accessible way to opt out; no prominent extra action button.
 const optout=el('button','連携を解除');optout.id='cpDriveDisconnect';optout.type='button';Object.assign(optout.style,{border:'0',background:'transparent',color:'#75869a',textDecoration:'underline',fontSize:'11px',padding:'8px 0 0',cursor:'pointer'});optout.onclick=()=>{if(confirm('自動保存を停止して、このブラウザのGoogle Drive接続を解除しますか？ 保存済みデータは削除されません。')){disconnect();dialog.close()}};
 dialog.append(note,optout);document.body.append(dialog);
 }
 dialog.showModal();
 setStatus(clientId()?(connected()?(lastStatus||'接続済み'):(pref.accountKey?'Google Driveに再接続してください。':'')):'Google OAuthの設定が必要です。');
 if(clientId()){gis=gis||loadGIS().catch(e=>{gis=null;setStatus(e.message)});}
}
function tick(){
 if(pref.auto&&!connected()){if(!busy)setStatus('自動保存は一時停止中。Googleへ再接続してください。');return}
 if(activeAuto())void backup(true);
}
setInterval(tick,30000);
window.addEventListener('online',tick);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tick()});
document.addEventListener('DOMContentLoaded',()=>setTimeout(update,500));
window.addEventListener('pageshow',update);
let debounce;
function changed(){
 if(!activeAuto()||!token||Date.now()>=expires)return;
 clearTimeout(debounce);debounce=setTimeout(()=>{void backup(true)},1800);
}
window.addEventListener('storage',e=>{if(e.key==='copeak_library_folders'||e.key==='copeak-writing-cycle-article-completed-v2')changed()});
window.CopeakPersonalDrive={open,changed,update};
})();

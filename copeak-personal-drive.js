/* Copeak standalone personal Drive integration — initial backup-only implementation.
 * No Supabase calls. Classroom and identity data are excluded by design.
 * OAuth client is deliberately not borrowed from another application.
 */
(function(){
'use strict';
if(window.top!==window)return;
const scope='https://www.googleapis.com/auth/drive.appdata';
const endpoint='https://www.googleapis.com/drive/v3';
const clientId=()=>document.querySelector('meta[name="copeak-google-client-id"]')?.content?.trim()||'';
let token='',expires=0,account='',accountKey='',busy=false,dialog;
const prefKey='copeak-drive-auto-v2',deviceKey='copeak-drive-device-v2';
let pref={},lastHash='',lastSaved='',lastStatus='',audioContext,pausedUntil=0;
try{pref=JSON.parse(localStorage.getItem(prefKey)||'{}')||{}}catch(_){}
function savePref(){try{localStorage.setItem(prefKey,JSON.stringify(pref))}catch(_){}}
function activeAuto(){return !!accountKey&&pref.accountKey===accountKey&&pref.auto===true}
function audioEnabled(){return !!accountKey&&pref.accountKey===accountKey&&pref.audio===true}
function deviceId(){let d=localStorage.getItem(deviceKey);if(!d||!/^[a-f0-9-]{36}$/.test(d)){d=crypto.randomUUID();localStorage.setItem(deviceKey,d)}return d}
async function digest(data){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));return Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join('')}
function unlockAudio(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audioContext=audioContext||new C();if(audioContext.state==='suspended')audioContext.resume().catch(()=>{})}catch(_){}}
function successSound(){try{if(!audioContext||audioContext.state!=='running')return;const t=audioContext.currentTime;[523.25,659.25,783.99,1046.5].forEach((hz,i)=>{const o=audioContext.createOscillator(),g=audioContext.createGain(),at=t+i*.105;o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.09,at+.035);g.gain.exponentialRampToValueAtTime(.001,at+.42);o.connect(g);g.connect(audioContext.destination);o.start(at);o.stop(at+.44)})}catch(_){}}
function celebrate(count,folders,automatic){
 const old=$('cpDriveCelebration');if(old)old.remove();
 const wrap=el('div');wrap.id='cpDriveCelebration';wrap.setAttribute('role','status');wrap.setAttribute('aria-live','polite');
 Object.assign(wrap.style,{position:'fixed',inset:'0',zIndex:'2147483647',display:'grid',placeItems:'center',pointerEvents:'none',background:'rgba(7,25,48,.18)'});
 const panel=el('div');Object.assign(panel.style,{position:'relative',overflow:'hidden',width:'min(360px,88vw)',padding:'30px 22px',textAlign:'center',color:'#123b55',background:'linear-gradient(145deg,#fff,#e3fff5)',border:'2px solid #8ae6c1',borderRadius:'25px',boxShadow:'0 20px 75px #1db88e66'});
 const mark=el('div','✓');Object.assign(mark.style,{width:'72px',height:'72px',lineHeight:'72px',margin:'0 auto 12px',borderRadius:'50%',background:'linear-gradient(140deg,#12b981,#4f9fed)',color:'white',fontSize:'44px',fontWeight:'900',boxShadow:'0 0 30px #4bd5a888'});
 const title=el('div','Google Drive 保存完了！');Object.assign(title.style,{fontSize:'23px',fontWeight:'900'});
 const detail=el('div',(automatic?'自動保存':'手動保存')+' · 教材 '+count+'件 · フォルダ '+folders+'件');detail.style.marginTop='8px';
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
 const valid=!!token&&Date.now()<expires;
 if($('cpDriveConnect'))$('cpDriveConnect').disabled=busy||!clientId();
 if($('cpDriveBackup'))$('cpDriveBackup').disabled=busy||!valid;
 if($('cpDriveDisconnect'))$('cpDriveDisconnect').disabled=busy||(!valid&&!pref.auto);
 if($('cpDriveAuto')){$('cpDriveAuto').checked=activeAuto()||(!accountKey&&pref.auto===true);$('cpDriveAuto').disabled=busy||!valid;}
 if($('cpDriveAudio')){$('cpDriveAudio').checked=audioEnabled();$('cpDriveAudio').disabled=busy||!valid;}
 const menu=document.querySelector('[data-cp-action="personal-drive"]');if(menu){menu.textContent=pref.auto?(valid?'☁ Google Drive 自動保存 ON':'☁ Google Drive 再接続が必要'):'☁ Google Drive 連携';menu.title=lastStatus;}
}
function loadGIS(){
 if(window.google?.accounts?.oauth2)return Promise.resolve();
 return new Promise((resolve,reject)=>{const s=el('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=resolve;s.onerror=()=>reject(Error('Google認証ライブラリの読み込みに失敗しました。'));document.head.append(s)});
}
let gis;
async function api(url,opts={}){
 if(!token||Date.now()>=expires)throw Error('Googleに再接続してください。');
 const res=await fetch(url,{...opts,headers:{...opts.headers,Authorization:'Bearer '+token},credentials:'omit',cache:'no-store'});
 if(!res.ok){if(res.status===401){token='';expires=0;account='';accountKey=''}throw Error('Google Drive通信エラー（'+res.status+'）。権限・接続を確認してください。')}
 return res.json();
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
const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]));
function encodeBlob(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({dataUrl:reader.result,type:blob.type,size:blob.size});reader.onerror=()=>reject(Error('音声を読み込めません。'));reader.readAsDataURL(blob)})}
function storageArray(key){try{const val=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(val)?val:[]}catch{return []}}
async function snapshot(){
 const rows=(await getRows()).filter(personal);
 const includeAudio=audioEnabled();
 const lessons=[];
 for(const r of rows){
  const history=(Array.isArray(r.history)?r.history:[]).filter(h=>h&&typeof h==='object'&&!h.classroomPractice&&!h.classroomSync).map(h=>pick(h,historyKeys));
  if(r.copeakLibrary||r.isPreset){
   if(history.length)lessons.push({...pick(r,['id','sourceId','title','lang','folderId','createdAt','lastPracticed']),presetReference:true,history});
   continue;
  }
  const data=pick(r,materialKeys);data.history=history;
  if(includeAudio&&r.audioBlob instanceof Blob)data.audio=await encodeBlob(r.audioBlob);
  lessons.push(data);
 }
 const folders=storageArray('copeak_library_folders').filter(f=>f&&!f.system&&typeof f.id==='string'&&f.id!=='__copeak_classroom__'&&f.id!=='__samples__'&&typeof f.name==='string').map(f=>pick(f,['id','name']));
 return {format:'copeak-personal-backup',version:1,createdAt:new Date().toISOString(),lessons,folders,writingCompleted:storageArray('copeak-writing-cycle-article-completed-v2').filter(x=>typeof x==='string')};
}
function connect(){
 if(busy||!clientId())return;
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
   accountKey=await digest(info.user.permissionId);lastHash='';lastSaved='';
   if(pref.accountKey!==accountKey){pref={accountKey,auto:false,audio:false};savePref()}
   setStatus('接続済み：'+account);
   if(activeAuto())setTimeout(()=>backup(true),1000);
  }catch(e){token='';expires=0;account='';accountKey='';setStatus(e.message)}finally{busy=false;update()}
 },error_callback:()=>{busy=false;setStatus('Google認証を完了できませんでした。ポップアップと承認済みサイトを確認してください。')}});
 c.requestAccessToken({prompt:'select_account'});
 }catch(e){busy=false;setStatus('Google認証を開始できません。設定を確認してください。')}
}
async function backup(automatic=false){
 if(navigator.locks?.request){return navigator.locks.request('copeak-personal-drive-v2',{ifAvailable:true},lock=>lock?performBackup(automatic):undefined)}
 return performBackup(automatic);
}
async function performBackup(automatic=false){
 if(automatic&&(!activeAuto()||Date.now()<pausedUntil||!navigator.onLine||document.visibilityState==='hidden'))return;
 if(busy||!token||Date.now()>=expires)return;
 if(!automatic){unlockAudio();if(!confirm(account+' のGoogle Driveに、この端末の個人教材・学習記録を保存します。Classroomの提出データは対象外です。続けますか？'))return;}
 busy=true;update();
 try{
 const data=await snapshot();
 const stable={...data};delete stable.createdAt;
 const hash=await digest(JSON.stringify(stable));
 if(automatic&&hash===lastHash)return;
 setStatus('Google Driveへ保存しています…');
 const name='copeak-personal-latest-v2-'+deviceId()+'.json';
 const query=new URLSearchParams({spaces:'appDataFolder',q:"name = '"+name+"' and trashed = false",fields:'files(id,name,appProperties),nextPageToken',pageSize:'100'});
 const listed=await api(endpoint+'/files?'+query);
 if(listed.nextPageToken||listed.files?.length>1)throw Error('同名バックアップが複数あります。自動上書きを停止しました。');
 const existing=listed.files?.[0];
 if(automatic&&existing?.appProperties?.sha256===hash){lastHash=hash;setStatus('変更なし・Drive保存済み');return}
 const metadata={name,mimeType:'application/json',appProperties:{sha256:hash},...(!existing?{parents:['appDataFolder']}: {})};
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
 const loc=init.headers.get('Location');if(!init.ok||!loc||new URL(loc).origin!=='https://www.googleapis.com')throw Error('大容量アップロードを開始できません（'+init.status+'）。');
 const result=await fetch(loc,{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:media,credentials:'omit'});
 if(!result.ok)throw Error('大容量アップロードに失敗しました（'+result.status+'）。');saved=await result.json();
 }
 if(!saved.id||saved.appProperties?.sha256!==hash)throw Error('Driveの保存結果を確認できませんでした。');
 lastHash=hash;lastSaved=new Date().toLocaleString();pausedUntil=0;
 setStatus('保存完了：教材 '+data.lessons.length+'件（'+lastSaved+'）');
 celebrate(data.lessons.length,data.folders.length,automatic);
 }catch(e){pausedUntil=Date.now()+60000;setStatus('未保存：'+e.message+'。端末のデータは保持しています。')}finally{busy=false;update()}
}
function disconnect(){
 token='';expires=0;account='';accountKey='';pref={};savePref();lastHash='';
 setStatus('このブラウザの接続を解除しました。Driveの保存済みファイルは削除していません。');
}
function open(){
 if(dialog?.open)return;
 if(!dialog){
 dialog=el('dialog');dialog.id='cpPersonalDriveDialog';
 Object.assign(dialog.style,{border:'1px solid #dbe7f3',borderRadius:'20px',padding:'22px',width:'min(440px,calc(100vw - 32px))',maxHeight:'85dvh',overflow:'auto',color:'#183b56',background:'#fff',boxShadow:'0 20px 70px #0b274b44',zIndex:'2147483646'});
 const h=el('h2','Google Drive 連携');h.style.fontWeight='800';h.style.fontSize='20px';
 const desc=el('p','個人教材・自主学習記録を自分のGoogle Driveへ保存します。Classroomへの提出・認証・Supabaseには接続しません。自動保存をONにすると接続中に教材・フォルダ・学習記録の変更を確認して保存します。再読み込み・認証期限切れ後は再接続が必要です。他端末への復元は未実装です。');
 const status=el('p');status.id='cpDriveStatus';status.setAttribute('role','status');status.style.margin='14px 0';
 const label=el('label');label.style.display='block';const check=el('input');check.type='checkbox';check.id='cpDriveAudio';label.append(check,document.createTextNode(' 教材の添付音声も含める（任意）'));
 const autoLabel=el('label');autoLabel.style.display='block';autoLabel.style.margin='12px 0';const auto=el('input');auto.type='checkbox';auto.id='cpDriveAuto';autoLabel.append(auto,document.createTextNode(' 自動保存（変更があるとき）'));
 auto.addEventListener('change',()=>{unlockAudio();if(!accountKey||!token||Date.now()>=expires){update();return}if(auto.checked&&!confirm(account+' のGoogle Driveに、この端末の個人教材・学習記録を自動保存します。Classroomは対象外です。よろしいですか？')){update();return}pref.auto=auto.checked;savePref();lastHash='';setStatus(pref.auto?'自動保存ON：変更を確認しています…':'自動保存OFF');if(pref.auto){pausedUntil=0;void backup(true)}});
 check.addEventListener('change',()=>{if(!accountKey)return;unlockAudio();pref.audio=check.checked;savePref();lastHash='';if(activeAuto()){pausedUntil=0;void backup(true)}});
 dialog.append(h,desc,status,autoLabel,label);
 const button=(id,label,fn)=>{const b=el('button',label);b.type='button';b.id=id;b.className='cp-menu-button';Object.assign(b.style,{display:'block',width:'100%',marginTop:'10px',padding:'10px',border:'1px solid #dbe7f3',borderRadius:'10px'});b.addEventListener('click',fn);dialog.append(b)};
 button('cpDriveConnect','Googleアカウントを接続',connect);
 button('cpDriveBackup','今すぐ保存する',()=>backup(false));
 button('cpDriveDisconnect','接続解除',disconnect);
 button('cpDriveClose','閉じる',()=>dialog.close());
 document.body.append(dialog);
 }
 dialog.showModal();
 setStatus(clientId()?(token&&Date.now()<expires?(lastStatus||'接続済み：'+account):(pref.auto?'自動保存は一時停止中。Googleへ再接続してください。':'未接続')):'Google OAuthのCopeak専用設定が必要です（未設定）。');
 if(clientId()){gis=gis||loadGIS().catch(e=>{gis=null;setStatus(e.message)});}
}
function tick(){
 if(pref.auto&&(!token||Date.now()>=expires)){if(!busy)setStatus('自動保存は一時停止中。Googleへ再接続してください。');return}
 if(activeAuto())void backup(true);
}
setInterval(tick,30000);
window.addEventListener('online',tick);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tick()});
document.addEventListener('DOMContentLoaded',()=>setTimeout(update,500));
let debounce;
function changed(){
 if(!activeAuto()||!token||Date.now()>=expires)return;
 clearTimeout(debounce);debounce=setTimeout(()=>{void backup(true)},1800);
}
window.addEventListener('storage',e=>{if(e.key==='copeak_library_folders'||e.key==='copeak-writing-cycle-article-completed-v2')changed()});
window.CopeakPersonalDrive={open,changed};
})();

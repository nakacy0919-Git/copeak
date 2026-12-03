/* Copeak standalone personal Drive integration — initial backup-only implementation.
 * No Supabase calls. Classroom and identity data are excluded by design.
 * OAuth client is deliberately not borrowed from another application.
 */
(function(){
'use strict';
if(window.top!==window)return;
const scope='https://www.googleapis.com/auth/drive.appdata';
const endpoint='https://www.googleapis.com/drive/v3';
const upload='https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name';
const clientId=()=>document.querySelector('meta[name="copeak-google-client-id"]')?.content?.trim()||'';
let token='',expires=0,account='',busy=false,dialog;
const $=(id)=>document.getElementById(id);
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;return n};
function setStatus(msg){if($('cpDriveStatus'))$('cpDriveStatus').textContent=msg;update();}
function update(){
 const valid=!!token&&Date.now()<expires;
 if($('cpDriveConnect'))$('cpDriveConnect').disabled=busy||!clientId();
 if($('cpDriveBackup'))$('cpDriveBackup').disabled=busy||!valid;
 if($('cpDriveDisconnect'))$('cpDriveDisconnect').disabled=busy||!valid;
}
function loadGIS(){
 if(window.google?.accounts?.oauth2)return Promise.resolve();
 return new Promise((resolve,reject)=>{const s=el('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=resolve;s.onerror=()=>reject(Error('Google認証ライブラリの読み込みに失敗しました。'));document.head.append(s)});
}
let gis;
async function api(url,opts={}){
 if(!token||Date.now()>=expires)throw Error('Googleに再接続してください。');
 const res=await fetch(url,{...opts,headers:{...opts.headers,Authorization:'Bearer '+token},credentials:'omit',cache:'no-store'});
 if(!res.ok){if(res.status===401){token='';expires=0;account=''}throw Error('Google Drive通信エラー（'+res.status+'）。権限・接続を確認してください。')}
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
const materialKeys=['title','eng','jpn','lang','langName','type','dialogue','scoreExclusions','focusRanges','thumbnail','memoImage','folderId','createdAt','lastPracticed'];
const historyKeys=['date','mode','score','wpm','comp','readingPerformanceVersion','scoredLanguage','durationSeconds','timestamp'];
const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]));
function encodeBlob(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({dataUrl:reader.result,type:blob.type,size:blob.size});reader.onerror=()=>reject(Error('音声を読み込めません。'));reader.readAsDataURL(blob)})}
function storageArray(key){try{const val=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(val)?val:[]}catch{return []}}
async function snapshot(){
 const rows=(await getRows()).filter(personal);
 const includeAudio=$('cpDriveAudio').checked;
 const lessons=[];
 for(const r of rows){
  const data=pick(r,materialKeys);
  data.history=(Array.isArray(r.history)?r.history:[]).filter(h=>h&&typeof h==='object'&&!h.classroomPractice&&!h.classroomSync).map(h=>pick(h,historyKeys));
  if(includeAudio&&r.audioBlob instanceof Blob)data.audio=await encodeBlob(r.audioBlob);
  lessons.push(data);
 }
 const folders=storageArray('copeak_library_folders').filter(f=>f&&!f.system&&typeof f.id==='string'&&f.id!=='__copeak_classroom__'&&f.id!=='__samples__'&&typeof f.name==='string').map(f=>pick(f,['id','name']));
 return {format:'copeak-personal-backup',version:1,createdAt:new Date().toISOString(),lessons,folders,writingCompleted:storageArray('copeak-writing-cycle-article-completed-v2').filter(x=>typeof x==='string')};
}
function connect(){
 if(busy||!clientId())return;
 if(!window.google?.accounts?.oauth2){setStatus('Google認証の準備中です。もう一度接続ボタンを押してください。');return;}
 busy=true;setStatus('Googleアカウントを選択してください。');
 try{
 const c=window.google.accounts.oauth2.initTokenClient({client_id:clientId(),scope,callback:async r=>{
  try{
   if(r.error||!r.access_token)throw Error('Googleの許可を取得できませんでした。');
   if(!window.google.accounts.oauth2.hasGrantedAllScopes(r,scope))throw Error('アプリ専用Drive領域のアクセス許可が必要です。');
   token=r.access_token;expires=Date.now()+Math.max(0,Number(r.expires_in||0)-30)*1000;
   const info=await api(endpoint+'/about?fields=user(displayName,emailAddress,permissionId)');
   account=info.user?.emailAddress||info.user?.displayName||'選択したGoogleアカウント';
   setStatus('接続済み：'+account);
  }catch(e){token='';expires=0;account='';setStatus(e.message)}finally{busy=false;update()}
 },error_callback:()=>{busy=false;setStatus('Google認証を完了できませんでした。ポップアップと承認済みサイトを確認してください。')}});
 c.requestAccessToken({prompt:'select_account'});
 }catch(e){busy=false;setStatus('Google認証を開始できません。設定を確認してください。')}
}
async function backup(){
 if(busy||!token||Date.now()>=expires)return;
 if(!confirm(account+' のGoogle Driveに、この端末の個人教材・学習記録をバックアップします。Classroomの提出データは対象外です。続けますか？'))return;
 busy=true;setStatus('バックアップを準備しています…');
 try{
  const data=await snapshot();
  const name='copeak-personal-backup-v1-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
  const boundary='cp_'+crypto.randomUUID();
  const payload=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify({name,parents:['appDataFolder'],mimeType:'application/json'}),'\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n',JSON.stringify(data),'\r\n--'+boundary+'--\r\n'],{type:'multipart/related; boundary='+boundary});
  if(payload.size>5*1024*1024)throw Error('この開発版は5MBまでです。音声を除外して再試行してください。');
  const saved=await api(upload,{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body:payload});
  if(!saved.id)throw Error('Driveの保存結果を確認できませんでした。');
  setStatus('バックアップ完了：教材 '+data.lessons.length+'件（'+new Date().toLocaleString()+'）');
 }catch(e){setStatus(e.message)}finally{busy=false;update()}
}
function disconnect(){
 const previous=token;token='';expires=0;account='';
 if(previous)window.google?.accounts?.oauth2?.revoke(previous,()=>{});
 setStatus('接続解除しました。Driveの保存済みファイルは削除していません。');
}
function open(){
 if(dialog?.open)return;
 if(!dialog){
 dialog=el('dialog');dialog.id='cpPersonalDriveDialog';
 Object.assign(dialog.style,{border:'1px solid #dbe7f3',borderRadius:'20px',padding:'22px',width:'min(440px,calc(100vw - 32px))',maxHeight:'85dvh',overflow:'auto',color:'#183b56',background:'#fff',boxShadow:'0 20px 70px #0b274b44',zIndex:'2147483646'});
 const h=el('h2','Google Drive 連携（開発版）');h.style.fontWeight='800';h.style.fontSize='20px';
 const desc=el('p','個人教材・自主学習記録を自分のGoogle Driveへ保存します。Classroomへの提出・認証・Supabaseには接続しません。現在は手動バックアップのみで、他端末への復元・自動同期は未実装です。');
 const status=el('p');status.id='cpDriveStatus';status.setAttribute('role','status');status.style.margin='14px 0';
 const label=el('label');label.style.display='block';const check=el('input');check.type='checkbox';check.id='cpDriveAudio';label.append(check,document.createTextNode(' 教材の添付音声も含める（任意）'));
 dialog.append(h,desc,status,label);
 const button=(id,label,fn)=>{const b=el('button',label);b.type='button';b.id=id;b.className='cp-menu-button';Object.assign(b.style,{display:'block',width:'100%',marginTop:'10px',padding:'10px',border:'1px solid #dbe7f3',borderRadius:'10px'});b.addEventListener('click',fn);dialog.append(b)};
 button('cpDriveConnect','Googleアカウントを接続',connect);
 button('cpDriveBackup','個人データをDriveへバックアップ',backup);
 button('cpDriveDisconnect','接続解除',disconnect);
 button('cpDriveClose','閉じる',()=>dialog.close());
 document.body.append(dialog);
 }
 dialog.showModal();
 setStatus(clientId()?(token&&Date.now()<expires?'接続済み：'+account:'未接続'):'Google OAuthのCopeak専用設定が必要です（未設定）。');
 if(clientId()){gis=gis||loadGIS().catch(e=>{gis=null;setStatus(e.message)});}
}
window.CopeakPersonalDrive={open};
})();

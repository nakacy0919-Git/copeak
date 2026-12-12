/* Local-first recognition; browser service only after explicit per-page consent. Word timestamps are unavailable. */
(function(root){'use strict';
const expansions={"i'd":["i","would"],"i'm":["i","am"],"i'll":["i","will"],"we're":["we","are"],"don't":["do","not"],"can't":["can","not"],"it's":["it","is"]};
function tokens(text){return (String(text).slice(0,4096).toLowerCase().replace(/[’‘]/g,"'").match(/[a-z]+(?:'[a-z]+)*/g)||[]).flatMap(w=>Object.prototype.hasOwnProperty.call(expansions,w)?expansions[w]:[w]).slice(0,256);}
function align(words,finalText,interimText=''){
if(!Array.isArray(words)||words.length>60||words.some(w=>typeof w!=='string'||w.length>100))throw Error('不正な練習英文');
const expected=words.flatMap((w,index)=>tokens(w).map(token=>({token,index}))),final=tokens(finalText),interim=tokens(interimText).slice(0,256-final.length),heard=[...final,...interim],n=expected.length,m=heard.length;
const d=Array.from({length:n+1},()=>new Uint16Array(m+1)),op=Array.from({length:n+1},()=>new Uint8Array(m+1));
for(let i=1;i<=n;i++){d[i][0]=i;op[i][0]=2;}for(let j=1;j<=m;j++){d[0][j]=j;op[0][j]=3;}
for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){const same=expected[i-1].token===heard[j-1],diag=d[i-1][j-1]+(same?0:2),del=d[i-1][j]+1,ins=d[i][j-1]+1;const best=Math.min(diag,del,ins);d[i][j]=best;op[i][j]=same&&diag===best?1:del===best?2:ins===best?3:4;}
const matched=Array(n).fill(0);let i=n,j=m,extras=0;while(i||j){const k=op[i][j];if(k===1){matched[i-1]=j<=final.length?2:1;i--;j--;}else if(k===2)i--;else if(k===3){extras++;j--;}else{i--;j--;extras++;}}
const states=words.map((_,k)=>{const a=expected.map((p,i)=>p.index===k?matched[i]:null).filter(v=>v!==null);return a.length&&a.every(v=>v===2)?'final':a.length&&a.every(v=>v>0)?'interim':'unconfirmed';});
return {states,confirmed:states.filter(v=>v==='final').length,provisional:states.filter(v=>v==='interim').length,total:words.length,finalWordCount:(String(finalText).slice(0,4096).match(/[a-z]+(?:['’][a-z]+)*/gi)||[]).length,extras,complete:states.every(v=>v==='final')&&words.length>0,transcript:[String(finalText).slice(0,4096).trim(),String(interimText).slice(0,4096).trim()].filter(Boolean).join(' ').slice(0,4096),finalTranscript:String(finalText).slice(0,4096).trim(),interimTranscript:String(interimText).slice(0,4096).trim()};
}
function supported(C){return typeof C==='function'&&typeof C.available==='function'&&'processLocally' in C.prototype;}
async function availability(C){if(!supported(C))return 'unsupported';try{return await C.available({langs:['en-US'],processLocally:true});}catch{return 'unavailable';}}
async function install(C){if(!supported(C)||typeof C.install!=='function')return false;try{return await C.install({langs:['en-US'],processLocally:true})===true;}catch{return false;}}
// Preserve immutable final segments even when a browser shortens its result list.
function transcriptBuffer(){
 const final=new Map();let interim='';
 return {update(e){const results=e?.results;if(!results||!Number.isInteger(results.length))return;
 const partial=[];for(let i=0;i<Math.min(results.length,128);i++){const item=results[i];if(!item)continue;const text=String(item[0]?.transcript||'').trim().slice(0,512);if(item.isFinal){if(!final.has(i)&&text)final.set(i,text);}else if(!final.has(i)&&text)partial.push(text);}
 interim=partial.join(' ').slice(0,4096);
 },read(){return {finalText:[...final.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(' ').slice(0,4096),interimText:interim};}};
}
function chooseMode(C,pack,consent=false){if(supported(C)&&pack==='available')return 'local';if(typeof C==='function'&&consent===true)return 'browser';return 'none';}
function session(C,track,words,notify,options={}){
const mode=options.mode==='browser'?'browser':'local';
if(typeof C!=='function'||!track||track.kind!=='audio'||track.readyState!=='live')throw Error('音声認識が利用できません');
if(mode==='browser'&&options.consent!==true)throw Error('ブラウザ認識には同意が必要です');
if(mode==='local'&&!supported(C))throw Error('端末内認識が利用できません');
const rec=new C();if(mode==='local'){rec.processLocally=true;if(rec.processLocally!==true)throw Error('端末内認識を保証できません');}else if('processLocally' in rec){rec.processLocally=false;}
rec.lang='en-US';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;
let closed=false,stopping=false,finalText='',interimText='',timeout=null;let buffer=transcriptBuffer(),prefix='',restarts=0;const ownTrack=mode==='local'&&typeof track.clone==='function'?track.clone():null;
function emit(state,error){if(!closed)notify({...align(words,finalText,interimText),state,error,source:mode});}
function close(state,error){if(closed)return;clearTimeout(timeout);const result=align(words,finalText,interimText);if(state==='unavailable'&&result.complete&&result.confirmed===words.length&&result.extras===0&&!result.interimTranscript){state='finished';error=undefined;}else if(state==='finished'&&(!result.finalTranscript||result.interimTranscript)){state='unavailable';error=result.interimTranscript?'partial-final-result':'no-final-result';}closed=true;rec.onresult=rec.onend=rec.onerror=rec.onstart=null;try{ownTrack?.stop()}catch{}notify({...result,state,error,source:mode});}
rec.onstart=()=>emit(stopping?'finishing':'listening');rec.onresult=e=>{if(closed)return;buffer.update(e);const next=buffer.read();finalText=[prefix,next.finalText].filter(Boolean).join(' ').slice(0,4096);interimText=next.interimText;emit(stopping?'finishing':'listening');};
rec.onerror=e=>{close('unavailable',String(e.error||'recognition-error'));try{rec.abort()}catch{}};rec.onend=()=>{if(!stopping&&options.passage===true&&restarts<3&&finalText&&!interimText&&!align(words,finalText).complete&&track.readyState==='live'){prefix=finalText;buffer=transcriptBuffer();restarts++;emit('starting');try{if(mode==='local')rec.start(ownTrack||track);else rec.start();return;}catch{close('unavailable','restart-failed');return;}}close(stopping?'finished':'unavailable',stopping?undefined:'ended-early');};
emit('starting');try{if(mode==='local')rec.start(ownTrack||track);else rec.start();}catch(e){close('unavailable','start-failed');throw e;}
return {finish(){if(closed||stopping)return;stopping=true;emit('finishing');try{rec.stop();}catch{close('unavailable','stop-failed');try{rec.abort()}catch{}return;}if(!closed)timeout=setTimeout(()=>{close('unavailable','finish-timeout');try{rec.abort()}catch{}},3000);},abort(){if(closed)return;close('cancelled');try{rec.abort()}catch{}}};
}
const api={tokens,align,supported,availability,install,session,transcriptBuffer,chooseMode};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakWordAlignment=api;
})(globalThis);
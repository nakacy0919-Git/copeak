/* V12: private practice feedback. No audio, transcripts or identities in history. */
(function(root){'use strict';
const KEY='copeak-prosody-v16-practice',OLD_KEY='copeak-prosody-v12-practice',PREV_KEY='copeak-prosody-v154-practice',LIMIT=20;
const validScore=v=>Number.isInteger(v)&&v>=0&&v<=100;
const validKey=k=>/^(?:0:(?:neutral|enthusiasm|subject)|(?:[1-9]|10|11):standard):(?:verified|unverified):(?:basic|standard|advanced)$/.test(k);
function sanitize(raw){const out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;for(const [k,v] of Object.entries(raw)){if(!validKey(k)||!v||!Array.isArray(v.recent))continue;const recent=v.recent.filter(validScore).slice(-LIMIT);if(!recent.length)continue;out[k]={recent,best:Math.max(...recent,validScore(v.best)?v.best:0)};}return out;}
function keyFor(index,mode,verified,level='basic'){return index+':'+(index===0?(['neutral','enthusiasm','subject'].includes(mode)?mode:'neutral'):'standard')+':'+(verified?'verified':'unverified')+':'+(['basic','standard','advanced'].includes(level)?level:'basic');}
function add(history,key,score){if(!validKey(key)||!validScore(score))return null;const old=history[key],prev=old?.recent.at(-1)??null,best=old?.best??null;const next={recent:[...(old?.recent||[]),score].slice(-LIMIT),best:Math.max(best??0,score)};history[key]=next;return {score,previous:prev,best:next.best,newBest:best!==null&&score>best,delta:prev===null?null:score-prev,recent:next.recent.slice()};}
function outcome({assessment,active,refining,demo,offline,completed,verified}){if(!completed||active||refining||demo||assessment?.state==='processing')return 'wait';if(verified===false||!offline||!assessment?.showScore||!validScore(assessment.score))return 'hold';return 'record';}
function message(result){return result.newBest?'自己ベスト更新！':result.score===100?'練習目標達成！':result.delta>0?'前回より上達！':result.score>=75?'いい調子！':'音読完了！';}
function notes(score){return score>=90?[523.25,659.25,783.99,1046.5]:score>=75?[523.25,659.25,783.99]:[523.25,659.25];}
function controller({storage,Audio,getMuted=()=>false}={}){
 let history={},persist=false,ctx=null,pending=false,done=false,version=0;
 function enable(){if(persist)return true;try{if(!storage)throw Error('storage');const raw=storage.getItem(KEY);if(raw&&raw.length>32000)throw Error('storage size');const saved=sanitize(raw?JSON.parse(raw):{});for(const [k,v] of Object.entries(history)){const old=saved[k];saved[k]={recent:[...(old?.recent||[]),...v.recent].slice(-LIMIT),best:Math.max(old?.best??0,v.best)};}storage.setItem(KEY,JSON.stringify(saved));history=saved;persist=true;return true;}catch{return false;}}
 function disable(){persist=false;try{storage?.removeItem(KEY);storage?.removeItem(OLD_KEY);storage?.removeItem(PREV_KEY);return true;}catch{return false;}}
 function clear(){history={};try{storage?.removeItem(KEY);storage?.removeItem(OLD_KEY);storage?.removeItem(PREV_KEY);return true;}catch{return false;}}
 function release(){const old=ctx;ctx=null;if(old)try{Promise.resolve(old.close()).catch(()=>{});}catch{}}
 function cancel(){version++;pending=false;done=false;release();}
 function forgetSession(){cancel();history={};persist=false;}
 function arm(){cancel();if(!Audio||getMuted())return;try{ctx=new Audio();Promise.resolve(ctx.resume()).catch(()=>{});}catch{release();}}
 function complete(){if(!done)pending=true;}
 function settle(input,key){if(!pending||done)return null;const status=outcome({...input,completed:true});if(status==='wait')return null;done=true;pending=false;
 if(status==='hold'){release();return {status};}
 const result=add(history,key,input.assessment.score);if(!result){release();return {status:'hold'};}
 let storageFailed=false;if(persist)try{storage.setItem(KEY,JSON.stringify(history));}catch{persist=false;storageFailed=true;}
 const old=ctx,token=version;if(old&&!getMuted()&&old.state==='running'){try{const at=old.currentTime+.035,seq=notes(result.score);seq.forEach((hz,i)=>{const osc=old.createOscillator(),gain=old.createGain(),t=at+i*.13;osc.type='sine';osc.frequency.value=hz;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.035,t+.025);gain.gain.exponentialRampToValueAtTime(.0001,t+.24);osc.connect(gain);gain.connect(old.destination);osc.start(t);osc.stop(t+.25);});setTimeout(()=>{if(token===version)release();},seq.length*130+320);}catch{release();}}else release();
 return {status:'record',...result,storageFailed,message:message(result)};
 }
 return {arm,cancel,forgetSession,complete,settle,enable,disable,clear,mute:release,isPersistent:()=>persist,getHistory:()=>sanitize(history)};
}
const api={sanitize,keyFor,add,outcome,message,notes,controller};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakGame=api;
})(globalThis);

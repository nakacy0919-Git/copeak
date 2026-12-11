/* V14: local-only lesson handoff and experimental guide. No classroom identifiers or grades. */
(function(root){'use strict';
const KEY='copeak-prosody-v14-handoff',MAX=40,MAX_TEXT=20000,MAX_PACKET=12000,TTL=120000;
const weak=new Set('i you he she it we they me him her us them my your his its our their a an the to of at in on for from by with and or but as is am are was were be been being can could should would may might must do does did have has had that this these those'.split(' '));
function clean(s){return typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim():'';}
function chunks(input){
 let capped='',truncated=false;
 if(Array.isArray(input)){for(let i=0;i<Math.min(input.length,MAX_TEXT);i++){const v=input[i];if(typeof v!=='string')continue;const remaining=MAX_TEXT-capped.length;if(remaining<=0){truncated=true;break;}const part=(capped?'\n':'')+v.slice(0,remaining);capped+=part.slice(0,remaining);if(part.length>remaining||v.length>remaining){truncated=true;break;}}if(input.length>MAX_TEXT)truncated=true;}
 else if(typeof input==='string'){capped=input.slice(0,MAX_TEXT);truncated=input.length>MAX_TEXT;}
 const sentences=capped.split(/(?<=[.!?])\s+|\n+/),items=[];let omitted=0,split=0;
 for(const line of sentences){const text=clean(line);if(!text)continue;
 if(!/[a-z]/i.test(text)||/[^\x20-\x7e\u2018\u2019\u201c\u201d\u2013\u2014]/.test(text)||/[<>]/.test(text)){omitted++;continue;}
 const words=text.split(' ');if(words.some(w=>w.length>32)){omitted++;continue;}
 let part=[];for(const w of words){if(part.length&&(part.length>=10||[...part,w].join(' ').length>100)){items.push(part.join(' '));part=[];split++;}part.push(w);}
 if(part.length)items.push(part.join(' '));
 }
 return {items:items.slice(0,MAX),omitted:omitted+Math.max(0,items.length-MAX),split,truncated};
}
function template(text){const words=clean(text).split(' '),norm=words.map(w=>w.toLowerCase().replace(/[^a-z']/g,'')),content=norm.map((w,i)=>w&&!weak.has(w)?i:-1).filter(i=>i>=0),last=content.at(-1)??words.length-1;
 const em=[last],peaks=norm.map((w,i)=>i===last?3:weak.has(w)?-1:1),question=/\?$/.test(text);
 return {words,peaks,em,end:question?2:-3,duration:Math.max(1.5,Math.min(7,words.length*.42)),note:'自動生成した練習用の目安です。意味の中心になる語を意識し、文脈に応じて声の高低や語尾を調整しましょう。',custom:true};
}
function validate(raw){if(!raw||!['reading','library','classroom','manual','shared'].includes(raw.source)||!Array.isArray(raw.items)||raw.items.length<1||raw.items.length>MAX||raw.items.some(v=>typeof v!=='string'||!v.length||v.length>100))return null;const x=chunks(raw.items);if(x.items.length!==raw.items.length||x.omitted||x.split||x.truncated)return null;return {source:raw.source,items:x.items,omitted:Number.isInteger(raw.omitted)&&raw.omitted>=0?Math.min(10000,raw.omitted):0,split:Number.isInteger(raw.split)&&raw.split>=0?Math.min(10000,raw.split):0,truncated:raw.truncated===true};}
function prepare(input,source){const p=chunks(input);return validate({...p,source});}
function launch(input,source,host=root,now=Date.now()){const p=prepare(input,source);if(!p)return {ok:false,error:'練習できる英語の文がありません。'};try{host.sessionStorage.setItem(KEY,JSON.stringify({createdAt:now,payload:p}));host.location.assign('./prosody-lab.html');return {ok:true};}catch{try{host.sessionStorage.removeItem(KEY);}catch{}return {ok:false,error:'教材を渡せませんでした。通常のブラウザタブでお試しください。'};}}
function take(storage,now=Date.now()){try{const raw=storage.getItem(KEY);storage.removeItem(KEY);if(!raw||raw.length>MAX_PACKET)return null;const envelope=JSON.parse(raw);if(!Number.isFinite(envelope?.createdAt)||envelope.createdAt>now||now-envelope.createdAt>TTL)return null;const p=validate(envelope.payload);return p&&p.source!=='shared'?p:null;}catch{return null;}}
function discard(storage){try{storage.removeItem(KEY);}catch{}}
function share(text){const p=prepare(text,'shared');if(!p||p.omitted||p.truncated)return null;const fragment='#practice='+encodeURIComponent(JSON.stringify(p));return fragment.length<=1800?fragment:null;}
function fromHash(hash){if(typeof hash!=='string'||!hash.startsWith('#practice=')||hash.length>1800)return null;try{const p=validate(JSON.parse(decodeURIComponent(hash.slice(10))));return p?.source==='shared'?p:null;}catch{return null;}}
const api={chunks,template,validate,prepare,launch,take,discard,share,fromHash};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakProsodyLesson=api;
})(globalThis);

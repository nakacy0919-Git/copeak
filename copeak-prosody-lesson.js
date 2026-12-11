/* V14: local-only lesson handoff and experimental guide. No classroom identifiers or grades. */
(function(root){'use strict';
const KEY='copeak-prosody-v14-handoff',MAX=40,MAX_TEXT=20000;
const weak=new Set('i you he she it we they me him her us them my your his its our their a an the to of at in on for from by with and or but as is am are was were be been being can could should would may might must do does did have has had that this these those'.split(' '));
function clean(s){return typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim():'';}
function chunks(input){
 const raw=Array.isArray(input)?input.filter(x=>typeof x==='string').join('\n'):typeof input==='string'?input:'';
 const capped=raw.slice(0,MAX_TEXT),sentences=capped.split(/(?<=[.!?])\s+|\n+/),items=[];let omitted=0,split=0;
 for(const line of sentences){const text=clean(line);if(!text)continue;
 if(!/[a-z]/i.test(text)||/[^\x20-\x7e\u2018\u2019\u201c\u201d\u2013\u2014]/.test(text)||/[<>]/.test(text)){omitted++;continue;}
 const words=text.split(' ');if(words.some(w=>w.length>32)){omitted++;continue;}
 let part=[];for(const w of words){if(part.length&&(part.length>=10||[...part,w].join(' ').length>100)){items.push(part.join(' '));part=[];split++;}part.push(w);}
 if(part.length)items.push(part.join(' '));
 }
 return {items:items.slice(0,MAX),omitted:omitted+Math.max(0,items.length-MAX),split,truncated:raw.length>MAX_TEXT};
}
function template(text){const words=clean(text).split(' '),norm=words.map(w=>w.toLowerCase().replace(/[^a-z']/g,'')),content=norm.map((w,i)=>w&&!weak.has(w)?i:-1).filter(i=>i>=0),last=content.at(-1)??words.length-1;
 const em=[last],peaks=norm.map((w,i)=>i===last?3:weak.has(w)?-1:1),question=/\?$/.test(text);
 return {words,peaks,em,end:question?2:-3,duration:Math.max(1.5,Math.min(7,words.length*.42)),note:'自動生成した練習用の目安です。意味の中心になる語を意識し、文脈に応じて声の高低や語尾を調整しましょう。',custom:true};
}
function validate(raw){if(!raw||!['reading','library','classroom','manual','shared'].includes(raw.source)||!Array.isArray(raw.items)||raw.items.length<1||raw.items.length>MAX)return null;const x=chunks(raw.items);if(x.items.length!==raw.items.length||x.omitted||x.split||x.truncated)return null;return {source:raw.source,items:x.items,omitted:Number.isInteger(raw.omitted)&&raw.omitted>=0?Math.min(10000,raw.omitted):0,split:Number.isInteger(raw.split)&&raw.split>=0?Math.min(10000,raw.split):0,truncated:raw.truncated===true};}
function prepare(input,source){const p=chunks(input);return validate({...p,source});}
function launch(input,source,host=root){const p=prepare(input,source);if(!p)return {ok:false,error:'練習できる英語の文がありません。'};try{host.sessionStorage.setItem(KEY,JSON.stringify(p));host.location.assign('./prosody-lab.html');return {ok:true};}catch{try{host.sessionStorage.removeItem(KEY);}catch{}return {ok:false,error:'教材を渡せませんでした。通常のブラウザタブでお試しください。'};}}
function take(storage){try{const raw=storage.getItem(KEY);storage.removeItem(KEY);return raw?validate(JSON.parse(raw)):null;}catch{return null;}}
function share(text){const p=prepare(text,'shared');if(!p||p.omitted||p.truncated)return null;const fragment='#practice='+encodeURIComponent(JSON.stringify(p));return fragment.length<=1800?fragment:null;}
function fromHash(hash){if(typeof hash!=='string'||!hash.startsWith('#practice=')||hash.length>1800)return null;try{const p=validate(JSON.parse(decodeURIComponent(hash.slice(10))));return p?.source==='shared'?p:null;}catch{return null;}}
const api={chunks,template,validate,prepare,launch,take,share,fromHash};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakProsodyLesson=api;
})(globalThis);

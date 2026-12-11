/* V15.1: identical onset gate for live and decoded PCM frames. Acoustic evidence only. */
(function(root){'use strict';
function create(){
 let origin=null,previous=null,pending=[],noise=[],threshold=-48;
 const valid=p=>Number.isFinite(p?.db)&&p.db>=-120&&p.db<=1;
 const pitch=p=>Number.isFinite(p?.hz)&&p.hz>=60&&p.hz<=500&&Number.isFinite(p.confidence)&&p.confidence>=.80;
 function push(p){
  if(!p||!Number.isFinite(p.t)||p.t<0||p.t>60)return [];
  if(previous!==null&&p.t<=previous)return [];
  const gap=previous!==null&&p.t-previous>.075;previous=p.t;
  if(origin===null){
   if(valid(p)&&!pitch(p)){noise.push(p.db);if(noise.length>40)noise.shift();}
   const sorted=noise.slice().sort((a,b)=>a-b),floor=sorted.length>=4?sorted[Math.floor((sorted.length-1)*.5)]:-65;
   threshold=Math.max(-48,Math.min(-22,floor+10));
   if(gap||!pitch(p)||!valid(p)||p.db<threshold)pending=[];
   if(pitch(p)&&valid(p)&&p.db>=threshold)pending.push(p);
   if(pending.length<5||pending.at(-1).t-pending[0].t<.08)return [];
   origin=pending[0].t;const out=pending.map(x=>({...x,t:x.t-origin}));pending=[];return out;
  }
  // Preserve actual pause timing and broadband energy; suppress weak pitch evidence.
  const voiced=valid(p)&&p.db>=threshold-5&&Number.isFinite(p.hz)&&p.confidence>=.72;
  return [{...p,t:p.t-origin,hz:voiced?p.hz:null,confidence:voiced?p.confidence:null}];
 }
 return {push,started:()=>origin!==null};
}
function filter(frames){const gate=create(),out=[];if(!Array.isArray(frames)||frames.length>2500)return out;for(const p of frames)out.push(...gate.push(p));return out;}
const api={create,filter};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakOnset=api;
})(globalThis);

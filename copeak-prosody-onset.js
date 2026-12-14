/* V15.1: identical onset gate for live and decoded PCM frames. Acoustic evidence only. */
(function(root){'use strict';
function create(){
 let origin=null,previous=null,pending=[],noise=[],threshold=-48;
 const valid=p=>Number.isFinite(p?.db)&&p.db>=-120&&p.db<=1;
 const pitch=p=>Number.isFinite(p?.hz)&&p.hz>=60&&p.hz<=800&&Number.isFinite(p.confidence)&&p.confidence>=.72;
 function push(p){
  if(!p||!Number.isFinite(p.t)||p.t<0||p.t>60)return [];
  if(previous!==null&&p.t<=previous)return [];
  const gap=previous!==null&&p.t-previous>.075;previous=p.t;
  if(origin===null){
   if(valid(p)&&!pitch(p)){noise.push(p.db);if(noise.length>40)noise.shift();}
   const sorted=noise.slice().sort((a,b)=>a-b),floor=sorted.length>=4?sorted[Math.floor((sorted.length-1)*.5)]:-65;
   threshold=Math.max(-54,Math.min(-34,floor+8));
   if(gap)pending=[];
   pending.push(p);pending=pending.filter(x=>p.t-x.t<=.15).slice(-7);
   const evidence=pending.filter(x=>pitch(x)&&valid(x)&&x.db>=threshold);
   if(evidence.length<3||evidence.at(-1).t-evidence[0].t<.045||evidence.at(-1)!==p)return [];
   origin=evidence[0].t;const out=pending.filter(x=>x.t>=origin).map(x=>({...x,t:x.t-origin,hz:pitch(x)?x.hz:null,confidence:pitch(x)?x.confidence:null}));pending=[];return out;
  }
  // Preserve actual pause timing and broadband energy; suppress weak pitch evidence.
  const voiced=valid(p)&&p.db>=-62&&Number.isFinite(p.hz)&&p.hz>=60&&p.hz<=800&&p.confidence>=.65;
  return [{...p,t:p.t-origin,hz:voiced?p.hz:null,confidence:voiced?p.confidence:null}];
 }
 return {push,started:()=>origin!==null,background:()=>({count:noise.length,db:noise.length>=8?noise.slice().sort((a,b)=>a-b)[Math.floor((noise.length-1)/2)]:null})};
}
function inspect(frames){const gate=create(),out=[];if(Array.isArray(frames)&&frames.length<=2500)for(const p of frames)out.push(...gate.push(p));return {frames:out,background:gate.background()};}
function filter(frames){return inspect(frames).frames;}
// Intonation-only adaptive mask. Retain timestamps and broadband energy.
function pitchEvidence(frames,background){
 const known=background?.count>=8&&Number.isFinite(background.db);
 const gate=known?Math.max(-62,background.db+6):-62;
 return frames.map(p=>Number.isFinite(p.hz)&&Number.isFinite(p.confidence)&&p.confidence>=.72&&Number.isFinite(p.db)&&p.db>=gate?p:{...p,hz:null,confidence:null});
}
const api={create,filter,inspect,pitchEvidence};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakOnset=api;
})(globalThis);

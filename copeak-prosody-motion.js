/* Display-only animation. No invented pitch across an unmeasured gap; scoring stays independent. */
(function(root){'use strict';
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>1-(1-clamp(v))**3;
function sample(points,t){
 let lo=0,hi=points.length-1;if(hi<0||t<points[0].t-1e-7||t>points[hi].t+1e-7)return null;
 while(lo<hi){const m=(lo+hi)>>1;if(points[m].t<t)lo=m+1;else hi=m;}
 const b=points[lo];if(Math.abs(b.t-t)<1e-7)return b.st;if(lo===0)return null;
 const a=points[lo-1],dt=b.t-a.t;if(dt<=0||dt>.075||b.breakBefore||b.interpolated)return null;
 return a.st+(b.st-a.st)*clamp((t-a.t)/dt);
}
function frame(from,to,progress){
 const p=ease(progress);if(!from||p>=1)return to;
 const start=from.points.at(-1)?.t??-1,end=to.points.at(-1)?.t??-1;
 const limit=start<0?end*p:start+(Math.max(start,end)-start)*p;
 const points=[];
 for(const q of to.points){
  if(q.t>limit+1e-7){const a=points.at(-1);if(a&&limit>a.t&&!q.breakBefore&&!q.interpolated&&q.t-a.t<=.075){const st=a.st+(q.st-a.st)*clamp((limit-a.t)/(q.t-a.t));points.push({...q,t:limit,st});}break;}
  const v=sample(from.points,q.t);points.push(v===null?q:{...q,st:v+(q.st-v)*p});
 }
 return {...to,points,duration:from.duration+(to.duration-from.duration)*p,shift:from.shift+(to.shift-from.shift)*p};
}
const api={sample,frame,ease};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakMotion=api;
})(globalThis);

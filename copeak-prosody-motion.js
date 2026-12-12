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
// Smooth only within contiguous measured islands. Preserve boundary samples.
function polish(points){
 return points.map((p,i)=>{
  if(i===0||i===points.length-1||p.breakBefore||p.interpolated||points[i+1].breakBefore||points[i+1].interpolated)return {...p};
  let sum=p.st,weight=1;
  for(const dir of [-1,1])for(let j=i+dir;j>=0&&j<points.length&&Math.abs(j-i)<=4;j+=dir){
   const q=points[j],edge=points[dir<0?j+1:j],dt=Math.abs(q.t-p.t);
   if(edge.breakBefore||edge.interpolated||dt>.11||Math.abs(points[j-dir].t-q.t)>.075)break;
   const w=.55*(1-dt/.12);sum+=w*q.st;weight+=w;
  }
  return {...p,st:sum/weight};
 });
}
// Build shape-preserving cubic edges, shared tangent at measured/bridge boundaries.
// Only short internal gaps can be bridged; no extrapolation, no changes to the pitch data.
function trace(points,map,{final=false,pauses=[],inBand=()=>false}={}){
 const maxGap=final?.30:.18,runs=[];let run=[];
 const flush=()=>{if(run.length)runs.push(run);run=[];};
 for(const p of points){
  const z=map(p);
  if(!z||!Number.isFinite(z.x)||!Number.isFinite(z.y)||!Number.isFinite(p.t)){flush();continue;}
  const a=run.at(-1),dt=a?p.t-a.t:0;
  const bridge=!!a&&(p.breakBefore||p.interpolated||dt>.075);
  const blocked=!!a&&pauses.some(q=>q.start<p.t-1e-7&&q.end>a.t+1e-7);
  if(a&&(dt<=0||z.x<=a.x||dt>maxGap+1e-7||blocked))flush();
  run.push({...z,t:p.t,st:p.st,bridge:run.length>0&&bridge,hit:inBand(p)});
 }
 flush();
 return runs.map(nodes=>{
  const slopes=nodes.slice(1).map((b,i)=>(b.y-nodes[i].y)/(b.x-nodes[i].x));
  const tangent=nodes.map((p,i)=>{
   if(i===0)return slopes[0]||0;if(i===nodes.length-1)return slopes.at(-1)||0;
   const a=slopes[i-1],b=slopes[i];return a*b<=0?0:2*a*b/(a+b);
  });
  const edges=nodes.slice(1).map((b,i)=>{
   const a=nodes[i],dx=(b.x-a.x)/3,lo=Math.min(a.y,b.y),hi=Math.max(a.y,b.y),bound=v=>Math.max(lo,Math.min(hi,v));
   return {a,b,c1:{x:a.x+dx,y:bound(a.y+tangent[i]*dx)},c2:{x:b.x-dx,y:bound(b.y-tangent[i+1]*dx)},bridge:b.bridge,hit:!b.bridge&&a.hit&&b.hit};
  });
  return {nodes,edges};
 });
}
const api={sample,frame,ease,polish,trace};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakMotion=api;
})(globalThis);

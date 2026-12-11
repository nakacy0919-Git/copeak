(function(root){'use strict';
const templates=[
{words:['I','really','want','to','visit','Canada.'],peaks:[0,4,1,-2,1,3],em:[1,5],end:-4,duration:3.2,note:'really と Canada を意識して、文末を自然に下げてみましょう。'},
{words:['I’d','like','to','study','abroad.'],peaks:[-1,2,-2,3,4],em:[3,4],end:-4,duration:2.8,note:'study abroad をひとまとまりにして、abroad の後半で下げてみましょう。'},
{words:['How','was','your','weekend?'],peaks:[3,0,-1,3],em:[0,3],end:-3,duration:2.2,note:'How と weekend に変化をつける練習。疑問文でも文脈によって語尾は変わります。'},
{words:['Do','you','like','music?'],peaks:[0,-1,2,1],em:[2],end:5,duration:2.1,note:'Yes/No 疑問文の上昇調を一例として練習しましょう。'},
{words:['She','speaks','English','very','well.'],peaks:[0,2,3,1,4],em:[2,4],end:-4,duration:2.8,note:'English と well を目立たせて、文末を落ち着かせましょう。'},
{words:['Could','you','help','me','please?'],peaks:[0,-1,3,-1,1],em:[2,4],end:4,duration:2.5,note:'依頼の文です。help を意識して、please の語尾を柔らかく上げる例です。'},
{words:['We','can','make','a','difference.'],peaks:[0,-2,2,-2,4],em:[2,4],end:-4,duration:2.7,note:'make と difference を中心に、弱く読む語との対比を意識しましょう。'},
{words:['Thank','you','for','your','help.'],peaks:[3,0,-2,-1,4],em:[0,4],end:-3,duration:2.4,note:'Thank と help に気持ちを込めて、最後は自然に下げてみましょう。'}
];
const quantile=(a,q)=>{const b=a.slice().sort((x,y)=>x-y);if(!b.length)return null;const i=(b.length-1)*q,k=Math.floor(i);return b[k]+(b[Math.min(k+1,b.length-1)]-b[k])*(i-k)};
function anchors(t){return [{u:0,v:0},...t.peaks.map((v,i)=>({u:(i+.5)/t.peaks.length,v})),{u:1,v:t.end}];}
function target(t,u){const p=anchors(t);u=Math.max(0,Math.min(1,u));for(let i=1;i<p.length;i++)if(u<=p[i].u){const a=p[i-1],b=p[i],x=(u-a.u)/(b.u-a.u),k=x*x*(3-2*x);return a.v+(b.v-a.v)*k;}return t.end;}
function smooth(frames){const good=frames.filter(f=>Number.isFinite(f.hz)&&f.hz>0);if(!good.length)return {base:null,points:[],range:null,voiced:0,confidence:null};
const base=quantile(good.map(f=>f.hz),.5),points=[];let prev=null,last=-1;
for(let i=0;i<frames.length;i++){const f=frames[i];if(!f.hz)continue;let st=12*Math.log2(f.hz/base);const around=frames.slice(Math.max(0,i-2),i+3).filter(g=>g.hz&&Math.abs(g.t-f.t)<.09).map(g=>12*Math.log2(g.hz/base));const mid=quantile(around,.5);if(around.length>=3&&Math.abs(st-mid)>7)st=mid;else if(around.length>=3)st=.35*st+.65*mid;
const dt=f.t-last;if(prev!==null&&dt<=.09)st=prev+.45*(st-prev);const gap=prev!==null&&dt>.065;points.push({t:f.t,st,breakBefore:prev!==null&&dt>.20,interpolated:gap&&dt<=.20});prev=st;last=f.t;}
const vals=points.map(p=>p.st);return {base,points,range:quantile(vals,.9)-quantile(vals,.1),voiced:good.length*.025,confidence:quantile(good.map(f=>f.confidence),.5)};}
function distance(t,points){const p=points.filter(x=>x.t<=t.duration);if(p.length<20)return null;return p.reduce((s,x)=>s+Math.abs(x.st-target(t,x.t/t.duration)),0)/p.length;}
const api={templates,anchors,target,smooth,distance};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakFlow=api;})(globalThis);

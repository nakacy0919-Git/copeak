/* V9 acoustic prominence: relative intensity, duration, pitch. Not syllable recognition or stress grading. */
(function(root){'use strict';
const q=(a,p)=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y),x=(s.length-1)*p,i=Math.floor(x);return s[i]+(s[Math.min(i+1,s.length-1)]-s[i])*(x-i);};
const empty=reason=>({ok:false,reason,points:[],regions:[],contrast:null,span:0,voiced:0});
function analyze(frames){
 if(!Array.isArray(frames)||frames.length>2500)return empty('測定データがありません');
 const data=frames.filter(p=>Number.isFinite(p.t)&&p.t>=0&&p.t<=60&&Number.isFinite(p.db)&&p.db>=-120&&p.db<=1).sort((a,b)=>a.t-b.t);
 const voiced=data.filter(p=>Number.isFinite(p.hz)&&p.hz>=60&&p.hz<=500&&p.confidence>=.65);
 if(voiced.length<12)return empty('音声をもう少し読み続けてください');
 const origin=voiced[0].t,end=voiced.at(-1).t,peak=q(voiced.map(p=>p.db),.9),gate=Math.max(-65,peak-26),base= q(voiced.map(p=>12*Math.log2(p.hz)),.5);
 if(peak<-60)return empty('マイク入力が小さすぎます');
 const a=data.filter(p=>p.t>=origin-.06&&p.t<=end+.06).map(p=>({...p,t:p.t-origin}));
 const points=a.map((p,i)=>{const near=a.slice(Math.max(0,i-2),i+3).filter(x=>Math.abs(x.t-p.t)<=.055);return {t:p.t,db:q(near.map(x=>x.db),.5)-peak,voiced:Number.isFinite(p.hz)&&p.confidence>=.65,st:Number.isFinite(p.hz)&&p.hz>0?12*Math.log2(p.hz)-base:null};});
 // Find local intensity peaks with a minimum separation and voiced evidence.
 const candidates=[];for(let i=1;i<points.length-1;i++){const p=points[i];if(p.db<Math.max(-16,gate-peak)||p.db<points[i-1].db||p.db<points[i+1].db)continue;
 const near=points.slice(Math.max(0,i-4),i+5).filter(x=>Math.abs(x.t-p.t)<=.1&&x.voiced);
 const left=points.slice(Math.max(0,i-12),i).filter(x=>p.t-x.t<=.30).map(x=>x.db),right=points.slice(i+1,i+13).filter(x=>x.t-p.t<=.30).map(x=>x.db);
 if(near.length>=3&&left.length>=3&&right.length>=3&&p.db-Math.max(Math.min(...left),Math.min(...right))>=2.5)candidates.push(i);}
 const kept=[];for(const i of candidates.sort((i,j)=>points[j].db-points[i].db||i-j)){if(kept.every(j=>Math.abs(points[j].t-points[i].t)>=.18))kept.push(i);}
 kept.sort((i,j)=>i-j);const regions=[];
 for(let k=0;k<kept.length;k++){const i=kept[k],p=points[i],threshold=Math.max(gate-peak,p.db-6);
 let l=i,h=i;const low=k?Math.floor((kept[k-1]+i)/2)+1:0,high=k+1<kept.length?Math.floor((i+kept[k+1])/2):points.length-1;
 while(l>low&&p.t-points[l-1].t<=.35&&points[l-1].db>=threshold&&points[l].t-points[l-1].t<=.075)l--;
 while(h<high&&points[h+1].t-p.t<=.35&&points[h+1].db>=threshold&&points[h+1].t-points[h].t<=.075)h++;
 const seg=points.slice(l,h+1),v=seg.filter(x=>x.voiced&&Number.isFinite(x.st));
 if(v.length<3)continue;
 const duration=points[h].t-points[l].t+.025;if(duration<.075)continue;
 regions.push({start:Math.max(0,points[l].t),end:Math.max(0,points[h].t+.025),peakTime:Math.max(0,p.t),duration,db:p.db,pitch:q(v.map(x=>x.st),.5)});
 }
 const contrast=q(voiced.map(p=>p.db),.9)-q(voiced.map(p=>p.db),.1);
 return {ok:true,reason:'音響的な強調候補（単語・音節の確定ではない）',points:points.filter(p=>p.t>=0),regions,contrast,span:end-origin+.025,voiced:voiced.length*.025};
}
const api={analyze};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakStress=api;
})(globalThis);

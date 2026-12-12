/* V10: measured low-energy pauses and acoustic rhythm evidence, not linguistic phrase boundaries. */
(function(root){'use strict';
const HOP=.025,MIN_PAUSE=.25;
const q=(a,p)=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y),k=(s.length-1)*p,i=Math.floor(k);return s[i]+(s[Math.min(i+1,s.length-1)]-s[i])*(k-i);};
const validPitch=p=>Number.isFinite(p.hz)&&p.hz>=60&&p.hz<=500&&Number.isFinite(p.confidence)&&p.confidence>=.65;
const validDb=p=>Number.isFinite(p.db)&&p.db>=-120&&p.db<=1;
const empty=reason=>({ok:false,reason,span:0,pauses:[],groups:[],unknown:[],intervals:[],pauseSeconds:null,activeSeconds:null,coverage:null,medianInterval:null,medianRegion:null});
function analyze(frames,stress){
 if(!Array.isArray(frames)||frames.length>2500)return empty('測定データがありません');
 const a=frames.filter(p=>p&&Number.isFinite(p.t)&&p.t>=0&&p.t<=60).sort((a,b)=>a.t-b.t);
 const v=a.filter(p=>validPitch(p)&&validDb(p));
 if(v.length<12)return empty('音声をもう少し読み続けてください');
 const origin=v[0].t,last=v.at(-1).t,span=last-origin+HOP,peak=q(v.map(p=>p.db),.9);
 if(peak<-60||span<.5)return empty('十分な発声が検出できません');
 const gate=Math.max(-65,peak-25),n=Math.min(2401,Math.round((last-origin)/HOP)+1),bins=Array.from({length:n},()=>null);
 // Unknown data must never be counted as silence. Prefer the nearest actual frame to each grid point.
 for(const p of a){const i=Math.round((p.t-origin)/HOP);if(i<0||i>=n||!validDb(p))continue;const dist=Math.abs(p.t-origin-i*HOP);if(dist>HOP*.5+1e-8)continue;if(!bins[i]||dist<bins[i].dist)bins[i]={p,dist};}
 const states=bins.map(x=>!x?'unknown':x.p.db<gate&&!validPitch(x.p)?'quiet':'sound');
 const runs=[];for(let i=0;i<states.length;){let j=i+1;while(j<states.length&&states[j]===states[i])j++;runs.push({kind:states[i],start:i*HOP,end:Math.min(span,j*HOP),duration:Math.min(span,j*HOP)-i*HOP});i=j;}
 const pauses=runs.filter(p=>p.kind==='quiet'&&p.duration>=MIN_PAUSE-1e-8),unknown=runs.filter(p=>p.kind==='unknown');
 const observed=states.filter(x=>x!=='unknown').length,coverage=observed/n;
 if(coverage<.65)return {...empty('測定の欠損が多いためリズム分析を保留'),coverage,span,unknown};
 const breaks=[...pauses,...unknown].sort((a,b)=>a.start-b.start),groups=[];let start=0;
 for(const b of breaks){if(b.start-start>=.075-1e-8)groups.push({start,end:b.start,duration:b.start-start});start=b.end;}
 if(span-start>=.075-1e-8)groups.push({start,end:span,duration:span-start});
 const pauseSeconds=pauses.reduce((s,p)=>s+p.duration,0),unknownSeconds=unknown.reduce((s,p)=>s+p.duration,0);
 const regions=(stress?.ok&&Array.isArray(stress.regions)?stress.regions:[]).filter(p=>Number.isFinite(p.peakTime)&&p.peakTime>=0&&p.peakTime<=span&&Number.isFinite(p.duration)&&p.duration>0).sort((a,b)=>a.peakTime-b.peakTime);
 const intervals=[];for(let i=1;i<regions.length;i++){const a=regions[i-1].peakTime,b=regions[i].peakTime;if(b>a&&groups.some(g=>a>=g.start&&b<g.end))intervals.push({start:a,end:b,duration:b-a});}
 return {ok:true,reason:'音響的な区間・低エネルギー休止の参考測定',span,origin,pauses,groups,unknown,intervals,pauseSeconds,activeSeconds:Math.max(0,span-pauseSeconds-unknownSeconds),coverage,medianInterval:q(intervals.map(p=>p.duration),.5),medianRegion:q(regions.map(p=>p.duration),.5),gate};
}
const guides=[
 'I really want to visit Canada.｜ひとまとまりで読む練習。to は軽く短く。',
 'I’d like to study abroad.｜study abroad をひとまとまりに。',
 'How was your weekend?｜was your を軽くつなぐ。',
 'Do you like music?｜Do you を軽くつなぐ。',
 'She speaks English very well.｜very well をひとまとまりに。',
 'Could you help me please?｜help を意識し、you や me は文脈に合わせて軽く。',
 'We can make a difference.｜can や a を軽く、make と difference を意識。',
 'Thank you for your help.｜for your を軽くつなぐ。'
];
const api={analyze,guides};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakRhythm=api;
})(globalThis);
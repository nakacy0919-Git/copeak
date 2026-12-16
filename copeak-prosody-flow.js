(function(root){'use strict';
const templates=[
{words:['I','really','want','to','visit','Canada.'],peaks:[-2,4,0,-3,1,5],em:[1,5],end:-4,duration:3.0,model:true,modelDuration:2.02,modelCenters:[.05,.18,.33,.43,.57,.82],modelProfile:[9.68,10.09,10.68,10.89,9.89,7.27,3.8,.84,-.77,-1.08,-.43,.72,1.74,2.29,2.49,2.3,1.47,.21,-.94,-1.64,-1.98,-2.24,-2.6,-3.1,-3.81,-4.74,-5.52,-5.89,-5.97,-5.9,-5.63,-5.12,-4.45,-3.69,-2.88,-2.08,-1.44,-1.18,-1.31,-1.51,-1.59],note:'普通に希望を伝える：I と to は軽く、Canada を中心に文末を自然に下げる。really や visit に軽い変化があってもよい。'},
{words:['I’d','like','to','study','abroad.'],peaks:[-1,2,-2,3,4],em:[3,4],end:-4,duration:2.8,note:'study abroad をひとまとまりにして、abroad の後半で下げてみましょう。'},
{words:['How','was','your','weekend?'],peaks:[3,0,-1,3],em:[0,3],end:-3,duration:2.2,note:'How と weekend に変化をつける練習。疑問文でも文脈によって語尾は変わります。'},
{words:['Do','you','like','music?'],peaks:[0,-1,2,1],em:[2],end:5,duration:2.1,note:'Yes/No 疑問文の上昇調を一例として練習しましょう。'},
{words:['She','speaks','English','very','well.'],peaks:[0,2,3,1,4],em:[2,4],end:-4,duration:2.8,note:'English と well を目立たせて、文末を落ち着かせましょう。'},
{words:['Could','you','help','me','please?'],peaks:[0,-1,3,-1,1],em:[2,4],end:4,duration:2.5,note:'依頼の文です。help を意識して、please の語尾を柔らかく上げる例です。'},
{words:['We','can','make','a','difference.'],peaks:[0,-2,2,-2,4],em:[2,4],end:-4,duration:2.7,note:'make と difference を中心に、弱く読む語との対比を意識しましょう。'},
{words:['Thank','you','for','your','help.'],peaks:[3,0,-2,-1,4],em:[0,4],end:-3,duration:2.4,note:'Thank と help に気持ちを込めて、最後は自然に下げてみましょう。'}
];
templates.push(...[{"topic":"School presentation","context":"A classmate is nervous before a presentation.","words":["Take","your","time,","and","speak","clearly."],"em":[2,5],"breaks":[2],"peaks":[-1,0,3,-2,1,4],"end":-3,"duration":2.52,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"},{"topic":"School presentation","context":"Your friend is afraid of making a mistake.","words":["If","you","make","a","mistake,","just","keep","going."],"em":[4,7],"breaks":[4],"peaks":[-1,-2,1,-2,3,-1,1,4],"end":-3,"duration":3.36,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"},{"topic":"Travel","context":"A visitor asks you for directions.","words":["When","you","reach","the","station,","turn","left."],"em":[4,6],"breaks":[4],"peaks":[0,-2,1,-2,3,1,4],"end":-3,"duration":2.94,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"},{"topic":"Travel","context":"You are checking whether a seat is free.","words":["Excuse","me,","is","this","seat","taken?"],"em":[0,4,5],"breaks":[1],"peaks":[3,-1,-1,0,3,4],"end":3,"duration":2.52,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"},{"topic":"Friendship","context":"A friend has helped you with your homework.","words":["I","couldn't","have","done","it","without","your","help."],"em":[3,7],"breaks":[],"peaks":[-1,1,-2,3,-2,1,-2,4],"end":-3,"duration":3.36,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"},{"topic":"Friendship","context":"You want to encourage someone after a loss.","words":["You","did","your","best,","and","that","matters."],"em":[3,6],"breaks":[3],"peaks":[-2,0,-2,4,-2,0,3],"end":-3,"duration":2.94,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"},{"topic":"Global issues","context":"You are discussing the environment with classmates.","words":["If","we","work","together,","we","can","make","a","difference."],"em":[3,8],"breaks":[3],"peaks":[-1,-2,1,4,-2,-2,1,-2,4],"end":-3,"duration":3.78,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"},{"topic":"Global issues","context":"You are giving a short speech about the future.","words":["Small","actions","today","can","change","our","future."],"em":[1,2,4,6],"breaks":[],"peaks":[1,3,2,-2,3,-2,4],"end":-3,"duration":2.94,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"},{"topic":"Everyday conversation","context":"Someone thinks your birthday is on Friday.","words":["My","birthday","is","on","Saturday,","not","Friday."],"em":[4,6],"breaks":[4],"peaks":[-2,1,-2,-2,5,1,4],"end":-3,"duration":2.94,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"},{"topic":"Everyday conversation","context":"You are inviting a friend to a school event.","words":["Would","you","like","to","join","us","after","school?"],"em":[4,7],"breaks":[],"peaks":[-1,-2,1,-2,3,-2,1,4],"end":3,"duration":3.36,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"},{"topic":"Learning English","context":"You explain why you practice speaking English.","words":["The","more","I","practice,","the","more","confident","I","become."],"em":[3,6,8],"breaks":[3],"peaks":[-2,1,-2,3,-2,1,4,-2,3],"end":-3,"duration":3.78,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"},{"topic":"International exchange","context":"You meet a student from another country.","words":["Although","we","speak","different","languages,","we","can","learn","together."],"em":[4,7,8],"breaks":[4],"peaks":[0,-2,1,2,4,-2,-2,2,4],"end":-3,"duration":3.78,"note":"文脈に合わせて強調語を意識し、自然に読みましょう。"}]);
// Authored short passage: each sentence has its own illustrative practice target.
const passageTemplates=[
 {words:['Last','Sunday,','I','went','to','the','park.'],peaks:[1,4,-2,1,-2,-2,4],em:[1,6],end:-4,duration:3.3,note:'Sunday と park を意識し、to the は軽くつなげましょう。'},
 {words:['I','walked','with','my','best','friend.'],peaks:[-2,3,-1,-2,3,4],em:[1,5],end:-4,duration:3,note:'walked と friend を少し明瞭に。with my は軽くつなぎましょう。'},
 {words:['We','had','a','wonderful','time','together.'],peaks:[-1,1,-2,5,2,3],em:[3,5],end:-4,duration:3.4,note:'wonderful に気持ちを込め、together の語尾を自然に下げましょう。'}
];
// Teacher-authored practice contours: illustrative targets, not universal phonetic norms.
// Select the intended meaning before recording. Never select a target from the learner or model recording.
const canadaPatterns=[
 {id:'neutral',label:'普通に希望を伝える',peaks:[-2,4,0,-3,1,5],em:[1,5],end:-4,note:'really は気持ちを込めて、Canada は文の中心として自然に下げよう。I と to は軽く。'},
 {id:'enthusiasm',label:'本当に行きたい！',peaks:[-2,5,0,-3,1,4],em:[1,5],end:-4,note:'really を目立たせ、Canada にも自然な変化をつけよう。強調は高さだけでなく長さ・明瞭さでも伝わる。'},
 {id:'subject',label:'ほかの人でなく私が',peaks:[5,1,0,-2,0,1],em:[0],end:-3,note:'「私が」という対比を伝える場面だけ I を強調する。後ろの語をすべて高く読む必要はない。'}
];
function practiceTemplate(index,mode='neutral'){
 const t=templates[index];if(!t)return templates[0];if(index!==0)return t;
 const p=canadaPatterns.find(x=>x.id===mode)||canadaPatterns[0];
 return {...t,...p,wordCenters:[.06,.23,.40,.50,.65,.82]};
}
const quantile=(a,q)=>{const b=a.slice().sort((x,y)=>x-y);if(!b.length)return null;const i=(b.length-1)*q,k=Math.floor(i);return b[k]+(b[Math.min(k+1,b.length-1)]-b[k])*(i-k)};
function anchors(t){return [{u:0,v:0},...t.peaks.map((v,i)=>({u:t.wordCenters?.[i]??(i+.5)/t.peaks.length,v})),{u:1,v:t.end}];}
function target(t,u){u=Math.max(0,Math.min(1,u));const p=anchors(t);for(let i=1;i<p.length;i++)if(u<=p[i].u){const a=p[i-1],b=p[i],x=(u-a.u)/(b.u-a.u),k=x*x*(3-2*x);return a.v+(b.v-a.v)*k;}return t.end;}
function smooth(frames){
const raw=frames.filter(f=>Number.isFinite(f.hz)&&f.hz>=60&&f.hz<=800&&Number.isFinite(f.confidence)&&f.confidence>=.65);
const empty={base:null,points:[],range:null,voiced:0,confidence:null,span:0,coverage:0};if(!raw.length)return empty;
const log=f=>12*Math.log2(f.hz),baseLog=quantile(raw.map(log),.5),clean=[];let corrected=0;
for(let i=0;i<raw.length;i++){const f=raw[i];let v=log(f);
const left=raw.slice(Math.max(0,i-8),i).filter(g=>f.t-g.t<=.20).map(log),right=raw.slice(i+1,i+9).filter(g=>g.t-f.t<=.20).map(log);
const nearby=[...left,...right],local=quantile(nearby,.5);
// Correct an octave only when both sides independently support the same register.
if(left.length>=3&&right.length>=3){const l=quantile(left,.5),r=quantile(right,.5),delta=v-(l+r)/2,oct=Math.round(delta/12);if(Math.abs(l-r)<2.5&&Math.abs(oct)===1&&Math.abs(delta-oct*12)<2){v-=oct*12;corrected++;}}
if(nearby.length>=4&&Math.abs(v-local)>8)continue;
if(Math.abs(v-baseLog)>11&&Math.abs(v-baseLog)<26&&f.confidence<.93)continue;
clean.push({...f,v});}
if(!clean.length)return empty;
const center=quantile(clean.map(f=>f.v),.5),origin=clean[0].t,points=[];let prev=null,last=-1;
for(let i=0;i<clean.length;i++){const f=clean[i],t=f.t-origin,neighbors=clean.slice(Math.max(0,i-3),i+4).filter(g=>Math.abs(g.t-f.t)<=.11).map(g=>g.v-center);let st=.4*(f.v-center)+.6*quantile(neighbors,.5);const dt=t-last;if(prev!==null&&dt<=.09)st=prev+.52*(st-prev);const gap=prev!==null&&dt>.065;points.push({t,st,breakBefore:prev!==null&&dt>.26,interpolated:gap&&dt<=.26});prev=st;last=t;}
const vals=points.map(p=>p.st),span=points.at(-1).t+.025,voiced=clean.length*.025;return {base:2**(center/12),points,range:quantile(vals,.9)-quantile(vals,.1),voiced,confidence:quantile(clean.map(f=>f.confidence),.5),span,coverage:Math.min(1,voiced/Math.max(.025,span)),corrected,origin};}
function evaluate(t,d,final=false){
const span=d.span||0,duration=final?span:Math.max(t.duration,span);
// Duration is only a plausibility guard, never a word-completeness claim.
const minDuration=Math.max(.65,t.duration*.40,t.words.length*.18);
if(final&&span<minDuration)return {ok:false,reason:'発声が短すぎます。英文を最後まで読み直してください。',duration:t.duration};
if(d.points.length<24||span<.65||d.coverage<.20||d.confidence<.68)return {ok:false,reason:"声の検出量が不足しています。マイク位置を確認して、もう一度読んでください。",duration};
const bins=Array.from({length:16},()=>[]);for(const p of d.points){const u=Math.max(0,Math.min(.9999,p.t/duration));bins[Math.floor(u*16)].push({u,st:p.st});}
const used=bins.filter(x=>x.length>=2).map(x=>({u:quantile(x.map(p=>p.u),.5),st:quantile(x.map(p=>p.st),.5)}));
const expected=final?16:Math.max(1,Math.ceil(16*Math.min(1,span/duration)));
if(used.length<Math.max(4,Math.ceil(expected*(final?.625:.42))))return {ok:false,reason:"比較できる区間が不足しています。",duration};
// Three fixed, monotonic timing variants allow a small early/late global timing difference.
// No word-level alignment, arbitrary per-frame fitting, or score based on synthetic demo.
const candidates=final?[0,-.06,.06]:[0];
function compareTiming(warp){
 const shifted=u=>Math.max(0,Math.min(1,u+warp*Math.sin(Math.PI*u)));
 const x=used.map(p=>target(t,shifted(p.u))),y=used.map(p=>p.st);
 const gm=quantile(x,.5),lm=quantile(y,.5),offset=gm-lm,tolerance=2.5;
 const checks=used.map((p,i)=>({...p,targetU:shifted(p.u),error:Math.abs(p.st+offset-x[i])}));
 const error=checks.reduce((s,p)=>s+p.error,0)/checks.length,hits=checks.filter(p=>p.error<=tolerance).length,zone=hits/checks.length;
 const mx=x.reduce((a,b)=>a+b,0)/x.length,my=y.reduce((a,b)=>a+b,0)/y.length;
 let cov=0,vx=0,vy=0;for(let i=0;i<x.length;i++){const a=x[i]-mx,b=y[i]-my;cov+=a*b;vx+=a*a;vy+=b*b;}
 const shape=vx>1e-6&&vy>1e-6?Math.max(0,Math.min(1,cov/Math.sqrt(vx*vy))):0;
 const gr=quantile(x,.9)-quantile(x,.1),lr=quantile(y,.9)-quantile(y,.1),ratio=gr>.5?lr/gr:0;
 const range=Math.max(0,Math.min(1,ratio/.65,1.6/Math.max(.01,ratio)));
 const score=Math.max(0,Math.round(100*(.55*zone+.30*shape+.15*range)-(warp?3:0)));
 const capped=lr<.75&&gr>1.5?Math.min(score,45):score;
 return {ok:true,score:capped,zoneScore:Math.round(zone*100),shapeScore:Math.round(shape*100),rangeScore:Math.round(range*100),error,offset,tolerance,hits,count:checks.length,checks,duration,final,timingWarp:warp,reason:final?"目標帯・上下の流れ・抑揚幅の参考評価":"音読中の暫定値"};
}
return candidates.map(compareTiming).reduce((best,p)=>p.score>best.score?p:best);}

function distance(t,points){const p=points.filter(x=>x.t<=t.duration);if(p.length<20)return null;return p.reduce((s,x)=>s+Math.abs(x.st-target(t,x.t/t.duration)),0)/p.length;}
function modelTarget(t,u){const a=t.modelProfile;if(!a?.length)return null;const p=Math.max(0,Math.min(1,u))*(a.length-1),i=Math.floor(p),k=p-i;return a[i]+(a[Math.min(i+1,a.length-1)]-a[i])*k;}
function demoPoints(t,progress){if(!t.model||!t.modelProfile)return [];const u=Math.max(0,Math.min(1,progress)),duration=t.modelDuration;const pts=Array.from({length:Math.floor(u*160)+1},(_,i)=>({t:i/160*duration,st:modelTarget(t,i/160)}));if(u>0&&u*160%1>1e-8)pts.push({t:u*duration,st:modelTarget(t,u)});return pts;}
// Display-only smoothing, never used by evaluate; no bridging of long silence.
function displayContour(points){return points.map((p,i)=>{let sum=0,w=0;for(let j=Math.max(0,i-3);j<=Math.min(points.length-1,i+3);j++){const q=points[j],dt=Math.abs(q.t-p.t);if(dt>.085)continue;let separated=false;for(let k=Math.min(i,j)+1;k<=Math.max(i,j);k++)if(points[k].breakBefore||points[k].interpolated){separated=true;break;}if(separated)continue;const weight=1-dt/.1;sum+=q.st*weight;w+=weight;}return {...p,st:w?sum/w:p.st};});}
const api={templates,passageTemplates,canadaPatterns,practiceTemplate,anchors,target,modelTarget,smooth,distance,evaluate,demoPoints,displayContour};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakFlow=api;})(globalThis);

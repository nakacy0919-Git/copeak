const assert = require('node:assert/strict');
const engine = require('../copeak-prosody-engine.js');
const sr=8000;
function tone(base,pattern,seconds=2){
  return Float32Array.from({length:sr*seconds},(_,i)=>{
    const t=i/sr,k=Math.min(pattern.length-1,Math.floor(t/seconds*pattern.length));
    let phase=0;
    for(let j=0;j<k;j++)phase+=base*2**(pattern[j]/12)*seconds/pattern.length;
    phase+=base*2**(pattern[k]/12)*(t-k*seconds/pattern.length);
    return .3*Math.sin(2*Math.PI*phase);
  });
}
const a=engine.analyze(tone(120,[0,4,1,-2]),sr);
const b=engine.analyze(tone(240,[0,4,1,-2]),sr);
const c=engine.analyze(tone(120,[0,-4,-1,2]),sr);
assert.ok(a.ok && b.ok && c.ok);
assert.ok(Math.abs(b.baseHz/a.baseHz-2)<.03);
const matched=engine.compare(a,b), reversed=engine.compare(a,c);
assert.ok(matched.pitchContourSimilarity>90);
assert.ok(reversed.pitchContourSimilarity<matched.pitchContourSimilarity-15);
const silent=engine.analyze(new Float32Array(sr*2),sr);
assert.equal(silent.ok,false);
assert.equal(engine.compare(a,silent).ok,false);
console.log({matched:matched.pitchContourSimilarity,reversed:reversed.pitchContourSimilarity,silenceRejected:!silent.ok});

assert.equal(engine.version,'0.2.0');
assert.equal(engine.compare({...a,frames:[]},b).ok,false);
assert.equal(engine.compare({...a,frames:a.frames.map(x=>({...x,st:Infinity}))},b).ok,false);
assert.equal(engine.compare(a,engine.analyze(tone(120,[0,4,1,-2],5),sr)).ok,false);
assert.equal(engine.compare(engine.analyze(tone(120,[0,0,0,0]),sr),b).ok,false);
assert.equal(engine.analyze(Float32Array.from(tone(120,[0,4,1,-2]),v=>v>0?1:-1),sr).ok,false);
assert.throws(()=>engine.analyze(Float32Array.from({length:16000},()=>NaN),sr));
assert.throws(()=>engine.analyze(new Float32Array(16000),100000));
assert.throws(()=>engine.analyze(new Float32Array(sr*61),sr));
assert.throws(()=>engine.analyze(new Array(16000).fill(0),sr));
console.log('Hardening checks passed');

const liveTone=(hz,sampleRate=48000)=>Float32Array.from({length:4096},(_,i)=>.3*Math.sin(2*Math.PI*hz*i/sampleRate));
assert.ok(Math.abs(engine.liveFrame(liveTone(120),48000).hz-120)<2);
assert.ok(Math.abs(engine.liveFrame(liveTone(240),48000).hz-240)<2);
assert.equal(engine.liveFrame(new Float32Array(4096),48000),null);
assert.equal(engine.liveFrame(Float32Array.from(liveTone(120),x=>x>0?1:-1),48000),null);
assert.equal(engine.liveFrame(new Float32Array(4096).fill(NaN),48000),null);
assert.equal(engine.liveFrame(new Float32Array(128),48000),null);
assert.equal(engine.liveFrame(liveTone(120),0),null);
console.log('Live pitch frame checks passed');

const flow=require('../copeak-prosody-flow.js');
assert.equal(flow.templates.length,20);
for(const t of flow.templates){assert.equal(t.words.length,t.peaks.length);assert.ok(Number.isFinite(flow.target(t,.5)));}
const frames=Array.from({length:100},(_,i)=>({t:i*.025,hz:i>=40&&i<55?null:120*2**(Math.sin(i/20)/12),confidence:.9}));
const a2=flow.smooth(frames),b2=flow.smooth(frames.map(f=>({...f,hz:f.hz===null?null:f.hz*2})));
assert.ok(Math.abs(a2.range-b2.range)<.001);
assert.ok(a2.points.some(p=>p.breakBefore));
assert.equal(flow.smooth([]).base,null);
assert.equal(flow.distance(flow.templates[0],[]),null);
assert.ok(Number.isFinite(flow.distance(flow.templates[0],a2.points)));
console.log('Studio flow checks passed');

const tmpl={words:['I','really','want','to','visit','Canada.'],peaks:[0,4,1,-2,1,3],end:-4,duration:3.2};
function shaped(base,seconds,invert=false){return Array.from({length:Math.round(seconds/.025)},(_,i)=>({t:i*.025,hz:base*2**((invert?-1:1)*flow.target(tmpl,i*.025/seconds)/12),confidence:.95}));}
const good3=flow.evaluate(tmpl,flow.smooth(shaped(120,3.2)),true),slow3=flow.evaluate(tmpl,flow.smooth(shaped(240,5.8)),true),bad3=flow.evaluate(tmpl,flow.smooth(shaped(120,3.2,true)),true);
assert.ok(good3.ok&&good3.score>=90);
assert.ok(slow3.ok&&Math.abs(slow3.score-good3.score)<6);
assert.ok(bad3.ok&&bad3.score<good3.score-15);
assert.equal(flow.evaluate(tmpl,flow.smooth([]),true).ok,false);
assert.equal(flow.evaluate(tmpl,flow.smooth(shaped(120,3.2).filter((_,i)=>i%10===0)),true).ok,false);
const spikes=shaped(120,3.2).map((p,i)=>i>=45&&i<49?{...p,hz:p.hz*2,confidence:.8}:p);
assert.ok(flow.smooth(spikes).range<12);
assert.ok(engine.scanLive(tone(120,[0,4,1,-2]),8000).filter(p=>p.hz).length>50);
assert.ok(engine.scanLive(new Float32Array(16000),8000).every(p=>p.hz===null));
console.log('V3 score timing robustness passed',good3.score,slow3.score,bad3.score);

const game=flow.evaluate(tmpl,flow.smooth(shaped(120,3.2)),true);
assert.equal(game.zoneScore,Math.round(100*game.hits/game.count));
assert.ok(game.checks.every(p=>Number.isFinite(p.error)));
assert.equal(game.tolerance,2.5);
assert.ok(game.count<=16&&game.count>=7);
assert.ok(flow.evaluate(tmpl,flow.smooth(shaped(240,5.8)),true).score>=90);
assert.ok(flow.evaluate(tmpl,flow.smooth(shaped(120,3.2,true)),true).score<game.score);
console.log('V4 zone scoring checks passed',game.score,game.hits,game.count);

const model5=flow.templates[0];
assert.equal(model5.model,true);
assert.equal(model5.modelProfile.length,41);
assert.equal(flow.demoPoints(model5,0).length,1);
const dp=flow.demoPoints(model5,.57);
assert.ok(Math.abs(dp.at(-1).t-model5.modelDuration*.57)<1e-8);
assert.ok(dp.every(p=>Math.abs(p.st-flow.modelTarget(model5,p.t/model5.modelDuration))<1e-8));
assert.equal(flow.demoPoints(flow.templates[1],1).length,0);
assert.ok(Math.abs(flow.demoPoints(model5,1).at(-1).t-2.02)<1e-8);
console.log('V5 demo timing and model curve checks passed');

const neutral6=flow.practiceTemplate(0,'neutral'), emph6=flow.practiceTemplate(0,'enthusiasm'), contrast6=flow.practiceTemplate(0,'subject');
assert.ok(flow.target(neutral6,.82)>flow.target(neutral6,.06));
assert.ok(flow.target(emph6,.23)>flow.target(emph6,.06));
assert.ok(flow.target(contrast6,.06)>flow.target(contrast6,.82));
assert.ok(flow.target(neutral6,1)<flow.target(neutral6,.82));
assert.equal(flow.target({...neutral6,modelProfile:[100,200]},.23),flow.target(neutral6,.23));
assert.equal(flow.target({...neutral6,profile:[100,200]},.23),flow.target(neutral6,.23));
assert.ok(Math.abs(flow.modelTarget(neutral6,0)-flow.target(neutral6,0))>5);
assert.equal(flow.practiceTemplate(1,'subject'),flow.templates[1]);
for(const t of [neutral6,emph6,contrast6]){const s=flow.smooth(Array.from({length:120},(_,i)=>({t:i*.025,hz:120*2**(flow.target(t,i/120)/12),confidence:.95})));const score=flow.evaluate(t,s,true);assert.ok(score.ok&&score.score>=90);}
console.log('V6 independent context guides passed');

const t7=flow.practiceTemplate(0),make7=(fn,d=3,base=150)=>Array.from({length:Math.round(d/.025)},(_,i)=>({t:i*.025,hz:base*2**(fn(i*.025/d)/12),confidence:.95}));
const good7=flow.evaluate(t7,flow.smooth(make7(u=>flow.target(t7,u))),true),flat7=flow.evaluate(t7,flow.smooth(make7(()=>0)),true),inv7=flow.evaluate(t7,flow.smooth(make7(u=>-flow.target(t7,u))),true),short7=flow.evaluate(t7,flow.smooth(make7(u=>flow.target(t7,u),.85)),true);
assert.ok(good7.ok&&good7.score>=90);
assert.ok(flat7.ok&&flat7.score<=45);
assert.ok(inv7.ok&&inv7.score<good7.score-25);
assert.equal(short7.ok,false);
const octave7=make7(()=>0).map((p,i)=>i>=50&&i<=52?{...p,hz:p.hz*2}:p);
const fixed7=flow.smooth(octave7);
assert.equal(fixed7.corrected,3);
assert.ok(fixed7.range<.1);
assert.equal(fixed7.points.length,octave7.length);
const realChange=flow.smooth(make7(u=>u<.5?0:12));
assert.ok(realChange.range>10);
const dp7=flow.displayContour(a2.points);
assert.equal(dp7.length,a2.points.length);
assert.equal(dp7.filter(p=>p.breakBefore).length,a2.points.filter(p=>p.breakBefore).length);
assert.equal(flow.evaluate(t7,flow.smooth(make7(u=>flow.target(t7,u),3,300)),true).score,good7.score);
console.log('V7 score reliability and octave/display checks passed',JSON.stringify({target:good7.score,flat:flat7.score,inverse:inv7.score,short:short7.ok,corrected:fixed7.corrected}));

const A8=require('../copeak-prosody-align.js'),w8=['I','really','want','to','visit','Canada.'];
assert.equal(A8.align(w8,'I really want to visit Canada').complete,true);
assert.equal(A8.align(w8,'I really','want to').confirmed,2);
assert.equal(A8.align(w8,'I really','want to').provisional,2);
assert.equal(A8.align(w8,'I really want Canada').confirmed,4);
assert.equal(A8.align(w8,'I really want Canada').complete,false);
assert.equal(A8.align(w8,'I really really want to visit Canada').extras,1);
assert.equal(A8.align(["I’d","like","to","study","abroad."],"I would like to study abroad").complete,true);
assert.equal(A8.align(['go','go'],'go').confirmed,1);
assert.equal(A8.align(w8,'','').confirmed,0);
assert.equal(A8.align(w8,'I really want to visit','Canada').complete,false);
assert.equal(A8.supported(function Remote(){}),false);
assert.throws(()=>A8.session(function Remote(){},{kind:'audio',readyState:'live'},w8,()=>{}));
class Local8{static available(){return Promise.resolve('available')}get processLocally(){return this.local}set processLocally(v){this.local=v}start(track){this.track=track;Local8.last=this;this.onstart()}stop(){this.onend()}abort(){}}
let events8=[];const sess8=A8.session(Local8,{kind:'audio',readyState:'live'},w8,v=>events8.push(v));
assert.equal(Local8.last.processLocally,true);
Local8.last.onresult({results:[Object.assign([{transcript:'I really'}],{isFinal:true}),Object.assign([{transcript:'want to'}],{isFinal:false})]});
assert.equal(events8.at(-1).confirmed,2);assert.equal(events8.at(-1).provisional,2);
Local8.last.onresult({results:[Object.assign([{transcript:'I really'}],{isFinal:true}),Object.assign([{transcript:'want to visit Canada'}],{isFinal:true})]});
assert.equal(events8.at(-1).complete,true);sess8.finish();assert.equal(events8.at(-1).state,'finished');
console.log('V8 local-only word evidence checks passed');

const S9=require('../copeak-prosody-stress.js');
const energy9=engine.frameEnergy(liveTone(120),48000),quiet9=engine.frameEnergy(Float32Array.from(liveTone(120),x=>x*.1),48000);
assert.ok(Math.abs(energy9-quiet9-20)<.1);
assert.equal(engine.frameEnergy(new Float32Array(4096).fill(NaN),48000),null);
assert.ok(engine.frameEnergy(new Float32Array(4096),48000)<-100);
assert.ok(engine.scanLive(tone(120,[0,4,1,-2]),8000).every(x=>Number.isFinite(x.db)));
const e9=Array.from({length:120},(_,i)=>{const t=i*.025,amp=Math.max(-42,-16-90*(t-.6)**2,-9-90*(t-1.65)**2);return {t,db:amp,hz:150,confidence:.95};});
const s9=S9.analyze(e9),s9b=S9.analyze(e9.map(p=>({...p,db:p.db-10,hz:p.hz*2})));
assert.ok(s9.ok&&s9.regions.length>=2);
assert.ok(Math.abs(s9.contrast-s9b.contrast)<.001);
assert.equal(s9.regions.length,s9b.regions.length);
assert.ok(s9.regions.every(p=>p.duration>=.075&&Number.isFinite(p.pitch)));
assert.equal(S9.analyze(e9.map(p=>({...p,hz:null}))).ok,false);
assert.equal(S9.analyze([]).ok,false);
assert.equal(S9.analyze(e9.map(p=>({...p,db:-90}))).ok,false);
const unvoiced9=e9.map(p=>({...p,hz:p.t>.4&&p.t<.8?null:p.hz,confidence:p.t>.4&&p.t<.8?null:p.confidence}));
assert.ok(S9.analyze(unvoiced9).regions.every(p=>Math.abs(p.peakTime-.6)>.08));
console.log('V9 relative energy and prominence evidence checks passed',JSON.stringify({contrast:s9.contrast,regions:s9.regions.length}));

assert.equal(S9.analyze(e9.map(p=>({...p,db:-20}))).regions.length,0);
assert.equal(S9.analyze(e9.map(p=>({...p,db:-20+p.t}))).regions.length,0);
console.log('V9 constant and gradual energy controls passed');

const R10=require('../copeak-prosody-rhythm.js');
const rFrames=Array.from({length:160},(_,i)=>{const quiet=i>=48&&i<64||i>=100&&i<106;return {t:i*.025,db:quiet?-85:-18,hz:quiet?null:150,confidence:quiet?null:.95};});
const rs=R10.analyze(rFrames,{ok:true,regions:[{peakTime:.3,duration:.12},{peakTime:.8,duration:.2},{peakTime:2,duration:.13},{peakTime:2.6,duration:.15}]});
assert.ok(rs.ok);assert.equal(rs.pauses.length,1);assert.ok(Math.abs(rs.pauseSeconds-.4)<.001);assert.equal(rs.groups.length,2);assert.equal(rs.intervals.length,2);assert.ok(Math.abs(rs.medianInterval-.55)<.001);
const gap=R10.analyze(rFrames.filter((_,i)=>i<48||i>=64));assert.ok(gap.ok);assert.equal(gap.pauses.length,0);assert.equal(gap.unknown.length,1);assert.ok(Math.abs(gap.unknown[0].duration-.4)<.001);
const padded=[...Array.from({length:20},(_,i)=>({t:i*.025,db:-90,hz:null})),...rFrames.map(p=>({...p,t:p.t+.5})),...Array.from({length:20},(_,i)=>({t:4.5+i*.025,db:-90,hz:null}))];assert.ok(Math.abs(R10.analyze(padded).span-rs.span)<.001);
assert.equal(R10.analyze(rFrames.map(p=>({...p,db:p.db-8,hz:p.hz?p.hz*2:null}))).pauses.length,1);
assert.equal(R10.analyze(rFrames.filter((_,i)=>i%3===0)).ok,false);
assert.equal(R10.analyze([]).ok,false);
assert.equal(R10.analyze(rFrames.map(p=>({...p,hz:null}))).ok,false);
assert.equal(R10.analyze(rFrames.map(p=>({...p,hz:150,confidence:.95,db:-18}))).pauses.length,0);
assert.equal(R10.guides.length,8);
console.log('V10 rhythm and missing-data controls passed',JSON.stringify({pause:rs.pauseSeconds,groups:rs.groups.length,interval:rs.medianInterval,unknown:gap.unknown.length}));

const A11=require('../copeak-prosody-assessment.js'),t11=flow.practiceTemplate(0);
const input11={template:t11,pitch:{ok:true,score:92,count:16,shapeScore:90,rangeScore:90},signal:{coverage:.8,confidence:.93,range:5},stress:{ok:true,contrast:12},rhythm:{ok:true,coverage:1,pauses:[]},hasAudio:true,offline:true};
const eval11=patch=>A11.assess({...input11,...patch});
assert.equal(eval11({}).state,'good');
assert.equal(eval11({}).score,92);
assert.ok(eval11({}).label.includes('全文未確認'));
assert.equal(eval11({signal:{...input11.signal,coverage:.3}}).showScore,false);
assert.equal(eval11({signal:{...input11.signal,confidence:.7}}).showScore,false);
assert.equal(eval11({rhythm:{ok:true,coverage:.7,pauses:[]}}).showScore,false);
assert.equal(eval11({words:{state:'finished',complete:false,confirmed:3,total:6}}).state,'hold');
assert.equal(eval11({words:{state:'finishing'}}).state,'processing');
assert.ok(eval11({words:{state:'finished',complete:true,confirmed:6,total:6}}).label.includes('単語照合済み'));
assert.equal(eval11({words:{state:'unavailable'}}).score,92);
assert.equal(eval11({demo:true}).showScore,false);
assert.equal(eval11({refining:true}).showScore,false);
assert.equal(eval11({active:true}).state,'live');
assert.equal(eval11({rhythm:{ok:true,coverage:1,pauses:[{duration:.8}]}}).state,'pause');
assert.equal(eval11({stress:{ok:true,contrast:1}}).state,'energy');
assert.equal(eval11({pitch:{...input11.pitch,shapeScore:30}}).state,'shape');
assert.equal(eval11({signal:{...input11.signal,range:.4}}).state,'range');
assert.equal(eval11({pitch:{ok:false,reason:'短い'}}).showScore,false);
assert.equal(eval11({offline:false}).score,92);
assert.ok(eval11({offline:false}).label.includes('ライブ測定'));
assert.equal(eval11({hasAudio:false}).state,'idle');
console.log('V11 evidence gates and coaching priorities passed');

const G12=require('../copeak-prosody-game.js');
const h12={},k12=G12.keyFor(0,'neutral',false);
assert.equal(G12.add(h12,k12,65).previous,null);
const gain12=G12.add(h12,k12,83);assert.equal(gain12.delta,18);assert.equal(gain12.newBest,true);assert.equal(gain12.best,83);
assert.equal(G12.add(h12,G12.keyFor(0,'enthusiasm',false),50).previous,null);
assert.equal(G12.add(h12,G12.keyFor(0,'neutral',true),60).previous,null);
assert.equal(G12.add(h12,k12,101),null);
assert.equal(G12.add(h12,'unknown',60),null);
for(let i=0;i<25;i++)G12.add(h12,k12,50);
assert.equal(h12[k12].recent.length,20);assert.equal(h12[k12].best,83);
assert.equal(Object.keys(G12.sanitize({bad:{recent:[100]},[k12]:{recent:[-1,72,999],best:1000}})).length,1);
assert.equal(G12.sanitize({[k12]:{recent:[-1,72,999],best:1000}})[k12].best,72);
const ok12={assessment:{showScore:true,score:85,state:'good'},offline:true,completed:true};
assert.equal(G12.outcome(ok12),'record');assert.equal(G12.outcome({...ok12,active:true}),'wait');assert.equal(G12.outcome({...ok12,demo:true}),'wait');assert.equal(G12.outcome({...ok12,refining:true}),'wait');assert.equal(G12.outcome({...ok12,offline:false}),'hold');assert.equal(G12.outcome({...ok12,assessment:{state:'processing'}}),'wait');assert.equal(G12.outcome({...ok12,assessment:{state:'hold',showScore:false}}),'hold');
let stored12=null;const store12={getItem:()=>stored12,setItem:(_,v)=>{stored12=v;},removeItem:()=>{stored12=null;}};
const ctl12=G12.controller({storage:store12});ctl12.arm();ctl12.complete();assert.equal(ctl12.settle(ok12,k12).score,85);assert.equal(ctl12.settle(ok12,k12),null);assert.equal(stored12,null);assert.equal(ctl12.enable(),true);assert.ok(stored12.includes('85'));assert.equal(ctl12.disable(),true);assert.equal(stored12,null);assert.equal(ctl12.getHistory()[k12].best,85);ctl12.clear();assert.equal(Object.keys(ctl12.getHistory()).length,0);
ctl12.arm();ctl12.complete();ctl12.cancel();assert.equal(ctl12.settle(ok12,k12),null);
console.log('V12 private history, eligibility and one-shot reward checks passed');

const V13=require('../copeak-prosody-research.js'),base13={index:0,mode:'neutral',assessment:{state:'good',showScore:true,score:88},signal:{coverage:.8,confidence:.9,range:4},rhythm:{span:3,coverage:1,pauses:[]},stress:{contrast:12},offline:true,recorded:true};
assert.equal(V13.band(39),1);assert.equal(V13.band(40),2);assert.equal(V13.band(60),3);assert.equal(V13.band(75),4);assert.equal(V13.band(90),5);assert.equal(V13.band(null),null);
const snap13=V13.snapshot(base13);assert.equal(snap13.band,4);assert.equal(V13.snapshot({...base13,recorded:false}),null);assert.equal(V13.snapshot({...base13,assessment:{state:'live',showScore:true,score:88}}),null);assert.equal(V13.snapshot({...base13,offline:false}).score,null);
const rev13={consent:true,pitch:4,stress:3,rhythm:5,device:'tablet',speaker:'english_learner',seen:true,name:'forbidden',transcript:'forbidden'};
assert.equal(V13.observation(snap13,{...rev13,consent:false}),null);
const row13=V13.observation(snap13,rev13);assert.equal(row13.teacher_pitch,4);assert.equal(row13.name,undefined);assert.equal(row13.transcript,undefined);
const held13=V13.observation(V13.snapshot({...base13,assessment:{state:'hold',showScore:false}}),rev13);
const stat13=V13.stats([row13,held13,V13.observation(snap13,{...rev13,pitch:3})]);assert.equal(stat13.n,3);assert.equal(stat13.held,1);assert.equal(stat13.paired,2);assert.equal(stat13.exact,.5);assert.equal(stat13.withinOne,1);assert.equal(stat13.meanBandDiff,.5);
assert.equal(V13.stats([]).exact,null);assert.equal(V13.groups([row13,held13],'device')[0].n,2);assert.ok(!V13.csv([row13]).includes('forbidden'));
const sess13=V13.session();assert.equal(sess13.add(rev13),false);sess13.setLatest(snap13);assert.equal(sess13.add(rev13),true);assert.equal(sess13.add(rev13),false);sess13.resetLatest();assert.equal(sess13.rows().length,1);sess13.clear();assert.equal(sess13.rows().length,0);
console.log('V13 research validation, hold denominators and data minimization checks passed');

const L14=require('../copeak-prosody-lesson.js');
const p14=L14.prepare(['I really want to visit Canada.','She speaks English.'],'reading');
assert.equal(p14.items.length,2);assert.equal(p14.source,'reading');
assert.equal(L14.prepare('日本語のみ','manual'),null);
assert.equal(L14.prepare('<script>alert(1)</script>','manual'),null);
assert.equal(L14.prepare('English sentence.','bad'),null);
assert.ok(L14.chunks('one two three four five six seven eight nine ten eleven twelve.').split>0);
assert.equal(L14.chunks(Array(50).fill('I speak English.')).items.length,40);
assert.equal(L14.chunks(Array(50).fill('I speak English.')).omitted,10);
const t14=L14.template(p14.items[0]);assert.equal(t14.words.length,6);assert.equal(t14.em[0],5);assert.equal(t14.custom,true);
const share14=L14.share('I speak English.');assert.ok(share14.startsWith('#practice='));assert.equal(L14.fromHash(share14).items[0],'I speak English.');assert.equal(L14.fromHash('#practice=bad'),null);
let saved14=null,nav14=null;const store14={setItem:(_,v)=>saved14=v,getItem:()=>saved14,removeItem:()=>saved14=null};assert.equal(L14.launch('I speak English.','classroom',{sessionStorage:store14,location:{assign:v=>nav14=v}}).ok,true);assert.equal(nav14,'./prosody-lab.html');assert.equal(L14.take(store14).source,'classroom');assert.equal(L14.take(store14),null);
assert.equal(L14.launch('I speak English.','library',{sessionStorage:{setItem(){throw Error('blocked')}}}).ok,false);
assert.equal(L14.fromHash('#practice='+encodeURIComponent(JSON.stringify({...p14,source:'classroom'}))),null);
console.log('V14 local lesson transfer and bounded custom guide checks passed');

assert.equal(L14.validate({source:'reading',items:['I speak English.',{}]}),null);
assert.equal(L14.validate({source:'reading',items:['a'.repeat(101)]}),null);
assert.equal(L14.chunks(['I speak English.','x'.repeat(25000)]).truncated,true);
assert.equal(L14.launch('I speak English.','library',{sessionStorage:store14,location:{assign(){}}},1000).ok,true);
assert.equal(L14.take(store14,121001),null);assert.equal(saved14,null);
assert.equal(L14.launch('I speak English.','library',{sessionStorage:store14,location:{assign(){}}},1000).ok,true);
assert.equal(L14.take(store14,999),null);
saved14='x'.repeat(12001);assert.equal(L14.take(store14),null);assert.equal(saved14,null);
assert.equal(L14.launch('I speak English.','library',{sessionStorage:store14,location:{assign(){throw Error('failed')}}}).ok,false);assert.equal(saved14,null);
assert.equal(A8.tokens('constructor')[0],'constructor');
assert.throws(()=>A8.align(Array(61).fill('word'),'word'));
const as14=[];const sr14=A8.session(Local8,{kind:'audio',readyState:'live'},w8,x=>as14.push(x));Local8.last.onend();assert.equal(as14.at(-1).state,'unavailable');sr14.abort();
const pr14=G12.controller({storage:store12});pr14.arm();pr14.complete();pr14.settle(ok12,k12);pr14.enable();pr14.forgetSession();assert.equal(Object.keys(pr14.getHistory()).length,0);assert.equal(pr14.isPersistent(),false);assert.ok(stored12.includes('85'));pr14.disable();
assert.equal(V13.observation(snap13,{...rev13,consent:'yes'}),null);assert.ok(V13.csv([{...row13,device:'=1+1'}]).includes("'=1+1"));
assert.throws(()=>engine.scanLive(new Float32Array(8000).fill(NaN),8000));
console.log('V14.1 security and lifecycle regression checks passed');

const C15=require('../copeak-prosody-coach.js');
const word15={...A8.align(w8,'I really want to visit Canada'),state:'finished'};
const m15=C15.reading({words:word15,rhythm:{ok:true,coverage:1,span:3},offline:true});
assert.equal(m15.accuracy,100);assert.equal(m15.wpm,120);
assert.equal(C15.reading({words:word15,rhythm:{ok:true,coverage:1,span:3},offline:false}).wpm,null);
assert.equal(C15.reading({words:word15,rhythm:{ok:true,coverage:1,span:3},offline:true,demo:true}).accuracy,null);
assert.equal(C15.reading({words:{...word15,state:'listening'},offline:true}).accuracy,null);
assert.equal(C15.reading({words:{...word15,confirmed:3},offline:true}).accuracy,50);
assert.equal(A8.align(["I'd","like"],"I'd like").finalWordCount,2);
const advice15=C15.feedback({template:t11,pitch:{rangeScore:98,shapeScore:14,zoneScore:38,offset:0,checks:[.1,.15,.2,.4,.45,.5,.75,.8,.9].map(u=>({u,st:flow.target(t11,u)+(u>.33&&u<.67?4:0)}))},assessment:{showScore:true,advice:'test'},target:flow.target});
assert.ok(advice15.good.includes('抑揚の幅'));assert.ok(advice15.detail.includes('中盤'));assert.ok(advice15.next.includes('低め'));
assert.equal(C15.feedback({assessment:{showScore:false,advice:'保留'}}).good,'');
console.log('V15 learner metrics and evidence-based coaching checks passed');

const O151=require('../copeak-prosody-onset.js');
const onset151=O151.create(),quiet151=t=>({t,hz:120,confidence:.98,db:-58}),voice151=t=>({t,hz:180,confidence:.95,db:-22});
for(let i=0;i<80;i++)assert.equal(onset151.push(quiet151(i*.025)).length,0);
assert.equal(onset151.started(),false);
assert.equal(onset151.push(voice151(2)).length,0);
assert.equal(onset151.push({t:2.025,hz:null,confidence:null,db:-70}).length,0);
assert.equal(onset151.push(voice151(2.05)).length,0);
const start151=onset151.push(voice151(2.075));assert.equal(start151.length,4);assert.equal(start151[0].t,0);
assert.equal(onset151.push(quiet151(2.1))[0].hz,120);
const data151=[...Array.from({length:80},(_,i)=>quiet151(i*.025)),...Array.from({length:120},(_,i)=>voice151(2+i*.025))];
const trim151=O151.filter(data151);assert.equal(trim151[0].t,0);assert.equal(trim151.length,120);
assert.equal(O151.filter(data151.slice(0,80)).length,0);
const fallback151=C15.reading({rhythm:{ok:true,coverage:1,span:3},offline:true,expected:6,hasVoice:true});assert.equal(fallback151.wpm,120);assert.equal(fallback151.estimated,true);assert.equal(fallback151.accuracy,null);
assert.equal(C15.reading({rhythm:{ok:true,coverage:1,span:.4},offline:true,expected:6,hasVoice:true}).wpm,null);
assert.equal(C15.reading({rhythm:{ok:true,coverage:1,span:3},offline:true,expected:6,hasVoice:false}).wpm,null);
assert.equal(C15.reading({words:word15,rhythm:{ok:true,coverage:1,span:3},offline:true,expected:6,hasVoice:true}).estimated,false);
console.log('V15.1 onset gate and explicitly estimated WPM checks passed');

assert.ok(flow.practiceTemplate(0,'neutral').em.includes(1));assert.ok(flow.practiceTemplate(0,'neutral').em.includes(5));
const soft152=O151.filter([...Array.from({length:10},(_,i)=>voice151(i*.025)),...Array.from({length:30},(_,i)=>({t:.25+i*.025,hz:140,confidence:.8,db:-56}))]);
assert.equal(soft152.length,40);assert.equal(soft152.filter(p=>p.hz).length,40);
assert.equal(O151.filter(Array.from({length:50},(_,i)=>quiet151(i*.025))).length,0);
for(let trial=0;trial<3;trial++){const g=O151.create();assert.equal(g.started(),false);for(let i=0;i<5;i++)g.push(voice151(i*.025));assert.equal(g.started(),true);}
let cloneStopped152=false;const track152={kind:'audio',readyState:'live',clone:()=>({kind:'audio',readyState:'live',stop(){cloneStopped152=true;}})};
const rec152=A8.session(Local8,track152,w8,()=>{});rec152.finish();assert.equal(cloneStopped152,true);
console.log('V15.2 soft speech, independent sessions and recognition track release checks passed');

const pcm153=new Float32Array([-.5,1.2,-1.4,.25]);engine.normalizeDecoded(pcm153);assert.ok(Math.abs(pcm153[2])<1);assert.ok(Math.abs(pcm153[1]/pcm153[2]+1.2/1.4)<.001);
assert.throws(()=>engine.normalizeDecoded(new Float32Array([NaN])));assert.throws(()=>engine.normalizeDecoded(new Float32Array([5])));
const live153=C15.reading({rhythm:{ok:true,coverage:1,span:3},offline:false,liveFallback:true,expected:6,hasVoice:true});assert.equal(live153.wpm,120);assert.equal(live153.estimated,true);assert.ok(live153.speedNote.includes('ライブ'));
assert.equal(C15.reading({rhythm:{ok:true,coverage:.5,span:3},offline:false,liveFallback:true,expected:6,hasVoice:true}).wpm,null);
assert.equal(C15.reading({words:word15,rhythm:{ok:true,coverage:1,span:3},offline:false,liveFallback:true}).wpm,120);
console.log('V15.3 decoded PCM and live WPM fallback checks passed');

assert.ok(flow.target(flow.practiceTemplate(0),.23)-flow.target(flow.practiceTemplate(0),.06)>=5);
assert.ok(flow.target(flow.practiceTemplate(0),.82)-flow.target(flow.practiceTemplate(0),.50)>=7);
const timing154=flow.evaluate(t7,flow.smooth(make7(u=>flow.target(t7,u+.06*Math.sin(Math.PI*u)))),true);
assert.ok(timing154.ok&&timing154.score>=85);
assert.ok(Math.abs(timing154.timingWarp)<=.06);
assert.ok(timing154.checks.every(p=>Math.abs(p.targetU-p.u)<=.060001));
let ev154=[];const ss154=A8.session(Local8,{kind:'audio',readyState:'live'},w8,v=>ev154.push(v));
Local8.last.onresult({results:[Object.assign([{transcript:'I really want to visit Canada.'}],{isFinal:true})]});
Local8.last.onend();assert.equal(ev154.at(-1).state,'finished');assert.equal(ev154.at(-1).transcript,'I really want to visit Canada.');ss154.finish();
ev154=[];const si154=A8.session(Local8,{kind:'audio',readyState:'live'},w8,v=>ev154.push(v));
Local8.last.onresult({results:[Object.assign([{transcript:'I really'}],{isFinal:false})]});si154.finish();
assert.equal(ev154.at(-1).state,'unavailable');assert.equal(ev154.at(-1).interimTranscript,'I really');assert.equal(C15.reading({words:ev154.at(-1)}).accuracy,null);
assert.equal(A8.align(["I'd","like"],"I'd like.").transcript,"I'd like.");
console.log('V15.4 strong guide and bounded timing tolerance, confirmed transcript lifecycle passed');

const M155=require('../copeak-prosody-motion.js');
const prev155={points:[{t:0,st:0},{t:.025,st:1},{t:.05,st:2}],duration:3,shift:0},next155={points:[{t:0,st:1},{t:.025,st:2},{t:.05,st:3},{t:.075,st:4},{t:.1,st:5}],duration:3.5,shift:1};
assert.equal(M155.sample(prev155.points,.0125),.5);
assert.equal(M155.sample(prev155.points,.2),null);
assert.equal(M155.sample([{t:0,st:1},{t:.2,st:2,interpolated:true}],.1),null);
assert.equal(M155.frame(prev155,next155,1),next155);
const mid155=M155.frame(prev155,next155,.25);assert.ok(mid155.points[0].st>0&&mid155.points[0].st<1);assert.ok(mid155.duration>3&&mid155.duration<3.5);assert.ok(mid155.points.at(-1).t<.1);
const gap155={...next155,points:[{t:0,st:0},{t:.4,st:3,breakBefore:true}]};
assert.equal(M155.frame(prev155,gap155,.25).points.length,1);
assert.equal(M155.frame(prev155,gap155,1).points[1].breakBefore,true);
console.log('V15.5 visual interpolation, no cross-gap pitch and bounded reveal passed');

const buf156=A8.transcriptBuffer(),res156=(text,isFinal)=>Object.assign([{transcript:text}],{isFinal});
buf156.update({results:[res156('I really',true),res156('want',false)]});
assert.equal(buf156.read().finalText,'I really');assert.equal(buf156.read().interimText,'want');
buf156.update({results:[res156('I really',true),res156('want to visit Canada',true)]});
assert.equal(buf156.read().finalText,'I really want to visit Canada');assert.equal(buf156.read().interimText,'');
buf156.update({results:[res156('I really',true)]});assert.equal(buf156.read().finalText,'I really want to visit Canada');
buf156.update({results:[res156('altered',true),res156('want to visit Canada',true)]});assert.equal(buf156.read().finalText,'I really want to visit Canada');
let e156=[];const s156=A8.session(Local8,{kind:'audio',readyState:'live'},w8,x=>e156.push(x));
Local8.last.onresult({results:[res156('I really',true),res156('want to',false)]});s156.finish();
assert.equal(e156.at(-1).state,'unavailable');assert.equal(e156.at(-1).finalTranscript,'I really');assert.equal(e156.at(-1).interimTranscript,'want to');assert.equal(C15.reading({words:e156.at(-1)}).accuracy,null);
for(let i=0;i<3;i++){let ev=[];const s=A8.session(Local8,{kind:'audio',readyState:'live'},w8,x=>ev.push(x));assert.equal(ev[0].transcript,'');Local8.last.onresult({results:[res156('I really want to visit Canada',true)]});s.finish();assert.equal(ev.at(-1).confirmed,6);assert.equal(ev.at(-1).state,'finished');}
console.log('V15.6 immutable final transcript, partial recognition and repeated session checks passed');

class Browser158{start(...args){this.args=args;Browser158.last=this;this.onstart()}stop(){this.onend()}abort(){}}
const tr158={kind:'audio',readyState:'live',clone(){throw Error('browser recognition must use default microphone')}};
assert.equal(A8.chooseMode(Local8,'available',false),'local');
assert.equal(A8.chooseMode(Browser158,'unsupported',false),'none');
assert.equal(A8.chooseMode(Browser158,'unsupported',true),'browser');
assert.equal(A8.chooseMode(undefined,'unsupported',true),'none');
assert.throws(()=>A8.session(Browser158,tr158,w8,()=>{},{mode:'browser'}));
assert.throws(()=>A8.session(Browser158,tr158,w8,()=>{},{mode:'browser',consent:false}));
let b158=[];const ss158=A8.session(Browser158,tr158,w8,x=>b158.push(x),{mode:'browser',consent:true});
assert.equal(Browser158.last.args.length,0);assert.equal(b158.at(-1).source,'browser');
Browser158.last.onresult({results:[res156('I really want to visit Canada',true)]});ss158.finish();
assert.equal(b158.at(-1).state,'finished');assert.equal(b158.at(-1).confirmed,6);assert.equal(b158.at(-1).source,'browser');
const metrics158=C15.reading({words:b158.at(-1),rhythm:{ok:true,coverage:1,span:3},offline:true,expected:6,hasVoice:true});
assert.equal(metrics158.accuracy,100);assert.equal(metrics158.wpm,120);assert.equal(metrics158.estimated,false);
for(let i=0;i<3;i++){let e=[];const s=A8.session(Browser158,tr158,w8,x=>e.push(x),{mode:'browser',consent:true});assert.equal(e[0].transcript,'');Browser158.last.onresult({results:[res156('I really want to visit Canada',true)]});Browser158.last.onend();assert.equal(e.at(-1).state,'finished');s.finish();}
assert.equal(C15.reading({words:{state:'unavailable',error:'consent-declined'}}).accuracy,null);
assert.equal(C15.reading({words:{state:'unavailable',error:'unsupported'}}).caption,'このブラウザは音声認識非対応');
console.log('V15.8 local-first automatic browser recognition, consent gating and measured Accuracy/WPM passed');

const N16=require('../copeak-prosody-learning.js');
const frames16=Array.from({length:120},(_,i)=>({t:i*.025,hz:150+30*Math.sin(i*.1),confidence:.94,db:-24}));
const d16=flow.smooth(frames16),s16={...d16,range:4,confidence:.93,coverage:.9};
const r16={ok:true,coverage:1,span:3,pauses:[]},words16={state:'finished',complete:true,confirmed:6,total:6};
const input16={template:t11,pitch:{ok:true,score:31,rangeScore:80,shapeScore:70,zoneScore:25,checks:Array.from({length:16},()=>({error:3.6}))},signal:s16,frames:frames16,rhythm:r16,background:{count:12,db:-55},words:words16,offline:true,hasAudio:true};
const go16=patch=>N16.assess({...input16,...patch});
assert.equal(go16({}).score,100);
assert.equal(go16({level:'standard'}).score,100);
assert.equal(go16({level:'advanced'}).score,31);
assert.ok(go16({signal:{...s16,range:.1}}).score<40);
assert.ok(go16({signal:{...s16,range:24}}).score<100);
assert.ok(go16({rhythm:{...r16,pauses:[{duration:1.5}]}}).score<100);
assert.equal(go16({background:{count:12,db:-28}}).showScore,false);
assert.equal(go16({signal:{...s16,confidence:.5}}).score,null);
assert.equal(go16({signal:{...s16,coverage:.2}}).score,null);
assert.equal(go16({background:{count:0,db:null}}).showScore,true);
assert.equal(go16({words:{state:'finished',complete:false,confirmed:4,total:6}}).showScore,false);
assert.equal(go16({words:{state:'unavailable'}}).verified,false);
assert.equal(go16({words:{state:'finishing'}}).state,'processing');
assert.equal(go16({active:true}).score,null);assert.equal(go16({demo:true}).score,null);
assert.equal(go16({pitch:{ok:false}}).score,100);
assert.equal(go16({pitch:{ok:false},level:'advanced'}).score,null);
assert.equal(N16.level('constructor'),'basic');
const noise16=Array.from({length:12},(_,i)=>({t:i*.025,hz:null,confidence:null,db:-55}));
const inspect16=O151.inspect([...noise16,...frames16.map(p=>({...p,t:p.t+.3}))]);assert.equal(inspect16.background.count,12);assert.equal(inspect16.background.db,-55);assert.ok(inspect16.frames.length>0);
assert.ok(G12.keyFor(0,'neutral',true,'basic')!==G12.keyFor(0,'neutral',true,'advanced'));
assert.equal(G12.outcome({...ok12,verified:false}),'hold');
assert.equal(G12.outcome({...ok12,verified:true}),'record');
console.log('V16 goal achievement, noise evidence, quality holds and level-separated history checks passed');

const acoustic16=fn=>{const frames=make7(fn).map(p=>({...p,db:-24})),signal=flow.smooth(frames);return {...input16,frames,signal,pitch:flow.evaluate(t7,signal,true)};};
const natural16=N16.assess(acoustic16(u=>flow.target(t7,u)));
const flat16=N16.assess(acoustic16(()=>0));
assert.equal(natural16.score,100);assert.ok(flat16.score<natural16.score-40);
const quiet16=acoustic16(u=>flow.target(t7,u));quiet16.frames=quiet16.frames.map(p=>({...p,db:-58}));assert.equal(N16.assess(quiet16).score,null);
assert.equal(N16.assess({...acoustic16(u=>flow.target(t7,u)),background:{count:12,db:-26}}).showScore,false);
console.log('V16 synthetic contour integration: expressive vs flat, quiet/noisy input holds',natural16.score,flat16.score);

const map161=p=>({x:p.t*100,y:p.st*10}),p161=[{t:0,st:0},{t:.025,st:1},{t:.15,st:3,interpolated:true},{t:.175,st:4},{t:.435,st:2,breakBefore:true},{t:.46,st:1},{t:.9,st:3,breakBefore:true}];
const before161=JSON.stringify(p161),live161=M155.trace(p161,map161),final161=M155.trace(p161,map161,{final:true,inBand:()=>true});
assert.equal(live161.length,3);assert.equal(final161.length,2);
assert.equal(final161[0].edges.filter(e=>e.bridge).length,2);
assert.ok(final161[0].edges.filter(e=>e.bridge).every(e=>!e.hit));
assert.ok(final161[0].edges.filter(e=>!e.bridge).every(e=>e.hit));
assert.equal(final161[1].nodes.length,1);
assert.equal(M155.trace(p161,map161,{final:true,pauses:[{start:.18,end:.43}]}).length,3);
assert.equal(M155.trace(p161,map161,{final:true,pauses:[{start:1,end:2}]}).length,2);
assert.equal(JSON.stringify(p161),before161);
assert.ok(final161.flatMap(r=>r.edges).every(e=>[e.c1.y,e.c2.y].every(y=>y>=Math.min(e.a.y,e.b.y)&&y<=Math.max(e.a.y,e.b.y))));
assert.ok(final161.flatMap(r=>r.edges).every(e=>e.c1.x>=e.a.x&&e.c2.x<=e.b.x&&e.c1.x<=e.c2.x));
assert.equal(M155.trace([],map161).length,0);
assert.equal(M155.trace(p161,p=>p.t===.15?null:map161(p),{final:true}).length,3);
const polished161=M155.polish(p161);assert.equal(polished161.length,p161.length);assert.equal(polished161[2].st,p161[2].st);assert.equal(polished161[4].st,p161[4].st);assert.equal(JSON.stringify(p161),before161);
assert.equal(flow.smooth(frames16).origin,frames16[0].t);
assert.equal(R10.analyze(frames16).origin,frames16[0].t);
console.log('V16.1 continuous display bridges, pause boundaries, non-overshooting curves and immutable source data passed');

assert.equal(flow.passageTemplates.length,3);
for(const t of flow.passageTemplates){assert.equal(t.words.length,t.peaks.length);assert.ok(t.em.every(i=>i>=0&&i<t.words.length));assert.ok(t.words.length<=10&&t.duration>0);assert.ok(Number.isFinite(flow.target(t,.5)));}
const hp162={};assert.equal(G12.add(hp162,G12.keyFor(8,'neutral',true,'basic'),90).best,90);
assert.equal(G12.add(hp162,G12.keyFor(10,'neutral',true,'basic'),95).best,95);
assert.equal(G12.add(hp162,G12.keyFor(12,'neutral',true,'basic'),95),null);
assert.equal(G12.add(hp162,G12.keyFor(0,'neutral',true,'basic'),88).previous,null);
console.log('V16.2 authored passage targets and isolated sentence history passed');

assert.equal(N16.evidence({signal:{range:4.21},rhythm:{ok:true,pauses:[]},assessment:{quality:{ok:true}},words:{state:'finished',confirmed:6,total:6}}),'6 / 6 語を確認 ・ 声の高低幅 4.2 半音 ・ 長い休止なし');
assert.equal(N16.evidence({signal:{range:4},rhythm:{ok:true,pauses:[]},assessment:{quality:{ok:false}},words:{state:'finished',confirmed:4,total:6}}),'4 / 6 語を確認');
assert.equal(N16.evidence({signal:{range:3},rhythm:{ok:true,pauses:[{duration:.8},{duration:1.2},{duration:.3}]},assessment:{quality:{ok:true}}}),'声の高低幅 3.0 半音 ・ 長い休止 2 回（最長 1.2 秒）');
assert.equal(N16.evidence({words:{state:'listening',confirmed:6,total:6}}),'');
console.log('V16.2 evidence feedback does not infer word stress or report unreliable acoustic data');

const P163=require('../copeak-prosody-passage.js'),p163=P163.combine(flow.passageTemplates);
assert.equal(p163.words.length,19);assert.equal(p163.rows.length,3);assert.equal(p163.rows[1].start,7);
assert.equal(A8.align(p163.words,p163.words.join(' ')).confirmed,19);
assert.equal(A8.align(Array(60).fill("I'd"),Array(60).fill("I'd").join(' ')).confirmed,60);
assert.equal(P163.review(p163,Array(19).fill('final'))[2].confirmed,6);
assert.equal(P163.review(p163,Array(8).fill('final'))[1].confirmed,1);
const g163=P163.group(Array(20).fill(flow.passageTemplates[0]));assert.equal(g163.flat().length,20);assert.ok(g163.every(g=>P163.combine(g).words.length<=60));
assert.equal(G12.add({},G12.keyFor(11,'neutral',true,'basic'),95).best,95);
const score163=N16.assess({...input16,template:p163,words:{state:'finished',complete:true,confirmed:19,total:19},signal:{...s16,points:s16.points.map(p=>({...p,t:p.t*4})),span:12},rhythm:{...r16,span:12,pauses:[{duration:1.2}]},level:'advanced'});
assert.equal(score163.level,'basic');assert.equal(score163.score,100);
console.log('V16.3 full passage, extended alignment, bounded groups and passage pause goals passed');

let events163=[];const ses163=A8.session(Browser158,tr158,p163.words,x=>events163.push(x),{mode:'browser',consent:true,passage:true});
Browser158.last.onresult({results:[res156(p163.rows[0].words.join(' '),true)]});Browser158.last.onend();
assert.equal(events163.at(-1).state,'listening');assert.equal(events163.at(-1).confirmed,7);
Browser158.last.onresult({results:[res156(p163.words.slice(7).join(' '),true)]});ses163.finish();
assert.equal(events163.at(-1).state,'finished');assert.equal(events163.at(-1).confirmed,19);
assert.equal(events163.at(-1).transcript,p163.words.join(' '));
assert.equal(N16.evidence({passage:true,assessment:{quality:{ok:true}},rhythm:{ok:true,pauses:[{duration:1.2}]}}),'長い休止なし');
console.log('V16.3 resumed continuous passage recognition and passage-specific pause evidence passed');

const B17=require('../copeak-prosody-beat.js');
assert.equal(B17.word('Sunday,',2).segments.map(s=>s.text).join(''),'Sunday,');
assert.equal(B17.word('Sunday,',2).segments[0].level,2);
assert.equal(B17.word('Sunday,',2).segments[1].level,0);
assert.equal(B17.word('wonderful',2).segments[0].level,2);
assert.equal(B17.word('together.',2).segments[1].level,2);
assert.equal(B17.word('Canada.',2).segments[0].text,'Ca');
assert.equal(B17.word('unknownword',2).known,false);
assert.equal(B17.word('I’d',0).segments.map(s=>s.text).join(''),'I’d');
const bp17=B17.plan(P163.combine(flow.passageTemplates));
assert.equal(bp17[0].items[0].segments[0].level,1);
assert.equal(bp17[0].items[2].segments[0].level,0);
assert.equal(bp17[0].items[1].segments[0].level,2);
assert.equal(B17.plan(flow.practiceTemplate(0,'subject'))[0].items[0].segments[0].level,2);
assert.equal(B17.plan(flow.passageTemplates[0],{imported:true})[0].items[0].segments[0].level,1);
for(const t of [...flow.templates.slice(0,8),...flow.passageTemplates])for(const w of t.words){const b=B17.word(w,2);assert.ok(b.known);assert.equal(b.segments.map(s=>s.text).join(''),w);}
const bt17=B17.timeline(bp17),slow17=B17.timeline(bp17,.75);
assert.ok(slow17.duration>bt17.duration);assert.equal(B17.position(bt17,0).word,0);assert.equal(B17.position(bt17,bt17.duration),null);
assert.ok(bt17.events.every((e,i)=>e.end>e.start&&(!i||e.start>=bt17.events[i-1].end)));
assert.ok(bt17.events.every(e=>e.word>=0&&e.word<19));
assert.ok(B17.geometry(B17.word('Sunday',2).segments[0]).includes(' 4 '));
console.log('V17 authored syllable spelling, stress guides, bounded rhythm timeline and unknown-word handling passed');

for(const row of bp17)for(const w of row.items)for(const seg of w.segments){if(seg.nucleus){assert.ok(seg.nucleus[0]>=0&&seg.nucleus[1]<=seg.text.length);assert.ok(seg.level>0);}}
const custom17=B17.plan({words:['unknownword','Sunday'],em:[0,1]},{imported:true});assert.equal(custom17[0].items[0].segments[0].estimated,true);assert.equal(custom17[0].items[1].segments[0].level,2);
assert.equal(B17.position(bt17,bt17.events[0].end).segment,0);
console.log('V17 nucleus bounds and imported word safety passed');

const J18=require('../copeak-prosody-journey.js'),base18={step:1,metrics:{accuracy:100,wpm:110},words:{state:'finished',complete:true,confirmed:6,total:6},rhythm:{ok:true,coverage:1,span:3,pauses:[]},assessment:{quality:{ok:true}},signal:{range:4},template:{words:Array(6).fill('word')},finished:true,offline:true,hasAudio:true};
const e18=p=>J18.evaluate({...base18,...p});
assert.equal(e18({}).state,'clear');assert.equal(e18({words:{...base18.words,confirmed:5,complete:false},metrics:{accuracy:83}}).state,'practice');
assert.equal(e18({words:{state:'unavailable'}}).state,'hold');assert.equal(e18({finished:false}).state,'idle');
assert.equal(e18({step:2}).state,'clear');assert.equal(e18({step:2,rhythm:{...base18.rhythm,pauses:[{duration:1}]}}).value,1);
assert.equal(e18({step:2,metrics:{accuracy:100,wpm:40}}).state,'clear');assert.equal(e18({step:2,offline:false}).state,'hold');
assert.equal(e18({step:3}).state,'clear');assert.equal(e18({step:3,signal:{range:.1}}).state,'practice');assert.equal(e18({step:3,assessment:{quality:{ok:false}}}).state,'hold');
assert.equal(e18({step:4}).state,'review');assert.equal(e18({step:4,self:true}).state,'clear');assert.equal(e18({step:4,self:true}).value,null);
assert.equal(e18({step:4,self:true,hasAudio:false}).state,'idle');assert.equal(J18.stage(5),1);
const hist18=J18.controller(null);hist18.record('s0:neutral:1',e18({}));hist18.record('s0:neutral:2',e18({step:2}));hist18.record('s0:neutral:2',e18({step:2,rhythm:{...base18.rhythm,pauses:[{duration:1}]}}));assert.equal(hist18.get('s0:neutral:2').best,0);assert.equal(hist18.get('s0:neutral:1').best,100);assert.equal(hist18.get('s0:neutral:4'),null);hist18.record('s0:neutral:4',e18({step:4,self:true}));assert.equal(hist18.get('s0:neutral:4').best,null);assert.equal(hist18.get('s0:neutral:4').cleared,true);
console.log('V18 stage-specific evidence, self-review, isolated best and no speed threshold passed');

assert.equal(J18.chunks(0,['I','really','want','to','visit','Canada.']).filter(w=>w.breakAfter).length,0);
assert.equal(e18({step:2,template:{...base18.template,passage:true},rhythm:{...base18.rhythm,pauses:[{duration:1.2}]}}).state,'clear');
const saved18=new Map(),storage18={getItem:k=>saved18.get(k)||null,setItem:(k,v)=>saved18.set(k,v),removeItem:k=>saved18.delete(k)};const c18=J18.controller(storage18);c18.record('s0:neutral:1',e18({}));assert.equal(saved18.size,0);assert.equal(c18.enable(),true);assert.equal(saved18.size,1);const c182=J18.controller(storage18);assert.equal(c182.enable(),true);assert.equal(c182.get('s0:neutral:1').best,100);assert.equal(c182.disable(),true);assert.equal(saved18.size,0);
console.log('V18 optional local persistence and stage-specific passage pause allowance passed');

// V20 expanded range and conservative pitch-only evidence.
for(const hz of [100,220,520,680,760]){const a=Float32Array.from({length:4096},(_,i)=>.3*Math.sin(2*Math.PI*hz*i/48000));const p=engine.liveFrame(a,48000);assert.ok(p&&Math.abs(p.hz-hz)<8,'pitch '+hz);}
const mask20=O151.pitchEvidence([{t:0,hz:200,db:-50,confidence:.98},{t:.025,hz:620,db:-24,confidence:.96},{t:.05,hz:200,db:-20,confidence:.60}],{count:10,db:-46});assert.equal(mask20[0].hz,null);assert.equal(mask20[1].hz,620);assert.equal(mask20[2].hz,null);assert.equal(mask20[0].db,-50);assert.equal(mask20[2].t,.05);
assert.ok(flow.smooth(Array.from({length:100},(_,i)=>({t:i*.025,hz:620+30*Math.sin(i*.1),confidence:.95}))).points.length>80);

const obs21=J18.acoustic({signal:{span:2,points:Array.from({length:40},(_,i)=>({t:i*.025,st:Math.sin(i/8)*2})),coverage:.8,confidence:.95,range:4},stress:{ok:true,contrast:8,regions:[{},{}]},rhythm:{ok:true,coverage:1},background:{count:10,db:-50},frames:Array.from({length:40},()=>({hz:200,confidence:.95,db:-20})),offline:true,finished:true});assert.equal(obs21.pitch.goal,100);assert.equal(obs21.expression.contrast,8);assert.equal(J18.evaluate({...base18,step:3,words:null,observations:obs21}).state,'clear');assert.equal(J18.chunks(8,flow.templates[8].words,flow.templates[8].breaks).filter(w=>w.breakAfter).length,1);assert.equal(J18.acoustic({finished:true,offline:false}).pitch.reason,'reanalysis');assert.equal(flow.templates.filter(t=>t.context).length,12);
const B23=B17,lex23=require('../copeak-prosody-lexicon.js');
assert.ok(Object.keys(lex23).length>125000);
const int23=B23.word('international',1);
assert.deepEqual(int23.segments.map(s=>s.stress),[2,0,1,0,0]);
assert.ok(int23.segments[0].height<int23.segments[2].height);
assert.equal(int23.segments.map(s=>s.text).join(''),'international');
const education23=B23.word('education,',2);
assert.deepEqual(education23.segments.map(s=>s.stress),[2,0,1,0]);
assert.equal(education23.segments.map(s=>s.text).join(''),'education,');
const row23=B23.plan({words:['We','can','improve','the','environment.'],em:[4]},{imported:true})[0];
assert.deepEqual(row23.items.map(w=>w.role),['function','function','content','function','content']);
assert.ok(row23.items[2].segments.some(s=>s.level>0));
assert.ok(row23.items[4].segments.some(s=>s.level===2));
assert.equal(B23.plan({words:['to','record'],em:[]},{imported:true})[0].items[1].segments[1].stress,1);
assert.equal(B23.plan({words:['the','record'],em:[]},{imported:true})[0].items[1].segments[0].stress,1);
assert.equal(B23.word('zzzzunknown',1).estimated,true);
assert.ok(B23.curve([{x:0,y:10},{x:30,y:2},{x:60,y:10}]).includes('C'));
console.log('V23 local lexicon, primary/secondary stress, contextual weak words and smooth curve passed');

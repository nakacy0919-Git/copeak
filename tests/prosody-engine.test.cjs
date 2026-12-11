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
assert.equal(flow.templates.length,8);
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

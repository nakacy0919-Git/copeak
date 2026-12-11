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

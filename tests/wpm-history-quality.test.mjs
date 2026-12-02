import test from 'node:test';
import assert from 'node:assert/strict';
import '../js/wpm-history-quality.js';
const q=globalThis.CopeakWpmHistory;
test('hold suspicious old maxima without modifying history',()=>{
 const logs=[{wpm:123},{wpm:142},{wpm:280,durationSeconds:60},{wpm:160}];
 const before=JSON.stringify(logs);
 assert.equal(Math.max(...logs.map(log=>q.assess(log,140).wpm).filter(x=>x!==null)),160);
 assert.equal(JSON.stringify(logs),before);
 assert.deepEqual(q.assess({wpm:280},140),{wpm:null,held:true});
});
test('valid high speed is not capped',()=>{
 assert.equal(q.assess({wpm:280,durationSeconds:30},140).wpm,280);
 assert.equal(q.assess({wpm:280,wpmMeasurement:q.metadata(140,140,140,.5)}).wpm,280);
});
test('future duplicate and malformed data are excluded; corrected and ordinary values retained',()=>{
 assert.equal(q.assess({wpm:280,wpmMeasurement:q.metadata(280,280,140,1)}).wpm,null);
 assert.equal(q.assess({wpm:140,wpmMeasurement:q.metadata(280,140,140,1)}).wpm,140);
 assert.equal(q.assess({wpm:280,wpmMeasurement:q.metadata(140,140,140,1)}).wpm,null);
 assert.equal(q.assess({wpm:150,wpmMeasurement:q.metadata(150,150,140,1)}).wpm,150);
});

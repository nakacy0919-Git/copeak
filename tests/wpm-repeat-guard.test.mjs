import test from 'node:test';
import assert from 'node:assert/strict';
import '../js/wpm-repeat-guard.js';
const count=globalThis.CopeakWpmGuard.count;
const passage=Array.from({length:100},(_,i)=>'word'+i);
test('ten separate attempts do not inflate gross WPM for a duplicated passage',()=>{
 for(let i=0;i<10;i++){
  const spoken=i%2?[...passage,...passage]:passage.slice();
  assert.equal(count(spoken,passage),100);
  assert.equal(spoken.length,i%2?200:100);
 }
});
test('recognizable old prefix and full pass or full pass and replayed prefix',()=>{
 assert.equal(count([...passage.slice(0,20),...passage],passage),100);
 assert.equal(count([...passage,...passage.slice(0,20)],passage),100);
});
test('preserve hesitations, unrelated speech and incomplete readings',()=>{
 assert.equal(count([...passage.slice(0,8),passage[7],...passage.slice(8)],passage),101);
 assert.equal(count([...passage,...Array(20).fill('other')],passage),120);
 assert.equal(count(passage.slice(0,50),passage),50);
 assert.equal(count(['one','two','three'],['one','two','three']),3);
});
test('preserve a repeated opening that actually belongs to the reference',()=>{
 const ref=[...passage.slice(0,20),...passage.slice(0,20),...passage.slice(20,80)];
 assert.equal(count(ref,ref),ref.length);
});

const assert = require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../data/realtalk');
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
const all=manifest.packs.flatMap(p=>JSON.parse(fs.readFileSync(path.join(dir,p.file))).scenes);
const levels={e:0,j:0,h:0},ids=new Set(),texts=new Set(),core=new Map();
let turns=0;
for(const s of all){
 assert(!ids.has(s.id));ids.add(s.id);
 assert(['e','j','h'].includes(s.level));levels[s.level]++;
 assert.equal(s.roles.length,2);assert.deepEqual(s.roles.map(r=>r.id),['A','B']);
 assert.equal(s.turns.length,{e:4,j:6,h:8}[s.level]);turns+=s.turns.length;
 const counts=core.get(s.coreSceneId)||{e:0,j:0,h:0};counts[s.level]++;core.set(s.coreSceneId,counts);
 let targetCount=0;
 for(const [i,t] of s.turns.entries()){
  assert(['A','B'].includes(t.speakerId));
  if(i)assert.notEqual(t.speakerId,s.turns[i-1].speakerId);
  assert(t.en.trim()&&t.ja.trim());
  assert(/[\u3040-\u30ff\u3400-\u9fff]/.test(t.ja));
  assert(!/[\{\}~|]/.test(t.en+t.ja));
  assert(!/^(?:A|B|Speaker [AB]|Customer|Staff|店員|客)\s*:/i.test(t.en));
  assert(t.en.split(/\s+/).length<={e:10,j:14,h:20}[s.level]);
  for(const [a,b] of t.targetRanges){
    assert(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>a&&b<=t.en.length);
    assert.equal(t.en.slice(a,b).toLowerCase(),s.targetExpression.toLowerCase());targetCount++;
  }
 }
 assert(targetCount>0);
 const text=s.turns.map(t=>t.en).join('\n');assert(!texts.has(text));texts.add(text);
 // Important for future scoring: only the utterance text, never role ID or label.
 const scoringText=s.turns.map(t=>t.en).join(' ');
 assert(!scoringText.includes('speakerId'));
}
assert.deepEqual(levels,{e:100,j:300,h:600});
assert.deepEqual(levels,manifest.levels);
assert.equal(core.size,100);for(const v of core.values())assert.deepEqual(v,{e:1,j:3,h:6});
assert.equal(all.length,1000);assert.equal(turns,7000);assert.equal(manifest.totalTurns,turns);
console.log('REALTALK_OK: 100 core contexts, 1000 unique dialogues, 7000 turns, valid speaker IDs, translations and highlight ranges');

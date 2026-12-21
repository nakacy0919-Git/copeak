const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),E=require('../realtalk-engine.js');
const dir=path.join(__dirname,'../data/realtalk'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
const catalog=JSON.parse(fs.readFileSync(path.join(dir,manifest.catalog)));
const scenes=manifest.packs.flatMap(p=>JSON.parse(fs.readFileSync(path.join(dir,p.file))).scenes);
assert.equal(catalog.length,scenes.length);
for(let i=0;i<scenes.length;i++){const s=scenes[i],c=catalog[i];assert.equal(s.id,c.id);assert.equal(s.turns.length,c.turnCount);assert.equal(s.targetExpression,c.targetExpression);assert(manifest.packs.some(p=>p.file===c.file));assert(s.roles.some(r=>r.id===E.roleForTarget(s)));
 for(let j=0;j<s.turns.length;j++){const t=s.turns[j];assert.equal(E.expectedText(s,j),t.en);assert.equal(E.compare(t.en,t.en).score,100);assert(E.isLearnerTurn(s,j,'all','A'));assert.equal(E.isLearnerTurn(s,j,'role','A'),t.speakerId==='A');assert.equal(E.isLearnerTurn(s,j,'vanish','B'),t.speakerId==='B')}
 for(const t of E.transferChoices(catalog,s)){assert.notEqual(t.coreSceneId,s.coreSceneId);assert.equal(t.level,s.level);assert.equal(t.targetExpression.toLowerCase(),s.targetExpression.toLowerCase())}
}
assert.equal(E.compare("I can't go.","I can not go").score,100);
assert.equal(E.compare('Gate 12','Gate twelve').score,100);
assert.equal(E.compare('Hello there','').score,0);
assert.equal(E.compare('Good morning','Good afternoon').score,50);
assert(E.compare('Good morning','Customer Good morning').score<100);
assert.deepEqual(E.summary([null,{score:80},{score:100}],3),{assessed:2,goalCount:3,average:90,skipped:1});
assert.equal(E.summary([],2).average,null);
console.log('REALTALK_ENGINE_OK: scoring, role selection, isolated utterance, catalog, and scene transfer across all 7000 turns');

const v1={lang:'en-US',localService:true},v2={lang:'en-US',localService:true},v3={lang:'en-GB',localService:false},v4={lang:'ja-JP',localService:true};
assert.deepEqual(E.voiceCandidates([v4,v3,v1,v2],'A'),[v1,v2,null]);
assert.deepEqual(E.voiceCandidates([v4,v3,v1,v2],'B'),[v2,v1,null]);
assert.deepEqual(E.voiceCandidates([],'A'),[null]);
assert.deepEqual(E.voiceCandidates([v3,v1],'B'),[v1,v3,null]);
console.log('REALTALK_VOICE_OK: local English preference, role variant and default fallback');

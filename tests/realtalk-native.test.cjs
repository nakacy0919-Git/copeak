const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{lessonFromScene}=require('../realtalk-native.js');
const dir=path.join(__dirname,'../data/realtalk'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
let n=0,lines=0;
for(const p of manifest.packs)for(const s of JSON.parse(fs.readFileSync(path.join(dir,p.file))).scenes){
 const all=lessonFromScene(s),a=lessonFromScene(s,'A'),b=lessonFromScene(s,'B');
 assert.equal(all.type,'dialogue');assert.equal(all.dialogue.length,s.turns.length);assert.equal(all.eng,s.turns.map(t=>t.en).join('\n'));assert.equal(a.dialogue.length+b.dialogue.length,all.dialogue.length);
 for(const l of [all,a,b]){assert.equal(l.eng,l.dialogue.map(t=>t.text).join('\n'));assert.equal(l.lang,'en-US');assert.equal(l.schoolLevel,{e:'小学生',j:'中学生',h:'高校生'}[s.level]);assert.equal(l.realtalkSceneId,s.id);assert.notEqual(a.sourceId,b.sourceId);assert.notEqual(all.sourceId,a.sourceId)}
 for(let i=0;i<s.turns.length;i++){const t=s.turns[i],d=all.dialogue[i];assert.equal(d.speakerId,t.speakerId);assert.equal(d.text,t.en);assert.equal(d.speaker,s.roles.find(r=>r.id===t.speakerId).label);assert.deepEqual(d.focusRanges,(t.targetRanges||[]).map(([a,b])=>[a,b,-1,0,1]));lines++}
 n++;
}
assert.equal(n,1000);assert.equal(lines,7000);console.log('REALTALK_NATIVE_OK: 1000 dialogues, 7000 utterances, role labels excluded from native English source, native focus ranges');

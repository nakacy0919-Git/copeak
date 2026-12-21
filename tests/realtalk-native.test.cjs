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
const extra=require('../data/realtalk/encounters-v2.json').scenes;
assert.equal(new Set(extra.map(s=>s.category)).size,15);
const ids=new Set(require('../data/realtalk/catalog-v1.json').map(s=>s.id));
let count=0;
for(const s of extra){
 assert(!ids.has(s.id));ids.add(s.id);
 assert.equal(s.turns.length,{e:4,j:6,h:8}[s.level]);
 assert(s.turns.some(t=>t.targetRanges.length));
 for(const t of s.turns){
  assert(!/[ぁ-龥]/.test(t.en)&&/[ぁ-龥]/.test(t.ja));
  for(const [a,b] of t.targetRanges)assert.equal(t.en.slice(a,b).toLowerCase(),s.targetExpression.toLowerCase());
  count++;
 }
 for(const role of ['all','A','B']){
  const l=lessonFromScene(s,role),lines=s.turns.filter(t=>role==='all'||t.speakerId===role);
  assert.equal(l.eng,lines.map(t=>t.en).join('\n'));
  assert.deepEqual(l.dialogue.map(d=>d.ja),lines.map(t=>t.ja));
 }
}
assert.equal(extra.length,59);
console.log('ENCOUNTERS_OK:',ids.size,'dialogues,',count+lines,'turns including',count,'new turns');

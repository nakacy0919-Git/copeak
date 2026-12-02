import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const files=['writing-cycle-articles.js','writing-cycle-curriculum-1.js','writing-cycle-curriculum-2.js','writing-cycle-lexicon.js','writing-cycle-lexicon-enriched.js'];
const context=vm.createContext({window:{},document:{},localStorage:{getItem:()=>null}});
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
for(const file of files)vm.runInContext(read(file),context);
vm.runInContext(read('writing-cycle-native.js').replace('window.CopeakWritingCycle={','window.__test={lexMatches,variantsFor,segments,essaySnapshot};window.CopeakWritingCycle={'),context);
const w=context.window,t=w.__test,ms=w.CopeakWritingCycleArticles,lex=w.CopeakWritingLexicon.entries;
test('curriculum has balanced levels and unique IDs',()=>{
 assert.equal(ms.length,20);
 assert.equal(new Set(ms.map(m=>m.id)).size,20);
 for(const level of ['A1','A2','B1','B2'])assert.equal(ms.filter(m=>m.level===level).length,5);
});
test('each essay has translations, matched examples and vocabulary coverage',()=>{
 for(const m of ms){
  assert.ok(m.genre);assert.equal(m.articles.length,2);
  for(const [i,a] of m.articles.entries()){
   assert.equal(a.paragraphs.length,['A1','A2'].includes(m.level)?3:5);
   for(const p of a.paragraphs){
    for(const o of [p.base,...p.notice.options,...p.expand.options,...(p.expandByNotice||[]).flat()]){
     assert.ok(o.en&&o.ja);
     for(const v of t.variantsFor(o))assert.ok(t.lexMatches(v.en).length,v.en);
    }
    if(p.expandByNotice){assert.equal(p.expandByNotice.length,p.notice.options.length);assert.ok(p.expandByNotice.every(x=>x.length));}
   }
   const s=t.essaySnapshot(m,!!i);
   assert.ok(s.focusRanges.length);
   for(const p of s.writingEssay.paragraphs)assert.equal(s.eng.slice(p.start,p.end),p.text);
  }
 }
});
test('all curated notes have meanings, alternatives, nuance, and bilingual examples',()=>{
 assert.equal(new Set(lex.map(e=>e.head)).size,lex.length);
 assert.ok(lex.length>=273);
 for(const e of lex)assert.ok(e.meaning&&e.alternatives&&e.note&&e.example&&e.exampleJa,e.head);
});
test('loader order',()=>{
 const html=read('index.html');const positions=[...files,'writing-cycle-native.js'].map(p=>html.indexOf('src="'+p));
 assert.ok(positions.every((v,i)=>v>=0&&(!i||v>positions[i-1])));
});

'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const all = [], seen = new Set(), ids = new Set();
const expected = {e:50,j:150,h:150};
const limits = {E1:6,E2:9,J1:12,J2:14,J3:16,H1:22,H2:22,H3:25};
for (const [school,count] of Object.entries(expected)) {
  const pack = JSON.parse(read('data/english-patterns-'+school+'-v1.json'));
  assert.equal(pack.items.length,count);
  assert.equal(pack.folders.length,1);
  for(const l of pack.items){assert.equal(l.folderId,pack.folders[0].id);all.push(l);}
}
const rootPairs={};
new Function('globalThis', read('sentence-pairs.js'))(rootPairs);
const reader=read('sentence-reader.js');
const from=reader.indexOf('function patternRanges'),to=reader.indexOf('function paint');
assert.ok(from>=0 && to>from);
const helper=new Function('document','node',reader.slice(from,to)+';return {patternRanges,markPatternTokens,patternPreviewLine};')(
  {createTextNode:s=>({textContent:s})},(_tag,_cls,text)=>({textContent:text,marked:true}));
for (const l of all) {
  assert.ok(!ids.has(l.sourceId),l.sourceId);ids.add(l.sourceId);
  const {english,japanese,matched}=rootPairs.CopeakPairs.pair(l.eng,l.jpn);
  assert.ok(matched,l.sourceId);assert.equal(english.length,12);assert.equal(japanese.length,12);
  assert.equal(l.pattern.sentences.length,12);
  assert.equal(l.wordCount,l.eng.trim().split(/\s+/).length);
  const [prefix,suffix] = l.pattern.target.split('～');
  assert.ok(prefix!==undefined&&suffix!==undefined,l.sourceId);
  for(let i=0;i<12;i++){
    const line=english[i],ja=japanese[i],info=l.pattern.sentences[i];
    assert.ok(line.startsWith(prefix)&&line.endsWith(suffix),l.sourceId+' target mismatch: '+line);
    assert.match(line,/[.!?]$/);assert.match(ja,/[。？！]$/);
    assert.ok(!/[～~]/.test(line)&&line.split(/\s+/).length<=limits[l.pattern.level],line);
    assert.ok(!seen.has(line),'Duplicate '+line);seen.add(line);
    assert.equal(info.stage,i<4?'basic':i<8?'practice':'extension');
    assert.ok(info.highlight.length>0,line);
    let cursor=0;for(const [start,end] of info.highlight){assert.ok(Number.isInteger(start)&&Number.isInteger(end)&&start>=cursor&&end<=line.length&&start<end&&line.slice(start,end).trim(),line);cursor=end;}
    const rendered=[];helper.patternPreviewLine({append(...v){rendered.push(...v)}},l,line,i);
    assert.equal(rendered.map(v=>v.textContent).join(''),line);
    assert.equal(rendered.filter(v=>v.marked).length,info.highlight.length);
  }
  for(const full of [false,true]){
    let marks=0;const tokens=l.eng.split(/\s+/).map(textContent=>({textContent,classList:{add(name){if(name==='cpPatternWord')marks++}}}));
    helper.markPatternTokens({querySelectorAll:()=>tokens},l,full);assert.ok(marks>0,l.sourceId);
  }
}
assert.equal(all.length,350);assert.equal(seen.size,4200);
console.log('ENGLISH_PATTERNS_OK: 350 lessons, 4200 unique sentence pairs, valid target ranges, stage counts and reader rendering');

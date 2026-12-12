/* Passage practice: authored or explicitly suggested guides; no word timestamps. */
(function(root){'use strict';
const MAX_WORDS=60;
function group(templates){
 const groups=[];let batch=[],count=0;
 for(const t of templates){if(!t?.words?.length||t.words.length>MAX_WORDS)throw Error('Invalid passage');if(count+t.words.length>MAX_WORDS&&batch.length){groups.push(batch);batch=[];count=0;}batch.push(t);count+=t.words.length;}
 if(batch.length)groups.push(batch);return groups;
}
function combine(parts){
 let words=[],em=[],peaks=[],rows=[];
 for(const t of parts){const start=words.length;words.push(...t.words);peaks.push(...t.peaks);em.push(...t.em.map(i=>i+start));rows.push({start,end:words.length,words:t.words.slice(),em:t.em.slice(),breaks:t.breaks||t.words.map((w,i)=>i<t.words.length-1&&/[,;:]$/.test(w)?i:-1).filter(i=>i>=0),direction:t.direction||(/[.!]$/.test(t.words.at(-1))?'↓':'')});}
 return {words,em,peaks,rows,end:parts.at(-1)?.end||-3,duration:Math.max(1.5,words.length*.45),note:'色付きの語を少し明瞭に、区切りでは短く間を取り、意味のまとまりで読みましょう。',passage:true};
}
function review(template,states){
 return template.rows.map((row,i)=>({index:i,confirmed:row.words.filter((_,j)=>states?.[row.start+j]==='final').length,total:row.words.length}));
}
const api={MAX_WORDS,group,combine,review};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakPassage=api;
})(globalThis);

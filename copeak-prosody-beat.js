/* V17: illustrative rhythm guide, not acoustic measurements or forced alignment.
 * The standard lessons use curated spellings and primary lexical stress.
 * Unknown words in imported texts remain unmarked. No network or audio access. */
(function(root){'use strict';
const entries={
 i:[['i'],0,'i'],really:[['real','ly'],0,'ea'],want:[['want'],0,'a'],to:[['to'],0,'o'],visit:[['vis','it'],0,'i'],canada:[['ca','na','da'],0,'a'],
 "i'd":[["i'd"],0,'i'],like:[['like'],0,'i'],study:[['stud','y'],0,'u'],abroad:[['a','broad'],1,'oa'],how:[['how'],0,'ow'],was:[['was'],0,'a'],your:[['your'],0,'our'],weekend:[['week','end'],0,'ee'],
 do:[['do'],0,'o'],you:[['you'],0,'ou'],music:[['mu','sic'],0,'u'],she:[['she'],0,'e'],speaks:[['speaks'],0,'ea'],english:[['eng','lish'],0,'e'],very:[['ver','y'],0,'e'],well:[['well'],0,'e'],
 could:[['could'],0,'ou'],help:[['help'],0,'e'],me:[['me'],0,'e'],please:[['please'],0,'ea'],we:[['we'],0,'e'],can:[['can'],0,'a'],make:[['make'],0,'a'],a:[['a'],0,'a'],difference:[['dif','fer','ence'],0,'i'],
 thank:[['thank'],0,'a'],for:[['for'],0,'or'],last:[['last'],0,'a'],sunday:[['sun','day'],0,'u'],went:[['went'],0,'e'],the:[['the'],0,'e'],park:[['park'],0,'a'],walked:[['walked'],0,'a'],with:[['with'],0,'i'],my:[['my'],0,'y'],best:[['best'],0,'e'],friend:[['friend'],0,'ie'],had:[['had'],0,'a'],wonderful:[['won','der','ful'],0,'o'],time:[['time'],0,'i'],together:[['to','geth','er'],1,'e']
};
const contents=new Set('really want visit canada like study abroad how weekend music speaks english very well help please make difference thank last sunday went park walked best friend wonderful time together'.split(' '));
const key=w=>String(w).toLowerCase().replace(/’/g,"'").replace(/^[^a-z]+|[^a-z]+$/g,'');
function word(text,level=0){
 text=String(text);const k=key(text),entry=Object.hasOwn(entries,k)?entries[k]:null;
 if(!entry)return {text,known:false,segments:[{text,level:0,nucleus:null}]};
 const [parts,stress,vowel]=entry,first=text.search(/[a-z]/i);let offset=first;
 const segments=parts.map((part,i)=>{
  const start=offset;offset+=part.length;const stressed=i===stress,local=stressed?part.indexOf(vowel):-1;
  const begin=i===0?0:start,end=i===parts.length-1?text.length:offset;
  return {text:text.slice(begin,end),level:stressed?level:0,nucleus:stressed&&level>0&&local>=0?[start-begin+local,start-begin+local+vowel.length]:null};
 });
 return {text,known:true,segments};
}
function plan(t,{imported=false}={}){
 const rows=t.rows||[{start:0,end:t.words.length,words:t.words,em:t.em||[],breaks:[],direction:''}];
 return rows.map(row=>({...row,items:row.words.map((w,i)=>{
  const focus=row.em.includes(i),k=key(w);
  // Imported text: only known highlighted words get a guide. Do not infer POS.
  const level=focus?2:!imported&&contents.has(k)?1:0;
  return word(w,level);
 })}));
}
function timeline(rows,speed=1){
 speed=speed===.75?.75:1;const events=[];let at=0;
 for(const row of rows){for(const [i,w] of row.items.entries()){for(const [j,s] of w.segments.entries()){
  const duration=(s.level===2?.54:s.level===1?.43:.24)/speed;
  events.push({word:row.start+i,segment:j,level:s.level,start:at,end:at+duration});at+=duration;
 }if(row.breaks.includes(i))at+=.15/speed;}
 at+=.28/speed;}
 return {events,duration:at};
}
function position(t,elapsed){if(!t.events.length||elapsed<0||elapsed>=t.duration)return null;const e=t.events.find(e=>elapsed>=e.start&&elapsed<e.end);return e?{...e,progress:(elapsed-e.start)/(e.end-e.start)}:null;}
function geometry(s){
 const peak=s.nucleus?(s.nucleus[0]+s.nucleus[1])/2/Math.max(1,s.text.length)*100:50;
 const x=Math.max(18,Math.min(82,peak)),y=s.level===2?4:s.level===1?12:25;
 return s.level?'M0 28 C'+(x*.48)+' 28 '+(x*.55)+' '+y+' '+x+' '+y+' S'+(x+(100-x)*.55)+' 28 100 28':'M0 28 Q50 25 100 28';
}
const api={word,plan,timeline,position,geometry};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakBeat=api;
})(globalThis);

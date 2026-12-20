/* V23: local text-only Beat Guide. Lexical stress is distinct from phrase prominence.
   CMU stress patterns, authored exceptions and conservative spelling alignment.
   No audio measurement, external API, or scoring. */
(function(root){'use strict';
const entries={
 i:[['i'],0,'i'],really:[['real','ly'],0,'ea'],want:[['want'],0,'a'],to:[['to'],0,'o'],visit:[['vis','it'],0,'i'],canada:[['ca','na','da'],0,'a'],
 "i'd":[["i'd"],0,'i'],like:[['like'],0,'i'],study:[['stud','y'],0,'u'],abroad:[['a','broad'],1,'oa'],how:[['how'],0,'ow'],was:[['was'],0,'a'],your:[['your'],0,'our'],weekend:[['week','end'],0,'ee'],
 do:[['do'],0,'o'],you:[['you'],0,'ou'],music:[['mu','sic'],0,'u'],she:[['she'],0,'e'],speaks:[['speaks'],0,'ea'],english:[['eng','lish'],0,'e'],very:[['ver','y'],0,'e'],well:[['well'],0,'e'],
 could:[['could'],0,'ou'],help:[['help'],0,'e'],me:[['me'],0,'e'],please:[['please'],0,'ea'],we:[['we'],0,'e'],can:[['can'],0,'a'],make:[['make'],0,'a'],a:[['a'],0,'a'],difference:[['dif','fer','ence'],0,'i'],
 thank:[['thank'],0,'a'],for:[['for'],0,'or'],last:[['last'],0,'a'],sunday:[['sun','day'],0,'u'],went:[['went'],0,'e'],the:[['the'],0,'e'],park:[['park'],0,'a'],walked:[['walked'],0,'a'],with:[['with'],0,'i'],my:[['my'],0,'y'],best:[['best'],0,'e'],friend:[['friend'],0,'ie'],had:[['had'],0,'a'],wonderful:[['won','der','ful'],0,'o'],time:[['time'],0,'i'],together:[['to','geth','er'],1,'e']
};

const lex=typeof module==='object'&&module.exports?require('./copeak-prosody-lexicon.js'):root.CopeakBeatLexicon||{};
const weak=new Set("i you he she it we they me him her us them myself yourself himself herself ourselves themselves my your his her its our their a an the to of at in on for from by with and or but as than is am are was were be been being can could should would may might must shall will do does did have has had that this these those some any if whether because although while since until into onto upon about over under through across between among during before after without within against per nor so there who which whom whose".split(' '));
const contractions=new Set("i'm you're he's she's it's we're they're i've you've we've they've i'd you'd he'd she'd we'd they'd i'll you'll he'll she'll we'll they'll that's there's who's what's".split(' '));
const key=w=>String(w).toLowerCase().replace(/’/g,"'").replace(/^[^a-z]+|[^a-z]+$/g,'');
const modal=new Set("can could should would may might must shall will".split(' '));
const subject=new Set("i you he she it we they".split(' '));
const roles=(words,i)=>{
 const k=key(words[i]),next=key(words[i+1]||''),prev=key(words[i-1]||'');
 if(/n't$/.test(k)||k==='not'||k==='never')return 'content';
 if(['have','has','had'].includes(k))return /(?:ed|en)$/.test(next)||['been','gone','done','seen','made','had','read','written','taken','come','got','found','left','said','thought','given','eaten'].includes(next)?'function':'content';
 if(['do','does','did'].includes(k))return subject.has(next)||['not','never'].includes(next)||subject.has(prev)&&!/^(the|a|an|my|your|his|her|it|this|that|some|something|nothing|homework)$/.test(next)?'function':'content';
 if(modal.has(k)||weak.has(k)||contractions.has(k))return 'function';
 return 'content';
};
const overrides={
 education:['ed','u','ca','tion'],international:['in','ter','na','tion','al'],information:['in','for','ma','tion'],environment:['en','vi','ron','ment'],
 development:['de','vel','op','ment'],beautiful:['beau','ti','ful'],important:['im','por','tant'],communication:['com','mu','ni','ca','tion'],
 create:['cre','ate'],creative:['cre','a','tive'],science:['sci','ence'],scientific:['sci','en','tif','ic'],experience:['ex','pe','ri','ence'],
 organization:['or','gan','i','za','tion'],pronunciation:['pro','nun','ci','a','tion'],university:['u','ni','ver','si','ty'],understand:['un','der','stand'],
 photograph:['pho','to','graph'],photography:['pho','tog','ra','phy'],photographic:['pho','to','graph','ic'],responsibility:['re','spon','si','bil','i','ty'],
 opportunity:['op','por','tu','ni','ty'],technology:['tech','nol','o','gy'],different:['dif','fer','ent'],every:['ev','er','y'],family:['fam','i','ly']
};
function vowelRuns(k){return [...k.matchAll(/[aeiouy]+/g)].map(m=>[m.index,m.index+m[0].length]);}
function align(k,n){
 let parts=overrides[k];
 if(parts&&parts.length===n&&parts.join('')===k){let off=0;return parts.map(p=>{const r=vowelRuns(p)[0],s=off;off+=p.length;return {start:s,end:off,vowel:r?[s+r[0],s+r[1]]:null};});}
 let v=vowelRuns(k).filter(([a,b])=>!(a===0&&k[a]==='y'&&b===1&&/[aeiou]/.test(k[1]||''))); 
 if(v.length>n&&k.endsWith('e')&&v.at(-1)[0]===k.length-1)v.pop();
 if(v.length>n&&k.endsWith('ed')&&v.at(-1)[0]===k.length-2)v.pop();
 if(v.length!==n)return null;
 const cuts=[0];for(let i=1;i<v.length;i++){const left=v[i-1][1],right=v[i][0];cuts.push(Math.max(left,right-1));}cuts.push(k.length);
 return v.map((r,i)=>({start:cuts[i],end:cuts[i+1],vowel:r}));
}
const choose=(k,patterns,words,i)=>{
 if(patterns.length===1)return patterns[0];const prev=key(words[i-1]||'');
 if(patterns.includes('10')&&patterns.includes('01')&&/^(record|present|produce|object|permit|conduct|contract|export|import|increase|decrease|reject|project|contest|progress|convert|suspect|rebel|refuse|conflict|survey)$/.test(k)){
  if(/^(a|an|the|my|your|his|her|our|their|this|that|these|those)$/.test(prev))return '10';
  if(prev==='to'||subject.has(prev)||modal.has(prev))return '01';
 }
 // Prefer the first variant with a spelling alignment, not an invented syllable count.
 return patterns.find(p=>align(k,p.length))||patterns[0];
};
function word(text,level=0,{words=[],index=0,role=level?'content':'function'}={}){
 text=String(text);const k=key(text),entry=Object.hasOwn(entries,k)?entries[k]:null,patterns=lex[k]||null;
 const first=text.search(/[a-z]/i);let slices,stress,estimated=false,known=!!(entry||patterns);
 if(entry){const [parts,primary,vowel]=entry;let off=0;slices=parts.map((p,i)=>{const start=off;off+=p.length;const at=i===primary?p.indexOf(vowel):-1;return {start,end:off,vowel:at>=0?[start+at,start+at+vowel.length]:null};});stress=parts.map((_,i)=>i===primary?'1':'0').join('');}
 else if(patterns){stress=choose(k,patterns,words,index);slices=align(k,stress.length);estimated=patterns.length>1||!slices;}
 if(!slices||first<0){
  return {text,known,estimated:true,role,segments:[{text,level:level?1:0,nucleus:null,stress:null,height:level?.50:.10,estimated:true}]};
 }
 const segments=slices.map((p,i)=>{const start=first+p.start,begin=i?start:0,end=i===slices.length-1?text.length:first+p.end;
  const n=stress[i],strength=level&&n==='1'?level:level&&n==='2'?1:0;
  const height=strength?(n==='2'?.55:level===2?1:.83):.12;
  return {text:text.slice(begin,end),level:strength,nucleus:strength&&p.vowel?[first+p.vowel[0]-begin,first+p.vowel[1]-begin]:null,stress:Number(n),height,estimated};
 });
 return {text,known,estimated,role,segments};
}
function plan(t,{imported=false}={}){
 const rows=t.rows||[{start:0,end:t.words.length,words:t.words,em:t.em||[],breaks:[],direction:''}];
 return rows.map(row=>({...row,breaks:row.breaks||[],items:row.words.map((w,i)=>{
  const role=roles(row.words,i),focus=(row.em||[]).includes(i)&&(!imported||role==='content'),level=focus?2:role==='content'?1:0;
  return word(w,level,{words:row.words,index:i,role});
 })}));
}
function timeline(rows,speed=1){
 speed=speed===.75?.75:1;const events=[];let at=0;
 for(const row of rows){for(const [i,w] of row.items.entries()){for(const [j,s] of w.segments.entries()){
  const duration=(.19+(s.height||0)*.32)/speed;
  events.push({word:row.start+i,segment:j,level:s.level,start:at,end:at+duration});at+=duration;
 }if(row.breaks.includes(i))at+=.15/speed;}
 at+=.28/speed;}
 return {events,duration:at};
}
function position(t,elapsed){if(!t.events.length||elapsed<0||elapsed>=t.duration)return null;const e=t.events.find(e=>elapsed>=e.start&&elapsed<e.end);return e?{...e,progress:(elapsed-e.start)/(e.end-e.start)}:null;}
function geometry(s){
 const peak=s.nucleus?(s.nucleus[0]+s.nucleus[1])/2/Math.max(1,s.text.length)*100:50;
 const x=Math.max(12,Math.min(88,peak)),y=28-24*(s.height??(s.level===2?1:s.level===1?.7:.12));
 return 'M0 28 C'+(x*.48)+' 28 '+(x*.55)+' '+y+' '+x+' '+y+' S'+(x+(100-x)*.55)+' 28 100 28';
}
// Interpolate between vowel anchors with horizontal tangent at each anchor; no overshoot.
function curve(points){
 if(!points.length)return '';let d='M'+points[0].x+' '+points[0].y;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=(b.x-a.x)*.43;d+=' C'+(a.x+dx)+' '+a.y+' '+(b.x-dx)+' '+b.y+' '+b.x+' '+b.y;}
 return d;
}
const api={word,plan,timeline,position,geometry,curve,roles,align};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakBeat=api;
})(globalThis);

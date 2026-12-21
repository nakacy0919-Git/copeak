const assert=require('node:assert/strict'),m=require('../realtalk-mission.js'),engine=require('../realtalk-engine.js');
const dir='../data/realtalk/';
let count=0;
for(const file of [...require(dir+'manifest.json').packs.map(p=>p.file),'encounters-v2.json']){
 for(const s of require(dir+file).scenes){
  for(const r of s.roles)assert(s.turns.some(t=>t.speakerId===r.id));
  for(const t of s.turns){
   assert.equal(engine.compare(t.en,t.en).score,100);
   assert(m.seconds(t.en,0)>m.seconds(t.en,1)&&m.seconds(t.en,1)>m.seconds(t.en,2));
   count++;
  }
 }
}
assert.equal(count,7372);
for(const [i,n] of [80,85,90].entries()){
 assert(m.pass(n,i,true));assert(!m.pass(n-1,i,true));assert(!m.pass(n,i,false));assert(m.pass(100,i,false));
}
class Element{
 children=[];style={};append(n){this.children.push(n)}prepend(n){this.children.unshift(n)}setAttribute(){}removeAttribute(){}replaceChildren(){this.children=[]}showModal(){this.open=true}remove(){}
 find(text){return this.textContent===text?this:this.children.map(c=>c.find(text)).find(Boolean)}
}
let main=new Element,box,rec,u,now=0,pending,interval;
global.document={createElement(tag){const e=new Element;if(tag==='dialog'){box=e;e.querySelector=q=>q==='main'?main:new Element}return e},getElementById(){},body:new Element,addEventListener(){},removeEventListener(){}};
global.addEventListener=global.removeEventListener=()=>{};
global.CopeakRealTalkNative={avatar:()=>new Element};
global.SpeechSynthesisUtterance=class{};
global.speechSynthesis={getVoices:()=>[],speak(v){assert(!rec?.live);u=v},cancel(){}};
global.createMainRecognition=()=>rec={start(){this.live=true;this.onstart()},abort(){this.live=false}};
global.performance={now:()=>now};global.setTimeout=f=>pending=f;global.setInterval=f=>interval=f;
const s=require(dir+'order-v1.json').scenes.find(s=>s.level==='j');
m.open(s);main.find('ミッション開始').onclick();assert(u&&!rec);u.onend();assert(rec.live);
let old=rec;old.onresult({results:[[{transcript:s.turns[1].en}]]});pending();assert(!old.live);let second=u;
old.onend();assert.equal(u,second);u.onend();now=4000;interval();assert(main.find(s.turns[3].en).style.opacity>0);
now=7000;interval();assert(!rec.live);u.onend();now=14000;interval();assert(main.find('役を交代'));main.find('役を交代').onclick();assert(rec.live);box.onclose();assert(!rec.live);
console.log('MISSION_OK',count,'turns, early pass, stale events, timeout, hint, swap, close');

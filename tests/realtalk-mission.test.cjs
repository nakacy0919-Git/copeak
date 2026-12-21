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
 children=[];style={};classList={add(){},remove(){}};append(n){this.children.push(n)}prepend(n){this.children.unshift(n)}setAttribute(){}removeAttribute(){}replaceChildren(){this.children=[]}showModal(){this.open=true}remove(){}
 find(text){return this.textContent===text?this:this.children.map(c=>c.find(text)).find(Boolean)}
}
let main=new Element,box,rec,u,now=0,pending,interval;
global.document={createElement(tag){const e=new Element;if(tag==='dialog'){box=e;e.querySelector=q=>q==='main'?main:new Element}return e},getElementById(){},body:new Element,addEventListener(){},removeEventListener(){}};
global.addEventListener=global.removeEventListener=()=>{};
global.CopeakRealTalkNative={avatar:()=>new Element};
global.SpeechSynthesisUtterance=class{};
global.speechSynthesis={getVoices:()=>[],speak(v){assert(!rec?.live);u=v},cancel(){}};
global.createMainRecognition=()=>rec={start(){this.live=true;this.onstart();this.onaudiostart()},stop(){this.stopping=true},abort(){this.live=false}};
global.performance={now:()=>now};global.setTimeout=f=>pending=f;global.setInterval=f=>interval=f;
const s=require(dir+'order-v1.json').scenes.find(s=>s.level==='j');
global.requestAnimationFrame=f=>f();
const end=r=>{r.live=false;r.onend()};
function say(str,isFinal=false){rec.onresult({results:[Object.assign([{transcript:str}],{isFinal})]})}
function partner(){u.onend();pending();assert(rec.live)}
m.open(s);main.find('リハーサル開始').onclick();assert(u&&!rec);partner();
const first=rec,firstVoice=u;
say("I'd like");assert(main.find("I'd like"));end(first);pending();assert.notEqual(rec,first);
say("hot chocolate, please.",true);pending();assert(rec.stopping);assert.equal(u,firstVoice);
const second=rec;end(second);assert.notEqual(u,firstVoice);assert(main.find(s.turns[0].en));assert(main.find('Accuracy 100%'));
partner();second.onend();assert(rec.live);
now=4000;interval();assert(main.find(s.turns[3].en).style.opacity>0);
now=7000;interval();assert(rec.stopping);say(s.turns[3].en,true);end(rec);assert(main.find('認識結果　'+s.turns[3].en));
partner();now=14000;interval();end(rec);
assert(main.find('役を交代'));assert(main.find(s.turns[0].en));assert(main.find(s.turns[5].en));
main.find('役を交代').onclick();assert(rec.live);box.onclose();assert(!rec.live);
console.log('REHEARSAL_OK',count,'turns, delayed final, reconnect, history, swap, close');

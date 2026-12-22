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
 children=[];style={setProperty(){}};classList={add(){},remove(){}};append(n){this.children.push(n)}prepend(n){this.children.unshift(n)}setAttribute(){}removeAttribute(){}replaceChildren(){this.children=[]}showModal(){this.open=true}remove(){}
 find(text){return this.textContent===text?this:this.children.map(c=>c.find(text)).find(Boolean)}
}
let main=new Element,box,rec,u,now=0,pending,interval;
global.document={createElement(tag){const e=new Element;if(tag==='dialog'){box=e;e.querySelector=q=>q==='main'?main:new Element}return e},getElementById(){},body:new Element,addEventListener(){},removeEventListener(){}};
global.addEventListener=global.removeEventListener=()=>{};
global.CopeakRealTalkNative={avatar:()=>new Element};
let plays=0, cues=0;
global.RealTalkAudio={create:()=>({
 voices:()=>[],selected:"auto",native:true,prepare(){}, unlock(){}, stop(){}, close(){}, cue(){cues++},
 speak(turn,rate,onend,onerror){plays++;u={turn,rate,onend,onerror}}
})};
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
say("hot chocolate, please.",true);pending();pending();
const shared=rec;
assert(rec.live);assert.notEqual(u,firstVoice);assert(main.find('100'));assert(main.find('%'));
function cumulative(...texts){rec.onresult({results:texts.map(transcript=>Object.assign([{transcript}],{isFinal:true}))})}
let history=['hot chocolate, please.',s.turns[2].en];
cumulative(...history);partner();assert.equal(rec,shared);
now=4000;interval();assert(main.find(s.turns[3].en).style.opacity>0);
now=7000;interval();history.push(s.turns[3].en);cumulative(...history);pending();
assert(main.find('認識結果　'+s.turns[3].en));assert.equal(rec,shared);
partner();history.push(s.turns[4].en);cumulative(...history);now=14000;interval();pending();
assert(main.find('未採点'));assert(main.find('総合 Accuracy'));assert(main.find('役を交代'));assert(!rec.live);
assert(main.find(s.turns[0].en));assert(main.find(s.turns[5].en));
main.find('役を交代').onclick();assert(rec.live);box.onclose();assert(!rec.live);
console.log('CONTINUOUS_OK',count,'turns, continuous mic, echo, reconnect, history, unscored, close');
for(const mode of ['error','no-event','muted']){
 rec=null;u=null;m.open(s);
 if(mode==='muted'){
  const checkbox=main.find('相手のセリフを読み上げる').children[0];
  checkbox.checked=false;checkbox.onchange();
 }
 const cueCount=cues;
 main.find('リハーサル開始').onclick();
 assert.equal(cues,cueCount+1);
 if(mode==='muted'){
  assert.equal(u,null);pending();
 }else{
  if(mode==='error')u.onerror();else pending();
  assert(!rec);assert(main.find('タップして再生'));
  const before=plays;
  main.find('タップして再生').onclick();assert.equal(plays,before+1);
  u.onend();
 }
 pending();assert(rec.live);
 u?.onend();assert(rec.live);box.onclose();
}
console.log('AUDIO_TURN_OK playback completion, explicit recovery, muted, late end');
rec=null;u=null;m.open(s);main.find('リハーサル開始').onclick();partner();
for(let i=1;i<=5;i+=2){
 if(i>1){
  const stalled=rec;
  pending();assert(!stalled.live);pending();assert.notEqual(stalled,rec);
  stalled.onend();assert(rec.live);
 }
 say(s.turns[i].en,true);pending();pending();
 if(i<5)partner();
}
assert(main.find('総合 Accuracy'));assert(!main.find('未採点'));
console.log('THREE_REPLIES_OK silent recognizer after playback, late end, automatic recovery');

// Both roles: no partner TTS, finalized segments are isolated, and both sides
// contribute to the same Accuracy summary. Use actual simulated timer ordering.
let seq=0,tasks=new Map();
global.setTimeout=(fn,ms=0)=>{const id=++seq;tasks.set(id,{fn,at:now+ms});return id};
global.setInterval=(fn,ms)=>{const id=++seq;tasks.set(id,{fn,at:now+ms,repeat:ms});return id};
global.clearTimeout=global.clearInterval=id=>tasks.delete(id);
function elapsed(ms){
 const until=now+ms;
 for(;;){
  const due=[...tasks].filter(([,t])=>t.at<=until).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;
  const [id,t]=due;now=t.at;
  if(t.repeat)t.at+=t.repeat;else tasks.delete(id);
  t.fn();
 }
 now=until;
}
function findNodes(element,pred){return [element,...element.children.flatMap(c=>findNodes(c,pred))].filter(pred)}
function activeCards(){return findNodes(main,n=>n.className?.includes('tm-dual'))}
function setupBoth(display){
 tasks.clear();rec=null;u=null;now=0;
 m.open(s);main.find('二役で練習').onclick();
 assert(!main.find('相手のセリフを読み上げる'));
 if(display)main.find(display).onclick();
 main.find('リハーサル開始').onclick();
 assert(rec.live);
}
const startPlays=plays,startCues=cues;
setupBoth();
const bothMic=rec;
assert.equal(main.find(s.turns[0].en).style.opacity,1);
assert(!main.find('ヒントを見る'));
let allHistory=[];
for(const [i,t] of s.turns.entries()){
 const card=activeCards().at(-1);
 assert(card.className.includes(t.speakerId===s.roles[0].id?'tm-left':'tm-right'));
 assert.equal(activeCards().length,i+1);
 // An exact but interim result alone must not advance.
 const raw=[...allHistory,t.en].map((transcript,k)=>Object.assign([{transcript}],{isFinal:k<allHistory.length}));
 rec.onresult({results:raw});elapsed(800);
 assert.equal(activeCards().length,i+1);
 allHistory.push(t.en);cumulative(...allHistory);elapsed(480);
 if(i<s.turns.length-1)assert.equal(rec,bothMic);
}
assert.equal(plays,startPlays);assert.equal(cues,startCues);
assert(main.find('総合 Accuracy'));assert(main.find('達成 6 / 6'));assert(main.find('二役 · 6 / 6 発話を採点'));
assert(main.find('記憶に挑戦'));assert(main.find('テンポアップ'));
assert.equal(activeCards().length,6);assert(!bothMic.live);
main.find('記憶に挑戦').onclick();
let hint=main.find(s.turns[0].en);assert.equal(Number(hint.style.opacity),0);
elapsed((m.seconds(s.turns[0].en,1)*.5+0.3)*1000);
assert(Number(hint.style.opacity)>0);
box.onclose();tasks.clear();

setupBoth('暗記に挑戦');
hint=main.find(s.turns[0].en);elapsed((m.seconds(s.turns[0].en,1)-.5)*1000);assert.equal(Number(hint.style.opacity),0);
main.find('ヒントを見る').onclick();assert.equal(Number(hint.style.opacity),1);
// If a line is silent or skipped, the next turn uses a clean recognition session.
const silent=rec;main.find('スキップ').onclick();
assert(!silent.live&&rec!==silent&&rec.live);
silent.onend();assert(rec.live);
assert.equal(activeCards().length,2);
box.onclose();tasks.clear();
console.log('BOTH_ROLES_OK full text, delayed hint, manual hint, 6 scored lines, no TTS, tempo controls, clean skip');

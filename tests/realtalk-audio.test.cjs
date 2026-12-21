const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname, '../data/realtalk');
const data = name => JSON.parse(fs.readFileSync(path.join(dir, name)));
const index = data('speech/index.json');
const manifest = data('manifest.json');
const banks = new Map();
let turns = 0;
for (const file of [...manifest.packs.map(pack => pack.file), 'encounters-v2.json']) {
 for (const scene of data(file).scenes) {
  for (const turn of scene.turns) {
   const [name, start, length] = index[turn.en];
   if (!banks.has(name)) banks.set(name, fs.readFileSync(path.join(dir, 'speech', name)));
   const bytes = banks.get(name);
   assert(start >= 0 && length > 0 && start + length <= bytes.length);
   assert.equal(bytes[start], 0xff);
   assert.equal(bytes[start + 1] & 0xe0, 0xe0);
   turns++;
  }
 }
}
assert.equal(turns, 7372);

let player, resolveFetch, ranged, revoked = false;
class Media {
 constructor() { player = this; }
 play() { return Promise.resolve(); }
 pause() {}
 removeAttribute() {}
 load() {}
}
global.Audio = Media;
global.fetch = async (url, options) => {
 if (url.endsWith('index.json')) return {ok: true, json: async () => index};
 ranged = options.headers.Range;
 return new Promise(resolve => { resolveFetch = resolve; });
};
global.URL.createObjectURL = () => 'blob:realtalk';
global.URL.revokeObjectURL = () => { revoked = true; };
require('../realtalk-audio.js');
(async () => {
 const turn = {en: 'When is it due?', speakerId: 'B'};
 const [name, start, length] = index[turn.en];
 const scene = {turns: [turn]};
 let completions = 0;
 const ended = () => { completions++; };
 const audio = global.RealTalkAudio.create(scene);
 audio.prepare('A'); audio.unlock();
 audio.speak(turn, .75, ended, assert.fail);
 await new Promise(setImmediate);
 assert.equal(ranged, 'bytes=' + start + '-' + (start + length - 1));
 audio.stop();
 resolveFetch({ok: true, status: 200, blob: async () => new Blob([banks.get(name)])});
 await new Promise(setImmediate);
 assert.notEqual(player.src, 'blob:realtalk');
 audio.speak(turn, 1.25, ended, assert.fail);
 assert.equal(player.src, 'blob:realtalk');
 assert.equal(player.playbackRate, 1.25);
 assert.equal(completions, 0);
 const oldEnd = player.onended;
 oldEnd(); assert.equal(completions, 1);
 audio.close(); oldEnd(); assert.equal(completions, 1);
 assert(revoked);
 const voices = [
  {name:'Standard',voiceURI:'standard',lang:'en-US',localService:true},
  {name:'Samantha Enhanced',voiceURI:'enhanced',lang:'en-US',localService:true},
  {name:'Japanese Premium',voiceURI:'ja',lang:'ja-JP',localService:true}
 ];
 let utterance, saved, cancels = 0;
 global.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
 global.speechSynthesis = {getVoices:()=>voices,speak(u){utterance=u},cancel(){cancels++}};
 global.localStorage = {getItem:()=>saved, setItem(k,v){saved=v}};
 const browser = global.RealTalkAudio.create(scene);
 browser.prepare('A'); browser.speak(turn,.9,ended,assert.fail);
 assert.equal(utterance.voice.voiceURI,'enhanced');
 assert.equal(utterance.text,turn.en); assert.equal(utterance.rate,.9);
 assert.deepEqual(browser.voices().map(v=>v.voiceURI),['enhanced','standard']);
 const stale = utterance.onend;
 browser.speak(turn,1.25,ended,assert.fail);
 stale(); assert.equal(completions,1); assert.equal(cancels,1);
 assert.equal(utterance.voice.voiceURI,'enhanced');
 utterance.onend(); assert.equal(completions,2);
 browser.unlock(true);
 assert.equal(utterance.voice.voiceURI,'enhanced');
 browser.speak(turn,1.25,ended,assert.fail);
 const lateEnd = utterance.onend;
 utterance.onerror();
 await new Promise(setImmediate);
 resolveFetch({ok:true,status:200,blob:async()=>new Blob([banks.get(name)])});
 await new Promise(setImmediate);
 lateEnd(); assert.equal(completions,2);
 assert.equal(player.src,'blob:realtalk');
 assert.equal(player.playbackRate,1.25);
 player.onended(); assert.equal(completions,3);
 browser.close(); voices.length=0; const empty=global.RealTalkAudio.create(scene); empty.speak(turn,1,ended,assert.fail);
 assert.equal(utterance.lang,'en-US'); assert.equal(utterance.voice,undefined);
 empty.close();
 Object.defineProperty(global,'navigator',{value:{platform:'MacIntel',maxTouchPoints:5},configurable:true});
 const ipad=global.RealTalkAudio.create(scene);
 const last=utterance;
 ipad.unlock(true); ipad.prepare('A'); ipad.speak(turn,1,ended,assert.fail);
 await new Promise(setImmediate);
 resolveFetch({ok:true,status:200,blob:async()=>new Blob([banks.get(name)])});
 await new Promise(setImmediate);
 assert.equal(utterance,last); assert.equal(player.src,'blob:realtalk');
 ipad.close();
 console.log('BROWSER_VOICE_OK quality ranking, language, iPad routing, speed and stale callbacks');
 console.log('REALTALK_AUDIO_OK', turns, 'turns covered; ranges, speed, cancellation and completion');
})().catch(error => { console.error(error); process.exitCode = 1; });

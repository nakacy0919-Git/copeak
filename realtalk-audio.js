// Browser voices are the default. Keep prepared clips available as a backup.
(function (root) {
 'use strict';
 const base = './data/realtalk/speech/';
 let catalog;
 function loadCatalog() {
  if (!catalog) catalog = fetch(base + 'index.json').then(response => {
   if (!response.ok) throw Error('音声一覧を読み込めません');
   return response.json();
  }).catch(error => { catalog = null; throw error; });
  return catalog;
 }

 function create(scene) {
  const player = new Audio();
  const synth = root.speechSynthesis;
  const native = !!(synth && root.SpeechSynthesisUtterance);
  let selected = 'auto', warming, startupTimer;
  try { selected = root.localStorage.getItem('realtalk.voice') || 'auto'; } catch {}
  function rank(voice) {
   const name = voice.name;
   let quality = 0;
   if (/premium|enhanced|natural|neural|拡張|プレミアム|ナチュラル/i.test(name)) quality = 4;
   else if (/Google US English|Samantha|Ava|Allison|Serena|Zoe|Aria|Jenny/i.test(name)) quality = 3;
   else if (/Google|Microsoft/i.test(name)) quality = 2;
   if (/compact|eSpeak|novelty/i.test(name)) quality = -1;
   return quality * 10 + (/^en[-_]US$/i.test(voice.lang) ? 3 : 0) + 4 * Number(!!voice.localService);
  }
  function voices() {
   return (synth?.getVoices() || []).filter(v => /^en(?:[-_]|$)/i.test(v.lang))
    .sort((a, b) => rank(b) - rank(a));
  }
  function chooseVoice() {
   const list = voices();
   return list.find(v => v.voiceURI === selected) || list[0];
  }
  function setVoice(id) {
   selected = id;
   try { root.localStorage.setItem('realtalk.voice', id); } catch {}
  }
  function useBrowser() { return native && selected !== 'recorded'; }
  const clips = new Map();
  const urls = new Map();
  const controller = new AbortController();
  let context, generation = 0, primed = false, playingClip = false, activeUtterance;
  const silentWave = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';
  function clip(text) {
   if (!clips.has(text)) clips.set(text, loadCatalog().then(async catalog => {
    const entry = catalog[text];
    if (!entry) throw Error('教材の音声がありません');
    const [file, start, size] = entry;
    const response = await fetch(base + file, {
     headers: { Range: 'bytes=' + start + '-' + (start + size - 1) }, signal: controller.signal
    });
    if (!response.ok) throw Error('読み上げ音声を取得できません');
    const bytes = await response.blob();
    const part = response.status === 206 ? bytes : bytes.slice(start, start + size);
    if (part.size !== size || controller.signal.aborted) throw Error('音声の読み込みが中断されました');
    const url = URL.createObjectURL(new Blob([part], {type: 'audio/mpeg'}));
    urls.set(text, url);
    return url;
   }).catch(error => { clips.delete(text); throw error; }));
   return clips.get(text);
  }
  function unlock(warmVoice = false) {
   // On a learner-first scene the first audible partner turn is asynchronous.
   if (warmVoice && useBrowser() && !warming) {
    try {
     warming = new root.SpeechSynthesisUtterance(' ');
     const voice = chooseVoice();
     if (voice) warming.voice = voice;
     warming.lang = voice?.lang || 'en-US'; warming.volume = 0;
     warming.onend = warming.onerror = () => { warming = null; };
     synth.speak(warming);
    } catch { warming = null; }
   }
   try {
    const Context = root.AudioContext || root.webkitAudioContext;
    if (Context && !context) context = new Context();
    if (context && context.state !== 'running') context.resume().catch(() => {});
   } catch {}
   if (!primed) {
    player.src = silentWave;
    primed = true;
    player.play()?.catch(() => { primed = false; });
   }
  }
  function cue() {
   if (!context || context.state !== 'running') return;
   const start = context.currentTime;
   const osc = context.createOscillator(), gain = context.createGain();
   osc.frequency.setValueAtTime(620, start);
   osc.frequency.exponentialRampToValueAtTime(930, start + .085);
   gain.gain.setValueAtTime(.001, start);
   gain.gain.exponentialRampToValueAtTime(.075, start + .012);
   gain.gain.exponentialRampToValueAtTime(.001, start + .11);
   osc.connect(gain).connect(context.destination);
   osc.onended = () => { osc.disconnect(); gain.disconnect(); };
   osc.start(start); osc.stop(start + .12);
  }
  function cancelWarmup() {
   if (!warming) return;
   warming.onend = warming.onerror = null; warming = null; synth.cancel();
  }
  function stop() {
   generation++; clearTimeout(startupTimer);
   player.onended = player.onerror = null;
   if (playingClip) player.pause();
   playingClip = false;
   if (activeUtterance) {
    activeUtterance.onend = activeUtterance.onerror = null;
    activeUtterance = null;
    root.speechSynthesis?.cancel();
   }
  }
  function speak(turn, rate, ended, failed) {
   cancelWarmup();
   stop();
   const ticket = generation;
   const fail = () => { if (ticket === generation) failed(); };
   let backup = false;
   function fallback() {
    if (generation !== ticket || backup) return;
    backup = true;
    clearTimeout(startupTimer);
    if (activeUtterance) {
     activeUtterance.onstart = activeUtterance.onend = activeUtterance.onerror = null;
     activeUtterance = null;
     try { synth.cancel(); } catch {}
    }
    playPrepared();
   }
   if (useBrowser()) {
    try {
     const voice = chooseVoice();
     const utterance = new root.SpeechSynthesisUtterance(turn.en);
     utterance.lang = voice?.lang || 'en-US';
     if (voice) utterance.voice = voice;
     utterance.rate = rate;
     activeUtterance = utterance;
     utterance.onstart = () => { if (generation === ticket) clearTimeout(startupTimer); };
     utterance.onend = () => {
      if (generation !== ticket || backup) return;
      clearTimeout(startupTimer); activeUtterance = null; ended();
     };
     utterance.onerror = fallback;
     // Some devices decline an asynchronous first utterance without an error event.
     startupTimer = setTimeout(() => {
      if (ticket === generation && activeUtterance === utterance && !synth.speaking) fallback();
     }, 1350);
     if (synth.paused) synth.resume();
     synth.speak(utterance);
    } catch { fallback(); }
    return;
   }
   function playClip(url) {
    if (generation !== ticket) return;
    playingClip = true;
    player.src = url; player.playbackRate = rate; player.preservesPitch = true;
    player.onended = () => { if (generation === ticket) ended(); };
    player.onerror = fail;
    try { player.play().catch(fail); } catch { fail(); }
   }
   // A tap on retry must reach play() inside the user gesture on WebKit.
   function playPrepared() {
    if (urls.has(turn.en)) playClip(urls.get(turn.en));
    else clip(turn.en).then(playClip).catch(fail);
   }
   playPrepared();
  }
  function prepare(role) {
   if (useBrowser()) { voices(); return; }
   for (const t of scene.turns) if (t.speakerId !== role) clip(t.en).catch(() => {});
  }
  function close() {
   cancelWarmup();
   stop(); controller.abort();
   player.removeAttribute('src'); player.load();
   for (const url of urls.values()) URL.revokeObjectURL(url);
   context?.close().catch(() => {});
  }
  return { unlock, cue, speak, stop, prepare, close, voices, setVoice, native, get selected() { return selected; } };
 }
 root.RealTalkAudio = { create };
})(globalThis);

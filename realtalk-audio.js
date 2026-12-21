// Reuse one unlocked media element across asynchronous partner turns on iPad.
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
  function unlock() {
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
  function stop() {
   generation++;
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
   stop();
   const ticket = generation;
   function fallback() {
    if (generation !== ticket || activeUtterance) return;
    player.onended = player.onerror = null;
    player.pause();
    try {
     const synth = root.speechSynthesis;
     const u = new SpeechSynthesisUtterance(turn.en);
     u.lang = 'en-US'; u.rate = rate;
     const voice = root.CopeakRealTalk.voiceCandidates(synth.getVoices(), turn.speakerId)[0];
     if (voice) u.voice = voice;
     activeUtterance = u;
     u.onend = () => { if (generation === ticket) ended(); };
     u.onerror = () => { if (generation === ticket) failed(); };
     synth.resume(); synth.speak(u);
    } catch { failed(); }
   }
   function playClip(url) {
    if (generation !== ticket) return;
    playingClip = true;
    player.src = url; player.playbackRate = rate; player.preservesPitch = true;
    player.onended = () => { if (generation === ticket) ended(); };
    player.onerror = fallback;
    try { player.play().catch(fallback); } catch { fallback(); }
   }
   // A tap on retry must reach play() inside the user gesture on WebKit.
   if (urls.has(turn.en)) playClip(urls.get(turn.en));
   else clip(turn.en).then(playClip).catch(fallback);
  }
  function prepare(role) {
   for (const t of scene.turns) if (t.speakerId !== role) clip(t.en).catch(() => {});
  }
  function close() {
   stop(); controller.abort();
   player.removeAttribute('src'); player.load();
   for (const url of urls.values()) URL.revokeObjectURL(url);
   context?.close().catch(() => {});
  }
  return { unlock, cue, speak, stop, prepare, close };
 }
 root.RealTalkAudio = { create };
})(globalThis);

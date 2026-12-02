/* Reading Journey speed quality, independent of speech recognition.
 * Never delete or rewrite historical results. Legacy speeds without enough
 * evidence at >=200 WPM are withheld from growth statistics, not declared false.
 * Valid measured speeds above 200 remain eligible. */
(function(root){
 'use strict';
 const finite=(v)=>typeof v==='number'&&Number.isFinite(v);
 const positive=v=> (typeof v==='number'||(typeof v==='string'&&v.trim()))&&Number.isFinite(Number(v))&&Number(v)>0?Number(v):null;
 const excessive=(words,ref)=>words>Math.max(ref*1.35,ref+8);
 function metadata(raw,count,reference,elapsedMinutes){
  if(![raw,count,reference].every(n=>Number.isInteger(n)&&n>0)||count>raw||!finite(elapsedMinutes)||elapsedMinutes<=0)return null;
  return {version:1,rawWords:raw,scoredWords:count,referenceWords:reference,elapsedMinutes};
 }
 function assess(log,reference){
  const speed=positive(log?.wpm);
  if(speed===null)return {wpm:null,held:false};
  const hold=()=>({wpm:null,held:true});
  const ok=()=>({wpm:speed,held:false});
  const m=log.wpmMeasurement;
  if(m?.version===1){
   const {rawWords,scoredWords,referenceWords,elapsedMinutes}=m;
   if(!metadata(rawWords,scoredWords,referenceWords,elapsedMinutes)||Math.round(scoredWords/elapsedMinutes)!==speed)return hold();
   return excessive(scoredWords,referenceWords)?hold():ok();
  }
  // Older duration was rounded to seconds. Allow for rounding and the
  // processing interval, and do not infer a corrected score from old data.
  const duration=positive(log.durationSeconds);
  const ref=positive(reference);
  if(duration!==null&&duration>=3&&ref!==null){
   const minimumWords=Math.max(0,(speed-.5)*Math.max(0,duration-2)/60);
   if(excessive(minimumWords,ref))return hold();
   return ok();
  }
  return speed>=200?hold():ok();
 }
 root.CopeakWpmHistory=Object.freeze({metadata,assess});
})(typeof globalThis!=='undefined'?globalThis:window);

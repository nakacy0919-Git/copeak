/* V13: session-only validation; no raw audio, transcripts, identifiers or timestamps. */
(function(root){'use strict';
const LIMIT=500,VERSION='v16-legacy-pitch-quality',one=(v,a,def)=>a.includes(v)?v:def;
const num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max?Math.round(v*1000)/1000:null;
function band(s){return s===null||!Number.isInteger(s)||s<0||s>100?null:s>=90?5:s>=75?4:s>=60?3:s>=40?2:1;}
function snapshot({index,mode,assessment,signal,rhythm,stress,offline,words,recorded}){
 if(!Number.isInteger(index)||index<0||index>7||!recorded||!assessment||['live','processing','demo'].includes(assessment.state))return null;
 const score=offline&&assessment.showScore&&Number.isInteger(assessment.score)&&assessment.score>=0&&assessment.score<=100?assessment.score:null;
 return {version:VERSION,example:index+1,mode:index===0?one(mode,['neutral','enthusiasm','subject'],'neutral'):'standard',status:score!==null?'scored':offline?'held':'reanalysis_unavailable',score,band:band(score),voiced_coverage:num(signal?.coverage,0,1),pitch_confidence:num(signal?.confidence,0,1),pitch_range_st:num(signal?.range,0,100),speech_span_s:num(rhythm?.span??signal?.span,0,60),frame_coverage:num(rhythm?.coverage,0,1),pause_count:Number.isInteger(rhythm?.pauses?.length)?rhythm.pauses.length:null,energy_contrast_db:num(stress?.contrast,0,120),word_check:words?.state==='finished'?(words.complete?'complete':'incomplete'):'unconfirmed'};
}
function observation(s,review){
 if(!s||s.version!==VERSION||review?.consent!==true)return null;
 const rating=v=>Number.isInteger(v)&&v>=1&&v<=5?v:null;
 return {...s,teacher_pitch:rating(review.pitch),teacher_stress:rating(review.stress),teacher_rhythm:rating(review.rhythm),device:one(review.device,['tablet','computer','phone','other'],'unspecified'),speaker:one(review.speaker,['english_speaker','english_learner'],'unspecified'),seen_score:review.seen===true?'yes':'not_reported'};
}
function stats(rows){const paired=rows.filter(x=>x.band!==null&&x.teacher_pitch!==null),scored=rows.filter(x=>x.score!==null).length,n=paired.length;const diff=paired.map(x=>x.band-x.teacher_pitch);
 return {n:rows.length,scored,held:rows.length-scored,paired:n,holdRate:rows.length?(rows.length-scored)/rows.length:null,exact:n?diff.filter(x=>x===0).length/n:null,withinOne:n?diff.filter(x=>Math.abs(x)<=1).length/n:null,meanBandDiff:n?diff.reduce((a,b)=>a+b,0)/n:null};
}
function groups(rows,field){if(!['device','speaker','mode'].includes(field))return [];return [...new Set(rows.map(x=>x[field]))].sort().map(key=>({key,...stats(rows.filter(x=>x[field]===key))}));}
const columns=['version','example','mode','status','score','band','teacher_pitch','teacher_stress','teacher_rhythm','device','speaker','seen_score','voiced_coverage','pitch_confidence','pitch_range_st','speech_span_s','frame_coverage','pause_count','energy_contrast_db','word_check'];
function csv(rows){const esc=v=>{let s=String(v??'');if(typeof v==='string'&&/^[\s\u0000-\u001f]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};return [columns.join(','),...rows.map(x=>columns.map(k=>esc(x[k])).join(','))].join('\r\n')+'\r\n';}
function session(){let rows=[],latest=null,added=false;return {setLatest(s){latest=s;added=false;},resetLatest(){latest=null;added=false;},add(review){if(added||rows.length>=LIMIT)return false;const row=observation(latest,review);if(!row)return false;rows.push(row);added=true;return true;},ready(){return !!latest&&!added&&rows.length<LIMIT;},hasLatest(){return !!latest;},rows(){return rows.map(x=>({...x}));},clear(){rows=[];latest=null;added=false;}};}
const api={band,snapshot,observation,stats,groups,csv,session};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakResearch=api;
})(globalThis);

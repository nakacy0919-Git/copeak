/* WPM-only protection for a single-pass reading task.
 * Never mutates transcripts, recognition state, alignment or Accuracy.
 * A repeat is considered only when a near-complete pass is duplicated at the
 * start of the recognized text and the recognized length exceeds the lesson.
 * Ordinary hesitations, short repeated words and unrelated extra speech remain
 * in the historic gross WPM count. Ambiguous data is left unchanged. */
(function(root){
 'use strict';
 function countSinglePass(spoken,reference){
  if(!Array.isArray(spoken)||!Array.isArray(reference))return 0;
  const total=spoken.length,n=reference.length;
  if(n<8||total<n+8)return total;
  const minPass=Math.max(8,Math.ceil(n*.85)),maxPass=Math.ceil(n*1.15);
  const opening=Math.min(5,n);
  if(!reference.slice(0,opening).every((word,i)=>spoken[i]===word))return total;
  let best=total;
  // Detect two copies, or a full copy plus a replayed prefix. A short prefix
  // alone is never sufficient: one pass must be near the lesson's full length.
  for(let split=8;split<=Math.min(maxPass,total-8);split++){
   const rest=total-split,long=Math.max(split,rest),short=Math.min(split,rest);
   if(long<minPass||long>maxPass||short<8)continue;
   if(!reference.slice(0,opening).every((word,i)=>spoken[split+i]===word))continue;
   // Do not flag a naturally repeated opening in a normal lesson body.
   if(split<n&&reference.slice(split,split+opening).length===opening&&reference.slice(0,opening).every((word,i)=>reference[split+i]===word))continue;
   let identical=true;
   for(let i=0;i<short;i++)if(spoken[i]!==spoken[split+i]){identical=false;break;}
   if(!identical)continue;
   // Verify the longer pass is a near-complete reading of the reference.
   // A monotone subsequence tolerates occasional extra/missed recognition words.
   const offset=split>=rest?0:split;
   let ri=0,matched=0;
   for(let i=0;i<long;i++){
    const word=spoken[offset+i];let found=-1;
    for(let j=ri;j<Math.min(n,ri+5);j++)if(reference[j]===word){found=j;break;}
    if(found>=0){matched++;ri=found+1;}
   }
   if(matched<minPass)continue;
   best=Math.min(best,long);
  }
  return best;
 }
 function count(spoken,reference){
  return countSinglePass(spoken,reference);
 }
 root.CopeakWpmGuard=Object.freeze({count});
})(typeof globalThis!=='undefined'?globalThis:window);

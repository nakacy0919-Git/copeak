/* Shared, deterministic ASR transcript scoring for Imagine. No external requests. */
(function(root){
'use strict';
function tokens(text){return String(text||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[a-z0-9]+(?:['’][a-z0-9]+)*/g)?.map(w=>w.replace(/’/g,"'"))||[]}
function align(reference,spoken){
 const a=tokens(reference),b=tokens(spoken),n=a.length,m=b.length;
 const dp=Array.from({length:n+1},()=>new Uint16Array(m+1));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=a[i]===b[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
 const pairs=[];let i=0,j=0;
 while(i<n&&j<m){if(a[i]===b[j]&&dp[i][j]===1+dp[i+1][j+1]){pairs.push([i,j]);i++;j++}
 else if(dp[i][j+1]===dp[i][j])j++;else i++}
 return {pairs,matched:pairs.length,total:n,spoken:m,accuracy:n?Math.round(100*pairs.length/n):0};
}
function measure(reference,spoken,elapsedMs){const r=align(reference,spoken);return {...r,wpm:r.spoken&&elapsedMs>0?Math.round(r.spoken/Math.max(elapsedMs/60000,.01)):null}}
function sceneFor(pairs,ends,current=0){let scene=current;for(let next=current+1;next<ends.length;next++){
 const start=ends[next-1],end=ends[next];const hits=pairs.filter(p=>p[0]>=start&&p[0]<end);
 // Two aligned words in a new scene prevent isolated function words from jumping ahead.
 if(hits.length>=2)scene=next;
 }return scene}
const api={tokens,align,measure,sceneFor};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakImagineScore=api;
})(typeof window==='object'?window:globalThis);

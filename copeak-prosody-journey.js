/* V18 stage goals; no automatic emotional or lexical stress grading. */
(function(root){'use strict';
const stages=[
 ['Accuracy','正しく読む','単語を飛ばさず、ゆっくりでも最後まで読もう。'],
 ['Fluency','滑らかに読む','意味のまとまりで語をつなげよう。/ は区切りの例で、必ず止まる必要はありません。'],
 ['Intonation','抑揚をつけて読む','声の上がり下がりを意識しよう。曲線は読み方の一例です。'],
 ['Expression','表現豊かに読む','大切な語を少し長く、明瞭に。気持ちや意味を伝えよう。']
];
const stage=v=>Number.isInteger(v)&&v>=1&&v<=4?v:1,finite=Number.isFinite,clamp=v=>Math.max(0,Math.min(100,Math.round(v)));
function evaluate({step,metrics,words,rhythm,assessment,signal,template,finished,offline,hasAudio,self}){
 const n=stage(step),out=(state,title,tip,value=null)=>({state,title,tip,value});
 if(!finished||!hasAudio)return out('idle','練習待ち',stages[n-1][2]);
 if(n===4)return self?out('clear','自己確認クリア！','聞き直して、意識した読み方を確認できました。'):out('review','聞き直してみよう','Replayで自分の声を聞き、大切な語を意識できたか確認しよう。');
 const recognized=words?.state==='finished'&&words.total===template?.words?.length&&Number.isInteger(words.confirmed)&&words.confirmed>=0&&words.confirmed<=words.total&&finite(metrics?.accuracy);
 const complete=recognized&&words.complete===true&&words.confirmed===words.total;
 if(!recognized)return out('hold','認識を確認しよう','文字起こしが確定していません。マイクを確認して再挑戦しましょう。');
 if(n===1)return out(complete?'clear':'practice',complete?'すべての語が一致！':'もう一度読んでみよう',complete?'次は意味のまとまりで読もう。':'認識結果を見て、読み飛ばした語を意識しよう。',clamp(metrics.accuracy));
 if(!complete)return out('practice','まず全文を読もう','認識結果を確認して、最後まで読みましょう。');
 if(n===2){
 if(!offline||!rhythm?.ok||!finite(rhythm.coverage)||rhythm.coverage<.8||!finite(rhythm.span)||rhythm.span<1||!Array.isArray(rhythm.pauses)||!finite(metrics.wpm)||metrics.estimated)return out('hold','測定を確認しよう','休止や時間の測定が不足しました。再挑戦しましょう。');
 const count=rhythm.pauses.filter(p=>finite(p.duration)&&p.duration>(template.passage?1.5:.65)).length;
 return out(count?'practice':'clear',count?'まとまりで読んでみよう':'流れの練習目標を達成！',count?'長い休止候補が'+count+'回ありました。意味のまとまりを意識しよう。':'次は声の高低に変化をつけよう。',count);
 }
 if(!offline||!assessment?.quality?.ok||!finite(signal?.range)||signal.range<0)return out('hold','音声品質を確認しよう',assessment?.advice||'声の高さを十分に測定できませんでした。');
 const v=clamp(100*Math.min(signal.range/2.5,12/Math.max(.01,signal.range)));
 return out(v>=80?'clear':'practice',v>=80?'高低の変化を確認！':'高低を意識してみよう',v>=80?'次は大切な語に気持ちを込めよう。':signal.range>12?'無理に声を上下させず自然に読もう。':'声の高低に少し変化をつけよう。',v);
}
const cuts=[[2],[1],[],[],[2],[3],[],[1]];
function chunks(index,words){return words.map((text,i)=>({text,breakAfter:(cuts[index]||[]).includes(i)&&i<words.length-1}));}
const KEY='copeak-journey-v18',valid=k=>/^(?:s[0-7]:(?:neutral|enthusiasm|subject)|p[0-9]{1,2}):[1-4]$/.test(k);
function sanitize(raw){const o={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return o;for(const [k,v] of Object.entries(raw)){if(!valid(k)||!v||!Number.isInteger(v.attempts)||v.attempts<1||v.attempts>9999)continue;o[k]={attempts:v.attempts,cleared:v.cleared===true,best:Number.isInteger(v.best)&&v.best>=0&&v.best<=100?v.best:null};}return o;}
function controller(storage){let data={},persist=false;const save=()=>{if(!persist)return true;try{storage.setItem(KEY,JSON.stringify(data));return true;}catch{persist=false;return false;}};
 function combine(k,a,b){if(!a)return b;const vs=[a.best,b.best].filter(finite);return {attempts:Math.min(9999,a.attempts+b.attempts),cleared:a.cleared||b.cleared,best:vs.length?(k.endsWith(':2')?Math.min(...vs):Math.max(...vs)):null};}
 return {get:k=>data[k]||null,record(k,r){if(!valid(k)||!['clear','practice'].includes(r.state))return true;data[k]=combine(k,data[k],{attempts:1,cleared:r.state==='clear',best:finite(r.value)?clamp(r.value):null});return save();},enable(){if(persist)return true;try{const raw=storage.getItem(KEY);if(raw&&raw.length>32000)return false;const saved=sanitize(raw?JSON.parse(raw):{});for(const [k,v] of Object.entries(data))saved[k]=combine(k,saved[k],v);data=saved;persist=true;return save();}catch{return false;}},disable(){persist=false;try{storage?.removeItem(KEY);return true;}catch{return false;}},clear(){data={};try{storage?.removeItem(KEY);return true;}catch{return false;}},forget(){data={};persist=false;}};
}
const api={stages,stage,evaluate,chunks,sanitize,controller};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakJourney=api;
})(globalThis);

/* V15 learner-facing metrics. Word matching and reading speed are not phoneme accuracy. */
(function(root){'use strict';
function reading({words,rhythm,active,refining,demo,offline}){
 const empty={accuracy:null,wpm:null,caption:'単語認識を有効にして音読すると測定します。',speedNote:'確定した認識語数から計算'};
 if(demo)return {...empty,caption:'参考音声は測定しません。'};
 if(active||refining||['starting','listening','finishing'].includes(words?.state))return {...empty,caption:'音読・分析中'};
 if(words?.state!=='finished'||!Number.isInteger(words.total)||words.total<1||!Number.isInteger(words.confirmed)||words.confirmed<0||words.confirmed>words.total)return empty;
 const accuracy=Math.round(100*words.confirmed/words.total);
 const usable=offline&&rhythm?.ok&&rhythm.coverage>=.8&&Number.isFinite(rhythm.span)&&rhythm.span>=1&&rhythm.span<=60&&Number.isInteger(words.finalWordCount)&&words.finalWordCount>0;
 return {accuracy,wpm:usable?Math.round(60*words.finalWordCount/rhythm.span):null,caption:words.confirmed+' / '+words.total+' 語が一致',speedNote:usable?'認識語数 ÷ 発声区間（短文は参考）':'発声時間・認識語数の確定が必要'};
}
function feedback({template,pitch,assessment,rhythm,stress,target,active,refining,demo,custom}){
 const focus=(template?.em||[]).map(i=>template.words[i]).filter(Boolean).join('・');
 const tip=focus?'「'+focus+'」を意識して読みましょう。':'意味の中心になる語を意識しましょう。';
 if(demo||active||refining||!assessment?.showScore||custom)return {good:'',next:custom?'英文の意味を考え、重要な語を意識して読みましょう。':assessment?.advice||'英文を読んでみましょう。',detail:''};
 const good=pitch.rangeScore>=80?'抑揚の幅は目標に近いです。':pitch.shapeScore>=80?'声の上がり下がりは目標に近いです。':pitch.zoneScore>=70?'目標帯に入った区間が多くあります。':rhythm?.ok&&rhythm.pauses.length===0?'長い休止候補は検出されませんでした。':'音声の測定ができました。';
 let next=assessment.advice,detail='';
 if(pitch.shapeScore<60&&Array.isArray(pitch.checks)&&typeof target==='function'){
  const sections=['前半','中盤','後半'].map((name,i)=>{const a=pitch.checks.filter(p=>p.u>=i/3&&p.u<(i+1)/3+(i===2?.00001:0));return {name,n:a.length,mean:a.length?a.reduce((s,p)=>s+p.st+pitch.offset-target(template,p.u),0)/a.length:0};}).filter(a=>a.n>=3).sort((a,b)=>Math.abs(b.mean)-Math.abs(a.mean));
  const peak=sections[0];if(peak&&Math.abs(peak.mean)>=1.5){detail='時間軸の'+peak.name+'で、声の高さが目標より'+(peak.mean>0?'高め':'低め')+'でした。';next=(peak.mean>0?'その区間を少し低めに':'その区間を少し高めに')+'読む練習をしてみましょう。'+tip;}
  else next='声の上がる位置・下がる位置を青いガイドと見比べましょう。'+tip;
 }
 if(pitch.rangeScore<45)next='声の高低の幅を意識して、'+(focus?'「'+focus+'」を少し目立たせて':'意味の中心になる語を少し目立たせて')+'読みましょう。';
 return {good,next,detail};
}
const api={reading,feedback};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakLearnerCoach=api;
})(globalThis);
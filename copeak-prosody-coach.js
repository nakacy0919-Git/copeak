/* V15 learner-facing metrics. Word matching and reading speed are not phoneme accuracy. */
(function(root){'use strict';
function reading({words,rhythm,active,refining,demo,offline,expected,hasVoice,liveFallback=false}){
 const empty={accuracy:null,wpm:null,estimated:false,caption:'録音開始時に自動測定',speedNote:'発声区間を測定すると表示します。'};
 if(demo)return {...empty,caption:'参考音声は測定しません。',speedNote:'参考音声は測定しません。'};
 if(active||refining||['starting','listening','finishing'].includes(words?.state))return {...empty,caption:'測定中',speedNote:'録音終了後に表示'};
 const recognized=words?.state==='finished'&&Number.isInteger(words.total)&&words.total>0&&Number.isInteger(words.confirmed)&&words.confirmed>=0&&words.confirmed<=words.total;
 const accuracy=recognized?Math.round(100*words.confirmed/words.total):null;
 const caption=recognized?words.confirmed+' / '+words.total+' 語が一致':words?.error==='consent-declined'?'音声認識を許可していません':words?.error==='unsupported'?'このブラウザは音声認識非対応':words?.error==='no-final-result'?'確定した文字起こしなし':words?.error==='not-allowed'||words?.error==='service-not-allowed'?'音声認識の許可を確認':words?.state==='unavailable'?'認識未確定・再挑戦':empty.caption;
 const usable=(offline||liveFallback)&&rhythm?.ok&&rhythm.coverage>=.8&&Number.isFinite(rhythm.span)&&rhythm.span>=1&&rhythm.span<=60;
 if(usable&&recognized&&Number.isInteger(words.finalWordCount)&&words.finalWordCount>0){const wpm=Math.round(60*words.finalWordCount/rhythm.span);return {...empty,accuracy,caption,wpm:wpm<=500?wpm:null,speedNote:wpm<=500?(offline?'認識語数 ÷ 発声区間（短文は参考）':'ライブ測定の参考WPM'):'認識語数または時間を確認できません'};}
 if(usable&&!recognized&&hasVoice&&Number.isInteger(expected)&&expected>0&&expected<=60&&rhythm.span>=Math.max(1,expected*.18)){
 const wpm=Math.round(60*expected/rhythm.span);return {...empty,accuracy,caption,wpm,estimated:true,speedNote:offline?'全文を読んだ場合の目安・単語未確認':'ライブ測定からの推定・単語未確認'};}
 return {...empty,accuracy,caption,speedNote:'十分な発声時間・認識語数が必要'};
}
function feedback({template,pitch,assessment,rhythm,stress,target,active,refining,demo,custom}){
 const focus=(template?.em||[]).map(i=>template.words[i]).filter(Boolean).join('・');
 const tip=focus?'「'+focus+'」を意識して読みましょう。':'意味の中心になる語を意識しましょう。';
 if(demo||active||refining||!assessment?.showScore||custom)return {good:'',next:custom?'英文の意味を考え、重要な語を意識して読みましょう。':assessment?.advice||'英文を読んでみましょう。',detail:''};
 const good=pitch.rangeScore>=80?'抑揚の幅は目標に近いです。':pitch.shapeScore>=80?'声の上がり下がりは目標に近いです。':pitch.zoneScore>=70?'目標帯に入った区間が多くあります。':rhythm?.ok&&rhythm.pauses.length===0?'長い休止候補は検出されませんでした。':'音声の測定ができました。';
 let next=assessment.advice,detail='';
 if(pitch.shapeScore<60&&Array.isArray(pitch.checks)&&typeof target==='function'){
  const sections=['前半','中盤','後半'].map((name,i)=>{const a=pitch.checks.filter(p=>p.u>=i/3&&p.u<(i+1)/3+(i===2?.00001:0));return {name,n:a.length,mean:a.length?a.reduce((s,p)=>s+p.st+pitch.offset-target(template,p.targetU??p.u),0)/a.length:0};}).filter(a=>a.n>=3).sort((a,b)=>Math.abs(b.mean)-Math.abs(a.mean));
  const peak=sections[0];if(peak&&Math.abs(peak.mean)>=1.5){detail=peak.name+'は、目標より声が'+(peak.mean>0?'高め':'低め')+'でした。';next=(peak.mean>0?'その区間を少し低めに':'その区間を少し高めに')+'読む練習をしてみましょう。'+tip;}
  else next='声の上がる位置・下がる位置を青いガイドと見比べましょう。'+tip;
 }
 if(pitch.rangeScore<45)next='声の高低の幅を意識して、'+(focus?'「'+focus+'」を少し目立たせて':'意味の中心になる語を少し目立たせて')+'読みましょう。';
 return {good,next,detail};
}
const api={reading,feedback};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakLearnerCoach=api;
})(globalThis);
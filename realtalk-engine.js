(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.CopeakRealTalk=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const numberWords={0:'zero',1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',10:'ten',11:'eleven',12:'twelve',13:'thirteen',14:'fourteen',15:'fifteen',16:'sixteen',17:'seventeen',18:'eighteen',19:'nineteen',20:'twenty',25:'twenty five',30:'thirty',40:'forty',50:'fifty',60:'sixty',100:'one hundred'};
  function tokens(text){
    return String(text||'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'")
      .replace(/\bcan't\b/g,'can not').replace(/\bwon't\b/g,'will not')
      .replace(/\bshan't\b/g,'shall not').replace(/\b(\w+)n't\b/g,'$1 not')
      .replace(/\bi'm\b/g,'i am').replace(/\b(you|we|they)'re\b/g,'$1 are')
      .replace(/\b(i|you|we|they)'ve\b/g,'$1 have')
      .replace(/\b(i|you|he|she|we|they|it)'ll\b/g,'$1 will')
      .replace(/\blet's\b/g,'let us')
      .replace(/\b(\d+)\b/g,(m,n)=>numberWords[n]||m)
      .replace(/\b(?:okay|ok)\b/g,'okay').match(/[a-z0-9]+(?:'[a-z]+)?/g)||[];
  }
  function compare(expected,heard){
    const a=tokens(expected),b=tokens(heard),d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
    for(let i=0;i<=a.length;i++)d[i][0]=i;for(let j=0;j<=b.length;j++)d[0][j]=j;
    for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    let i=a.length,j=b.length,missing=[],extras=[],substitutions=[];
    while(i||j){
      if(i&&j&&a[i-1]===b[j-1]&&d[i][j]===d[i-1][j-1]){i--;j--;continue;}
      if(i&&j&&d[i][j]===d[i-1][j-1]+1){substitutions.unshift({expected:a[--i],heard:b[--j]});continue;}
      if(i&&d[i][j]===d[i-1][j]+1){missing.unshift(a[--i]);continue;}
      if(j){extras.unshift(b[--j]);continue;}
      missing.unshift(a[--i]);
    }
    return {score:a.length?Math.max(0,Math.round(100*(1-d[a.length][b.length]/a.length))):0,expectedWords:a.length,heardWords:b.length,errors:d[a.length][b.length],missing,extras,substitutions};
  }
  function expectedText(scene,index){return scene?.turns?.[index]?.en||'';}
  function roleForTarget(scene){return scene.turns.find(t=>t.targetRanges?.length)?.speakerId||scene.roles[0].id;}
  function isLearnerTurn(scene,index,mode,role){return mode==='all'||scene.turns[index]?.speakerId===role;}
  function transferChoices(scenes,current){
    const target=current.targetExpression.toLowerCase();
    return scenes.filter(s=>s.id!==current.id&&s.coreSceneId!==current.coreSceneId&&s.level===current.level&&s.targetExpression.toLowerCase()===target)
      .sort((a,b)=>Number(a.category===current.category)-Number(b.category===current.category)||a.id.localeCompare(b.id));
  }
  function voiceCandidates(voices,speaker){
    const english=Array.from(voices||[]).filter(v=>/^en(?:[-_]|$)/i.test(v.lang||''));
    const rank=v=>(v.localService===true?0:4)+(/^en[-_]US$/i.test(v.lang)?0:2);
    const preferred=english.sort((a,b)=>rank(a)-rank(b));
    if(speaker==='B'&&preferred.length>1&&rank(preferred[0])===rank(preferred[1]))[preferred[0],preferred[1]]=[preferred[1],preferred[0]];
    return [...preferred.slice(0,2),null];
  }
  function summary(results,goalCount){
    const assessed=results.filter(r=>r&&Number.isFinite(r.score));
    return {assessed:assessed.length,goalCount,average:assessed.length?Math.round(assessed.reduce((s,r)=>s+r.score,0)/assessed.length):null,skipped:goalCount-assessed.length};
  }
  return {tokens,compare,expectedText,roleForTarget,isLearnerTurn,transferChoices,voiceCandidates,summary};
});

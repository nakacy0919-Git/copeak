/* V16: practice-goal achievement, not a validated overall prosody or pronunciation grade.
 * No synthetic model used for scoring. No inferred word/syllable timing. */
(function(root){'use strict';
const levels={
 basic:{name:'Basic',label:'基礎 · 声に変化をつける',tolerance:5,note:'声の高低70%・短文の流れ30%。青い線は読み方の一例。'},
 standard:{name:'Standard',label:'標準 · 抑揚を意識する',tolerance:4,note:'抑揚幅35%・目標帯35%・上下の流れ30%。'},
 advanced:{name:'Advanced',label:'発展 · 目標曲線に挑戦',tolerance:2.5,note:'目標帯55%・上下の流れ30%・抑揚幅15%。'}
};
const level=v=>Object.hasOwn(levels,v)?v:'basic';
const clamp=v=>Math.max(0,Math.min(1,v));
const finite=Number.isFinite;
const quantile=(a,p)=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y),i=(s.length-1)*p,k=Math.floor(i);return s[k]+(s[Math.min(k+1,s.length-1)]-s[k])*(i-k);};
function quality({signal,frames,rhythm,background,template}){
 const hold=(reason,extra={})=>({ok:false,reason,...extra});
 if(!signal||!Array.isArray(signal.points)||signal.points.length<24||!finite(signal.span)||signal.span<Math.max(.8,(template?.words?.length||1)*.18)||!finite(signal.coverage)||signal.coverage<.35||!finite(signal.confidence)||signal.confidence<.75||!finite(signal.range)||signal.range<0)return hold('声の高さを十分に測定できません。マイクに少し近づいて読み直しましょう。');
 if(!rhythm?.ok||!finite(rhythm.coverage)||rhythm.coverage<.8||!Array.isArray(rhythm.pauses))return hold('測定データが不足しています。もう一度録音しましょう。');
 const a=Array.isArray(frames)?frames:[],voiced=a.filter(p=>finite(p?.hz)&&p.hz>=60&&p.hz<=500&&p.confidence>=.65&&finite(p.db)&&p.db>=-120&&p.db<=1);
 if(voiced.length<24)return hold('音声入力を十分に確認できません。マイクを確認しましょう。');
 const peak=quantile(voiced.map(p=>p.db),.6);
 const separation=background?.count>=8&&finite(background.db)?peak-background.db:null;
 if(peak<-52)return hold('マイクの入力が小さめです。少し近づいて読みましょう。',{separation});
 if(separation!==null&&separation<8)return hold('発声前の音と声の入力差が小さめです。静かな場所で読み直しましょう。',{separation});
 const quarters=[0,0,0,0];for(const p of signal.points)if(finite(p.t)&&finite(p.st))quarters[Math.max(0,Math.min(3,Math.floor(4*p.t/signal.span)))]++;
 if(quarters.filter(v=>v>=3).length<3)return hold('文全体の声の高さを十分に測定できませんでした。',{separation});
 let jumps=0,adjacent=0;
 for(let i=1;i<signal.points.length;i++){const a=signal.points[i-1],b=signal.points[i];if(b.t-a.t<=.08&&b.t>a.t){adjacent++;if(Math.abs(b.st-a.st)>8)jumps++;}}
 if((jumps>=4&&jumps/Math.max(1,adjacent)>.12)||(signal.corrected||0)/voiced.length>.22)return hold('声の高さの検出が不安定でした。マイクに近づいてもう一度試しましょう。',{separation});
 return {ok:true,reason:separation===null?'発声前の雑音は未測定':'発声前と発声中の入力レベル差を確認',separation,coverage:signal.coverage};
}
function assess({template,pitch,signal,frames,rhythm,background,words,active=false,refining=false,demo=false,hasAudio=false,offline=false,custom=false,level:requested}){
 const mode=template?.passage?'basic':level(requested),profile=levels[mode],focus=(template?.em||[]).map(i=>template.words[i]).filter(Boolean).join('・');
 const focusTip=focus?'「'+focus+'」に気持ちを込めて読んでみましょう。':'意味の中心になる語に気持ちを込めましょう。';
 const verified=words?.state==='finished'&&words.complete===true&&words.confirmed===template?.words?.length&&words.total===template?.words?.length;
 const wordGood=verified?'英文の全ての語が認識されました。':'';
 const make=(state,label,next,extra={})=>({state,label,advice:next,good:wordGood,showScore:false,score:null,level:mode,verified,quality:null,components:null,...extra});
 if(demo)return make('demo','参考音声','参考音声の高低を見比べましょう。');
 if(custom)return make('idle','採点なし','意味の中心になる語を意識しましょう。');
 if(refining||['starting','listening','finishing'].includes(words?.state)&&!active)return make('processing','分析中','測定結果を確認しています。',{good:''});
 if(active)return make('live','音読中','自分のペースで最後まで読みましょう。',{good:''});
 if(!hasAudio)return make('idle','練習待ち','声に変化をつけて英文を読んでみましょう。',{good:''});
 const q=quality({signal,frames,rhythm,background,template});
 if(!q.ok)return make('hold','測定保留',q.reason,{quality:q});
 if(words?.state==='finished'&&!verified)return make('hold','単語照合未完了','認識された英文を確認して、全文をもう一度読んでみましょう。',{quality:q});
 const span=signal.range;
 // Basic accepts a broad range of natural pitch variation. Extreme changes do not earn extra credit.
 const variation=clamp(Math.min(span/2.5,12/Math.max(span,.01)));
 const pausePenalty=rhythm.pauses.reduce((sum,p)=>sum+(finite(p.duration)?Math.max(0,p.duration-(template?.passage?1.5:.65)):0),0);
 const flow=clamp(1-pausePenalty/Math.max(.8,rhythm.span*.4||.8));
 let score,components,good=wordGood,next=focusTip;
 if(mode==='basic'){
  components={variation:Math.round(variation*100),flow:Math.round(flow*100)};
  score=Math.round(70*variation+30*flow);
  if(variation>=.8)good='声の高低に変化をつけて読めています。';
  else if(flow>=.9)good=template?.passage?'長い休止が少なく、文章の流れを保てています。':'長い休止が少なく、ひとまとまりで読めています。';
  next=variation<.8?(span>12?'声の高低が大きく変化しています。無理に上下させず自然に読みましょう。':'声の高低に少し変化をつけてみましょう。'+(template?.passage?'色付きの語を意識しましょう。':focusTip)):flow<.9?'意味のまとまりでつないで読みましょう。':'次は強調する語を少し長く、明瞭に読んでみましょう。';
 }else{
  if(!pitch?.ok||!finite(pitch.rangeScore)||!finite(pitch.shapeScore)||!Array.isArray(pitch.checks)||pitch.checks.length<10)return make('hold','比較区間不足','曲線を比較できる声の区間が足りません。もう一度読んでみましょう。',{quality:q});
  if(mode==='standard'){
   const zone=pitch.checks.filter(p=>finite(p.error)&&p.error<=4).length/pitch.checks.length;
   const shape=clamp(pitch.shapeScore/70);
   components={variation:Math.round(variation*100),zone:Math.round(zone*100),shape:Math.round(shape*100)};
   score=Math.round(35*variation+35*zone+30*shape);
   if(variation>=.8)good='声の高低に変化をつけて読めています。';
   else if(zone>=.7)good='目標帯に入った区間が多くあります。';
   next=variation<.8?'声の高低を少し変えてみましょう。'+focusTip:shape<.8?'青い線の山と谷を参考に、声の上がり下がりを意識しましょう。':zone<.8?'青い目標帯と自分の線を見比べましょう。':'次は発展モードで目標曲線に挑戦できます。';
  }else{
   if(!finite(pitch.score))return make('hold','測定保留','測定をやり直しましょう。',{quality:q});
   components={zone:pitch.zoneScore,shape:pitch.shapeScore,range:pitch.rangeScore};score=pitch.score;
   if(pitch.rangeScore>=80)good='抑揚の幅は目標に近いです。';else if(pitch.shapeScore>=80)good='声の上がり下がりは目標に近いです。';
   next=pitch.rangeScore<60?'声の高低の幅を意識しましょう。':pitch.shapeScore<70?'青い曲線の山と谷を見比べましょう。':pitch.zoneScore<80?'青い目標帯と自分の線を見比べましょう。':'次は強調語を少し長く、明瞭に読むことも試しましょう。';
  }
 }
 if(!good)good='英文を読む練習ができました。';
 return make('goal',verified?'練習目標の達成度':'練習参考値・全文未確認',next,{quality:q,showScore:true,score:Math.round(Math.max(0,Math.min(100,score))),components,good,offline});
}
// Concrete descriptive evidence, not word-aligned stress or a new score.
function evidence({signal,rhythm,assessment,words,passage=false}){
 const parts=[];
 if(words?.state==='finished'&&Number.isInteger(words.confirmed)&&Number.isInteger(words.total)&&words.total>0)parts.push(words.confirmed+' / '+words.total+' 語を確認');
 if(assessment?.quality?.ok&&finite(signal?.range)&&signal.range>=0)parts.push('声の高低幅 '+signal.range.toFixed(1)+' 半音');
 if(assessment?.quality?.ok&&rhythm?.ok&&Array.isArray(rhythm.pauses)){const long=rhythm.pauses.filter(p=>finite(p.duration)&&p.duration>=(passage?1.5:.65));parts.push(long.length?'長い休止 '+long.length+' 回（最長 '+Math.max(...long.map(p=>p.duration)).toFixed(1)+' 秒）':'長い休止なし');}
 return parts.join(' ・ ');
}
const api={levels,level,quality,assess,evidence};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakLearning=api;
})(globalThis);

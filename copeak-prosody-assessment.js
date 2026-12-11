/* V11: evidence-gated coaching. Pitch score is not an overall English/prosody grade. */
(function(root){'use strict';
function assess({template,pitch,signal,stress,rhythm,words,active=false,refining=false,demo=false,hasAudio=false,offline=false}){
 const focus=(template?.em||[]).map(i=>template.words[i]).filter(Boolean).join('・');
 const focusTip=focus?'次は '+focus+' を意識して読みましょう。':'意味の中心になる語を意識しましょう。';
 const evidence={pitch:pitch?.ok?pitch.score:null,energy:stress?.ok&&Number.isFinite(stress.contrast)?stress.contrast:null,pauses:rhythm?.ok?rhythm.pauses.length:null,words:words?.state==='finished'?words.confirmed+'/'+words.total:null};
 const make=(state,label,advice,showScore=false)=>({state,label,advice,showScore,evidence,score:showScore?pitch.score:null});
 if(demo)return make('demo','参考音声','青い目標と参考音声の動きを見比べましょう。');
 if(!hasAudio&&!active&&!refining)return make('idle','練習待ち','英文を最後まで読んでみましょう。');
 if(refining)return make('processing','再解析中','録音全体を解析しています。');
 if(active)return make('live','音読中・暫定',pitch?.ok?'目標帯を参考に、そのまま読み続けましょう。':'音声を検出中。ゆっくり読み始めましょう。',!!pitch?.ok);
 if(!pitch?.ok)return make('hold','評価保留',pitch?.reason||'音声を十分に検出できませんでした。もう一度読みましょう。');
 if(!Number.isFinite(signal?.coverage)||signal.coverage<.35||!Number.isFinite(signal?.confidence)||signal.confidence<.72||pitch.count<10)
 return make('hold','評価保留','声の検出が不十分です。マイクを近づけ、静かな場所で全文を読みましょう。');
 if(!rhythm?.ok||!Number.isFinite(rhythm.coverage)||rhythm.coverage<.80)
 return make('hold','評価保留','音響データの欠損または入力不足があります。録音をやり直しましょう。');
 if(words&&['starting','listening','finishing'].includes(words.state))return make('processing','単語認識の確定待ち','認識結果を確認しています。');
 const verified=words?.state==='finished'&&words.complete===true&&words.confirmed===template.words.length&&words.total===template.words.length;
 if(words?.state==='finished'&&!verified)return make('hold','単語照合未完了','認識された英文に未確認の語があります。発音の誤りとは限りません。全文を読み直してみましょう。');
 const label=verified?'単語照合済み・ピッチ参考値':'ピッチ参考値・全文未確認';
 const tag=offline?label:label+'（ライブ測定）';
 if(signal.range<.75||pitch.rangeScore<45)return make('range',tag,'声の高低の変化を意識しましょう。'+focusTip,true);
 if(pitch.shapeScore<60)return make('shape',tag,'青い曲線の上がり下がりを意識しましょう。'+focusTip,true);
 if(rhythm.pauses.some(p=>p.duration>=.65))return make('pause',tag,'長めの休止候補が見つかりました。意味のまとまりでつなぐ読み方も試しましょう。',true);
 if(stress?.ok&&stress.contrast<3)return make('energy',tag,'音の強弱の変化が小さめです。強調したい語を少し長く、明瞭に読む練習も試しましょう。',true);
 if(pitch.score>=85)return make('good',tag,'目標に近い声の高低です。次は音の強弱と語のつながりも意識しましょう。',true);
 return make('practice',tag,'青い目標帯との違いを見比べましょう。'+focusTip,true);
}
const api={assess};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakAssessment=api;
})(globalThis);

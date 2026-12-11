/* Copeak live visualization: no audio upload, no live score. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const example='I really want to visit Canada.';
let ctx=null,source=null,analyser=null,timer=null,epoch=0,frames=[],start=0,baseline=null,reference=null;
function median(a){const b=a.slice().sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:null;}
function guideDraw(){
const canvas=$('guideCanvas'),parent=$('guideWords'),stage=$('guideStage');if(!canvas||!parent||!stage)return;
const match=$('text').value.trim()===example;
$('guideNote').textContent=match?'例文用の手動ガイド。青いラインは一つの読み方の例です。声の高さと強勢は同じものではありません。':'任意の英文では単語位置が未確定のためガイドを表示しません。モデル音声のラインは下のグラフで確認できます。';
stage.hidden=!match;if(!match)return;
const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const c=canvas.getContext('2d');c.scale(dpr,dpr);
const rect=stage.getBoundingClientRect(),words=Array.from(parent.children).map(el=>{const b=el.getBoundingClientRect();return {x:b.left+b.width/2-rect.left,y:b.top+b.height/2-rect.top};});
if(words.length!==6)return;
const mid=words[0].y,amp=Math.min(9,h/15),point=(x,v)=>({x,y:mid-v*amp});
const pts=[point(5,-.5),point(words[0].x,0),point(words[1].x,4),point(words[2].x,1),point(words[3].x,-2),point(words[4].x,1.5),point(words[5].x,3),point(w-5,-3)];
c.strokeStyle='#adc1df';c.globalAlpha=.45;c.setLineDash([4,5]);c.beginPath();c.moveTo(4,mid);c.lineTo(w-4,mid);c.stroke();c.setLineDash([]);
function path(){c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=(b.x-a.x)*.48;c.bezierCurveTo(a.x+dx,a.y,b.x-dx,b.y,b.x,b.y);}}
c.globalAlpha=.12;c.strokeStyle='#295ac7';c.lineWidth=11;c.lineCap='round';c.lineJoin='round';path();c.stroke();
c.globalAlpha=.76;c.lineWidth=3.5;path();c.stroke();c.globalAlpha=1;
}
function render(){
const canvas=$('liveCanvas');if(!canvas)return;const w=Math.max(100,canvas.clientWidth),h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);canvas.width=w*dpr;canvas.height=h*dpr;const c=canvas.getContext('2d');c.scale(dpr,dpr);
const elapsed=frames.at(-1)?.t||0,span=8,left=Math.max(0,elapsed-span),right=left+span,pad=30;
const x=t=>pad+(t-left)*(w-pad-10)/span,y=st=>h/2-Math.max(-12,Math.min(12,st))*(h/2-24)/12;
c.font='11px system-ui';c.fillStyle='#53677c';c.strokeStyle='#d5e0ed';for(const st of [-12,-6,0,6,12]){c.beginPath();c.moveTo(pad,y(st));c.lineTo(w-10,y(st));c.stroke();c.fillText((st>0?'+':'')+st,3,y(st)+4);}
for(let t=Math.ceil(left);t<=right;t++){c.fillText(t+'s',x(t),h-4);}
function trace(points,color,dash){c.strokeStyle=color;c.lineWidth=2.6;c.lineJoin='round';c.lineCap='round';c.setLineDash(dash);c.beginPath();let prev=null;for(const f of points){if(f.t<left||f.t>right||f.st===null||!Number.isFinite(f.st)){prev=null;continue;}if(prev===null||f.t-prev>.17)c.moveTo(x(f.t),y(f.st));else c.lineTo(x(f.t),y(f.st));prev=f.t;}c.stroke();c.setLineDash([]);}
if(reference?.ok)trace(reference.frames.map(f=>({t:f.time,st:f.st})),'#7795c5',[5,4]);
if(baseline)trace(frames.map(f=>({t:f.t,st:f.hz?12*Math.log2(f.hz/baseline):null})),'#007f73',[]);
$('livePitch').textContent=frames.at(-1)?.hz?Math.round(frames.at(-1).hz)+' Hz':'—';
}
function stop(){epoch++;clearInterval(timer);timer=null;if(source)try{source.disconnect()}catch{}source=null;analyser=null;const old=ctx;ctx=null;if(old&&old.state!=='closed')old.close().catch(()=>{});if(frames.length){baseline=median(frames.filter(f=>f.hz).map(f=>f.hz));render();$('liveState').textContent='録音終了：全有声音の中央値で補正しました。';}else $('liveState').textContent='待機中';}
function reset(){stop();frames=[];baseline=null;reference=null;$('liveState').textContent='待機中';render();}
async function begin(stream){stop();frames=[];baseline=null;render();const token=++epoch;try{
const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('音声解析非対応');
const local=new Audio();ctx=local;await local.resume();if(token!==epoch){if(local.state!=='closed')local.close().catch(()=>{});return;}
if(local.state!=='running')throw Error('音声解析を開始できません');
source=local.createMediaStreamSource(stream);analyser=local.createAnalyser();analyser.fftSize=local.sampleRate>81920?8192:4096;source.connect(analyser);const pcm=new Float32Array(analyser.fftSize);start=performance.now();$('liveState').textContent='音読中：相対ピッチを描画しています。';
timer=setInterval(()=>{if(token!==epoch||!analyser)return;const t=(performance.now()-start)/1000;if(t>60||frames.length>=1000){stop();return;}analyser.getFloatTimeDomainData(pcm);const p=window.CopeakProsody.liveFrame(pcm,local.sampleRate);frames.push({t,hz:p?.hz??null});if(p){const voiced=frames.filter(f=>f.hz).map(f=>f.hz);baseline=median(voiced);}$('liveState').textContent=baseline?'音読中：基準ピッチは暫定値です。':'音読中：有声音を待っています。';render();},80);
}catch(e){if(token===epoch){stop();$('liveState').textContent='ライブ表示を開始できません。録音後の解析は利用できます。';}}}
function setReference(a){reference=a;render();}
window.CopeakLive=Object.freeze({begin,stop,reset,setReference});
$('text').addEventListener('input',guideDraw);window.addEventListener('resize',()=>{guideDraw();render();});guideDraw();render();if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(guideDraw);observer.observe($('guideStage'));}if(document.fonts?.ready)document.fonts.ready.then(guideDraw);
})();

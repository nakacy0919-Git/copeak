/* Copeak live visualization: no audio upload, no live score. */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const example='I really want to visit Canada.';
const guide=[0,0.5,2,4,3,1.5,2,0,-1,0,2,3,1,-1,-3];
let ctx=null,source=null,analyser=null,timer=null,epoch=0,frames=[],start=0,baseline=null,reference=null;
function median(a){const b=a.slice().sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:null;}
function guideDraw(){const canvas=$('guideCanvas'),parent=$('guideWords');if(!canvas||!parent)return;const match=$('text').value.trim()===example;
$('guideNote').textContent=match?'例文用の練習ガイド（手動作成した一例）。強調する語や文脈によって自然な抑揚は変わります。':'任意の英文では単語位置が未確定のためガイドを表示しません。モデル音声のラインは下のグラフで確認できます。';
parent.hidden=!match;canvas.hidden=!match;if(!match)return;
const w=Math.max(100,canvas.clientWidth),h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);canvas.width=w*dpr;canvas.height=h*dpr;const c=canvas.getContext('2d');c.scale(dpr,dpr);const y=v=>h/2-v*7;
c.strokeStyle='#b9cbe4';c.setLineDash([4,4]);c.beginPath();c.moveTo(0,y(0));c.lineTo(w,y(0));c.stroke();c.setLineDash([]);c.strokeStyle='#295ac7';c.lineWidth=3;c.lineJoin='round';c.lineCap='round';c.beginPath();guide.forEach((v,i)=>{const x=12+i*(w-24)/(guide.length-1);i?c.lineTo(x,y(v)):c.moveTo(x,y(v));});c.stroke();}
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
$('text').addEventListener('input',guideDraw);window.addEventListener('resize',()=>{guideDraw();render();});guideDraw();render();
})();

/* Copeak Prosody Engine v0.2 — experimental acoustic comparison; no pronunciation grade. */
(function(root){
const makeEngine = function makeEngine(){
  "use strict";
  const VERSION="0.2.0";
  const median=a=>quantile(a,.5);
  function quantile(a,p){if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y),i=(s.length-1)*p,j=Math.floor(i);return s[j]+(s[Math.min(j+1,s.length-1)]-s[j])*(i-j);}
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const round=x=>Math.round(x*100)/100;
  function estimate(x,sr=8000,threshold=.15){
    const lo=Math.floor(sr/800),hi=Math.ceil(sr/60),n=x.length-hi;
    if(n<120)return null;
    const d=new Float64Array(hi+1);
    let sum=0;
    for(let lag=1;lag<=hi;lag++){let v=0;for(let j=0;j<n;j++){const z=x[j]-x[j+lag];v+=z*z;}sum+=v;d[lag]=sum>1e-12?v*lag/sum:1;}
    for(let lag=lo;lag<hi;lag++){if(d[lag]<threshold){while(lag<hi&&d[lag+1]<d[lag])lag++;const a=d[lag-1],b=d[lag],c=d[Math.min(hi,lag+1)],den=a-2*b+c;const offset=Math.abs(den)>1e-9?clamp(.5*(a-c)/den,-.5,.5):0;return {hz:sr/(lag+offset),confidence:1-b};}}
    return null;
  }
  function analyze(samples,sampleRate){
    if(!(samples instanceof Float32Array)||!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>96000||samples.length/sampleRate>60||samples.length/sampleRate<.5)throw Error("0.5–60秒、8–96kHzのPCM音声を使用してください。");
    let clipping=0;for(const s of samples){if(!Number.isFinite(s)||Math.abs(s)>1.01)throw Error("不正なPCMデータです。");if(Math.abs(s)>=.99)clipping++;}
    const sr=8000,ratio=sampleRate/sr,n=Math.floor(samples.length/ratio),pcm=new Float32Array(n);
    for(let i=0;i<n;i++){let a=Math.floor(i*ratio),b=Math.min(samples.length,Math.floor((i+1)*ratio)),s=0;for(let j=a;j<b;j++)s+=samples[j]||0;pcm[i]=s/Math.max(1,b-a);}
    const size=400,hop=160,frames=[];
    for(let i=0;i+size<=pcm.length;i+=hop){const frame=pcm.subarray(i,i+size);let mean=0,power=0;for(const s of frame)mean+=s;mean/=size;for(const s of frame)power+=(s-mean)**2;const db=10*Math.log10(Math.max(power/size,1e-12));frames.push({time:(i+size/2)/sr,db,pitch:null,confidence:0});}
    const peak=quantile(frames.map(f=>f.db),.95),gate=Math.max(-65,peak-32);
    for(let k=0;k<frames.length;k++){const f=frames[k];if(f.db<gate)continue;const p=estimate(pcm.subarray(k*hop,k*hop+size),sr);if(p){f.pitch=p.hz;f.confidence=p.confidence;}}
    // Remove isolated pitch spikes without erasing sustained pitch changes.
    const raw=frames.map(f=>f.pitch);
    for(let i=1;i<frames.length-1;i++){const a=raw[i-1],b=raw[i],c=raw[i+1];if(a&&b&&c&&Math.abs(12*Math.log2(a/c))<2&&Math.abs(12*Math.log2(b/Math.sqrt(a*c)))>7){frames[i].pitch=null;frames[i].confidence=0;}}
    const voiced=frames.filter(f=>f.pitch!==null),base=median(voiced.map(f=>f.pitch));
    for(const f of frames)f.st=f.pitch===null?null:12*Math.log2(f.pitch/base);
    const first=voiced[0]?.time??0,last=voiced[voiced.length-1]?.time??0,active=frames.filter(f=>f.time>=first&&f.time<=last);
    const contour=voiced.map(f=>f.st),range=contour.length?quantile(contour,.9)-quantile(contour,.1):null;
    let pauses=0,run=0,pauseSeconds=0;for(const f of active){if(f.db<gate){run++;}else{if(run>=10){pauses++;pauseSeconds+=run*.02;}run=0;}}
    const reasons=[];if(voiced.length<20)reasons.push("有声音が不足しています");if(peak<-55)reasons.push("入力音量が小さすぎます");if(clipping/samples.length>.02)reasons.push("音割れが多すぎます");if(voiced.length/Math.max(1,active.length)<.25)reasons.push("有声音の割合が低すぎます");
    return {version:VERSION,ok:!reasons.length,reasons,baseHz:base===null?null:round(base),rangeSt:range===null?null:round(range),duration:round(Math.max(0,last-first+.02)),voicedSeconds:round(voiced.length*.02),pauses,pauseSeconds:round(pauseSeconds),voicedFraction:round(voiced.length/Math.max(1,active.length)),frames:active.map(f=>({time:round(f.time-first),st:f.st===null?null:round(f.st),relativeDb:round(f.db-peak)}))};
  }
  function compare(reference,learner){
    const invalid=(...reasons)=>({version:VERSION,ok:false,reasons});
    const valid=x=>x?.ok===true&&x.version===VERSION&&Array.isArray(x.frames)&&x.frames.length>=20&&x.frames.length<=3000&&x.frames.every(f=>f&&(f.st===null||(Number.isFinite(f.st)&&Math.abs(f.st)<=60)))&&x.frames.filter(f=>f.st!==null).length>=20&&[x.rangeSt,x.duration,x.pauses,x.pauseSeconds,x.voicedFraction].every(Number.isFinite)&&x.rangeSt>=0&&x.duration>=.4&&x.duration<=60&&x.pauses>=0&&x.pauseSeconds>=0&&x.voicedFraction>=.25&&x.voicedFraction<=1;
    if(!valid(reference)||!valid(learner))return invalid("比較に必要な音声品質またはデータ形式を満たしていません。",...[reference,learner].flatMap(x=>Array.isArray(x?.reasons)?x.reasons.filter(s=>typeof s==="string").slice(0,5):[]));
    const ratio=learner.duration/reference.duration;
    if(ratio<.5||ratio>2)return invalid("発声時間の差が大きいため比較を保留しました。同じ英文を読み直してください。");
    if(reference.rangeSt<.5)return invalid("お手本の抑揚変化が不足しているため一致度を算出できません。");
    const sample=(a,n=64)=>Array.from({length:n},(_,i)=>{const p=i*(a.length-1)/(n-1),j=Math.floor(p);return a[j]+(a[Math.min(a.length-1,j+1)]-a[j])*(p-j);});
    const r=sample(reference.frames.filter(f=>f.st!==null).map(f=>f.st)),l=sample(learner.frames.filter(f=>f.st!==null).map(f=>f.st));
    const mae=r.reduce((s,x,i)=>s+Math.abs(x-l[i]),0)/r.length;
    return {version:VERSION,ok:true,pitchContourSimilarity:round(100*Math.exp(-mae/4)),meanPitchDifferenceSt:round(mae),referenceRangeSt:reference.rangeSt,learnerRangeSt:learner.rangeSt,durationRatio:round(learner.duration/reference.duration),referencePauses:reference.pauses,learnerPauses:learner.pauses,referencePauseSeconds:reference.pauseSeconds,learnerPauseSeconds:learner.pauseSeconds,referenceContour:r.map(round),learnerContour:l.map(round),note:"有声音順の概略比較。単語・音素の一致や自然さ、発音、強勢の評価ではありません。"};
  }
  // One bounded 50 ms window for live visual feedback; no grading.
  function liveFrame(samples,sampleRate){
    if(!(samples instanceof Float32Array)||!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>96000||samples.length<Math.floor(sampleRate*.05)||samples.length>16384)return null;
    const n=400,ratio=sampleRate/8000,offset=samples.length-Math.floor(n*ratio),pcm=new Float32Array(n);
    let sum=0,power=0,clip=0;
    for(let i=0;i<n;i++){let a=offset+Math.floor(i*ratio),b=offset+Math.floor((i+1)*ratio),v=0;for(let j=a;j<b;j++){const x=samples[j];if(!Number.isFinite(x)||Math.abs(x)>1.01)return null;if(Math.abs(x)>=.99)clip++;v+=x;}pcm[i]=v/Math.max(1,b-a);sum+=pcm[i];power+=pcm[i]*pcm[i];}
    const db=10*Math.log10(Math.max(1e-12,power/n-(sum/n)**2));
    if(db<-62||clip/Math.floor(n*ratio)>.02)return null;
    const filtered=new Float32Array(n);
for(let i=0;i<n;i++){let s=0,w=0;for(let k=-3;k<=3;k++){const j=i+k;if(j>=0&&j<n){const a=4-Math.abs(k);s+=a*pcm[j];w+=a;}}filtered[i]=s/w;}
// Cross-check periodicity on the original and smoothed signal. Disagreement is
    // missing evidence, not a wrong pronunciation. This is not speaker separation.
    const p=estimate(filtered,8000,.35),raw=estimate(pcm,8000,.35);
    if(!p||p.hz<60||p.hz>800)return null;
    if(raw&&Math.abs(12*Math.log2(raw.hz/p.hz))>1.5)return null;
    if(!raw&&p.confidence<.86)return null;
    return {hz:round(p.hz),db:round(db),confidence:round(raw?Math.min(raw.confidence,p.confidence):p.confidence)};
  }
  // Broadband RMS, including unvoiced sounds. No absolute SPL calibration.
  function frameEnergy(samples,sampleRate){
    if(!(samples instanceof Float32Array)||!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>96000||samples.length<Math.floor(sampleRate*.05)||samples.length>16384)return null;
    const n=Math.floor(sampleRate*.05),start=samples.length-n;let sum=0,power=0,clip=0;
    for(let i=start;i<samples.length;i++){const x=samples[i];if(!Number.isFinite(x)||Math.abs(x)>1.01)return null;sum+=x;power+=x*x;if(Math.abs(x)>=.99)clip++;}
    if(clip/n>.02)return null;
    return round(10*Math.log10(Math.max(1e-12,power/n-(sum/n)**2)));
  }
  // Browser-decoded lossy audio can exceed full scale. Scale uniformly, never clip individual samples.
  function normalizeDecoded(pcm){
    if(!(pcm instanceof Float32Array)||!pcm.length||pcm.length>5760000)throw Error('音声データの長さが不正です。');
    let peak=0;for(const x of pcm){if(!Number.isFinite(x)||Math.abs(x)>4)throw Error('音声データの値が不正です。');peak=Math.max(peak,Math.abs(x));}
    if(peak>1){const gain=.98/peak;for(let i=0;i<pcm.length;i++)pcm[i]*=gain;}
    return pcm;
  }
  function scanLive(samples,sampleRate){
if(!(samples instanceof Float32Array)||!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>96000||samples.length/sampleRate>60||samples.length/sampleRate<.5)throw Error("音声形式・長さが対象外です。");
for(const x of samples)if(!Number.isFinite(x)||Math.abs(x)>1.01)throw Error('不正なPCMデータです。');
const size=Math.ceil(sampleRate*.05),hop=Math.round(sampleRate*.025),frames=[];
for(let i=0;i+size<=samples.length;i+=hop){const window=samples.subarray(i,i+size),p=liveFrame(window,sampleRate);frames.push({t:(i+size/2)/sampleRate,hz:p?.hz??null,confidence:p?.confidence??null,db:frameEnergy(window,sampleRate)});}return frames;}
  return Object.freeze({version:VERSION,analyze,compare,liveFrame,scanLive,frameEnergy,normalizeDecoded});
};
const engine=makeEngine();
if(typeof module==='object'&&module.exports)module.exports=engine;else root.CopeakProsody=engine;
})(typeof globalThis!=='undefined'?globalThis:this);

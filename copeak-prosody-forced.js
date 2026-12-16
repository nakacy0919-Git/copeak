/* V22 experimental reference-based forced alignment. Local PCM, MFCC + constrained DTW.
 * Time labels are transferred from known synthetic reference word boundaries.
 * This is not a trained phoneme recognizer or a pronunciation score. */
(function(root){'use strict';
const HOP=.02, DIM=13, finite=Number.isFinite, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function q(a,p){if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y),v=(s.length-1)*p,i=Math.floor(v);return s[i]+(s[Math.min(i+1,s.length-1)]-s[i])*(v-i);}
const hzMel=x=>2595*Math.log10(1+x/700),melHz=x=>700*(10**(x/2595)-1);
const SR=16000,N=512,WIN=400,H=320,M=26,cos=Array.from({length:DIM-1},(_,k)=>Array.from({length:M},(_,m)=>Math.cos(Math.PI*(k+1)*(m+.5)/M)*Math.sqrt(2/M)));
const bins=Array.from({length:M+2},(_,i)=>Math.floor((N+1)*melHz(hzMel(80)+(hzMel(7600)-hzMel(80))*i/(M+1))/SR));
const win=Float64Array.from({length:WIN},(_,i)=>.54-.46*Math.cos(2*Math.PI*i/(WIN-1)));
const bitrev=Uint16Array.from({length:N},(_,i)=>{let v=0;for(let j=0;j<9;j++)v=v*2+((i>>j)&1);return v;});
const twR=Float64Array.from({length:N/2},(_,i)=>Math.cos(-2*Math.PI*i/N)),twI=Float64Array.from({length:N/2},(_,i)=>Math.sin(-2*Math.PI*i/N));
function features(pcm,sr){
 if(!(pcm instanceof Float32Array)||!Number.isInteger(sr)||sr<8000||sr>96000||pcm.length/sr<.5||pcm.length/sr>20)return null;
 const x=new Float32Array(Math.floor(pcm.length*SR/sr));let clipping=0;
 for(let i=0;i<pcm.length;i++){if(!finite(pcm[i])||Math.abs(pcm[i])>1.01)return null;if(Math.abs(pcm[i])>=.99)clipping++;}
 if(clipping/pcm.length>.025)return null;
 for(let i=0;i<x.length;i++){const a=i*sr/SR,b=(i+1)*sr/SR;if(sr>=SR){let sum=0,w=0;for(let j=Math.floor(a);j<Math.min(pcm.length,Math.ceil(b));j++){const k=Math.max(0,Math.min(b,j+1)-Math.max(a,j));sum+=k*pcm[j];w+=k;}x[i]=sum/Math.max(w,1e-8);}else{const j=Math.floor(a);x[i]=pcm[j]*(1-a+j)+(pcm[Math.min(j+1,pcm.length-1)]||0)*(a-j);}}
 const raw=[],re=new Float64Array(N),im=new Float64Array(N),spec=new Float64Array(N/2+1);
 for(let i=0;i+WIN<=x.length;i+=H){
  re.fill(0);im.fill(0);let power=0;
  for(let j=0;j<WIN;j++){const v=x[i+j];power+=v*v;re[bitrev[j]]=(v-.97*(x[i+j-1]||0))*win[j];}
  for(let len=2;len<=N;len*=2){const half=len/2,step=N/len;for(let b=0;b<N;b+=len)for(let k=0;k<half;k++){const a=b+k,c=a+half,t=k*step,r=re[c]*twR[t]-im[c]*twI[t],z=re[c]*twI[t]+im[c]*twR[t];re[c]=re[a]-r;im[c]=im[a]-z;re[a]+=r;im[a]+=z;}}
  for(let k=0;k<spec.length;k++)spec[k]=re[k]*re[k]+im[k]*im[k];
  const logs=Array.from({length:M},(_,m)=>{let s=0;const a=bins[m],b=bins[m+1],c=bins[m+2];for(let k=a;k<b;k++)s+=spec[k]*(k-a)/Math.max(1,b-a);for(let k=b;k<c;k++)s+=spec[k]*(c-k)/Math.max(1,c-b);return Math.log(Math.max(1e-9,s));});
  const c=cos.map(row=>row.reduce((s,v,j)=>s+v*logs[j],0));raw.push({t:(i+WIN/2)/SR,db:10*Math.log10(Math.max(power/WIN,1e-12)),c});
 }
 const peak=q(raw.map(f=>f.db),.9),floor=q(raw.map(f=>f.db),.12);
 if(!finite(peak)||peak<-52)return null;
 const gate=Math.max(-60,peak-32,Math.min(peak-19,floor+9));let a=raw.findIndex(f=>f.db>=gate),b=raw.findLastIndex(f=>f.db>=gate);
 if(a<0||b-a<14)return null;
 a=Math.max(0,a-3);b=Math.min(raw.length-1,b+3);const frames=raw.slice(a,b+1);
 const speech=frames.filter(f=>f.db>=gate);
 if(speech.length<12||speech.length/frames.length<.40)return null;
 const mean=Array.from({length:DIM-1},(_,k)=>speech.reduce((s,f)=>s+f.c[k],0)/speech.length);
 const sd=mean.map((mu,k)=>Math.max(1.2,Math.sqrt(speech.reduce((s,f)=>s+(f.c[k]-mu)**2,0)/speech.length)));
 const data=frames.map(f=>[...f.c.map((v,k)=>clamp((v-mean[k])/sd[k],-4,4)),clamp((f.db-peak)/12,-5,1)]);
 return {start:frames[0].t,end:frames.at(-1).t,gate,peak,data};
}
function pack(a){return a.flatMap(row=>row.map(v=>Math.round(clamp(v*24,-120,120))+128));}
function unpack(s){const a=typeof Buffer==='function'?Buffer.from(s,'base64'):Uint8Array.from(atob(s),x=>x.charCodeAt(0)),rows=[];for(let i=0;i<a.length;i+=DIM)rows.push(Array.from(a.slice(i,i+DIM),x=>(x-128)/24));return rows;}
function distance(a,b){let sum=0;for(let k=0;k<DIM-1;k++){const d=a[k]-b[k];sum+=d*d*(k<5?1.3:.8);}const e=a[DIM-1]-b[DIM-1];return (sum+2*e*e)/DIM;}
function path(ref,learner){
 const n=ref.length,m=learner.length;if(n<12||m<12||m/n<.40||m/n>2.8||n*m>800000)return null;
 const prev=new Float64Array(m),cur=new Float64Array(m),trace=new Uint8Array(n*m);prev.fill(Infinity);
 // Sakoe–Chiba band plus slope penalty; don't allow arbitrary frame stretching.
 const band=Math.max(10,Math.ceil(m*.29));
 for(let i=0;i<n;i++){cur.fill(Infinity);const center=i*(m-1)/(n-1),lo=Math.max(0,Math.floor(center-band)),hi=Math.min(m-1,Math.ceil(center+band));
  for(let j=lo;j<=hi;j++){const c=distance(ref[i],learner[j]);if(!i&&!j){cur[j]=c;continue;}
   let best=Infinity,op=0;const diag=i&&j?prev[j-1]:Infinity,left=j?cur[j-1]+.30:Infinity,up=i?prev[j]+.30:Infinity;
   if(diag<=left&&diag<=up){best=diag;op=1;}else if(left<=up){best=left;op=2;}else{best=up;op=3;}if(finite(best)){cur[j]=best+c;trace[i*m+j]=op;}
  }prev.set(cur);
 }
 if(!finite(prev[m-1]))return null;
 let i=n-1,j=m-1,steps=0,total=0,run=0,maxRun=0,last=0;const matches=Array.from({length:n},()=>[]);
 while(true){matches[i].push(j);total+=distance(ref[i],learner[j]);steps++;if(!i&&!j)break;const op=trace[i*m+j];if(!op)return null;if(op===1){i--;j--;run=0;}else if(op===2){j--;run=last===op?run+1:1;}else{i--;run=last===op?run+1:1;}last=op;maxRun=Math.max(maxRun,run);}
 return {matches,cost:total/steps,warp:steps/Math.max(n,m),maxRun};
}
const normalize=words=>words.map(w=>w.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z']/g,'')).join(' ');
function transfer(ref,f){
 const r=unpack(ref.f),p=path(r,f.data);if(!p)return null;
 const boundaries=ref.words.map(([a,b])=>{
 const i=clamp(Math.round((a-ref.start)/HOP),0,r.length-1),j=clamp(Math.round((b-ref.start)/HOP),0,r.length-1),idx=p.matches.slice(i,j+1).flat();
 return {start:f.start+Math.min(...idx)*HOP,end:f.start+Math.max(...idx)*HOP+HOP};
 });
 // Adjacent reference segments sometimes share a center frame. Split the overlap.
 for(let k=1;k<boundaries.length;k++)if(boundaries[k-1].end>boundaries[k].start){const mid=(boundaries[k-1].end+boundaries[k].start)/2;boundaries[k-1].end=boundaries[k].start=mid;}
 return {...p,boundaries};
}
function pitchEvidence(frames,feature){
 const valid=(frames||[]).filter(p=>finite(p.t)&&finite(p.db)&&p.db>=-75&&p.t>=feature.start-.03&&p.t<=feature.end+.03);
 const v=valid.filter(p=>finite(p.hz)&&p.confidence>=.72&&p.hz>=60&&p.hz<=800&&p.db>=feature.gate);
 // Remove an isolated octave excursion, without smoothing away a sustained change.
 const clean=v.filter((p,i)=>{if(!i||i===v.length-1)return true;const a=v[i-1],b=v[i+1];return !(p.t-a.t<.06&&b.t-p.t<.06&&Math.abs(12*Math.log2(a.hz/b.hz))<2&&Math.abs(12*Math.log2(p.hz/Math.sqrt(a.hz*b.hz)))>7);});
 const base=q(clean.map(p=>p.hz),.5),medianDb=q(clean.map(p=>p.db),.5);
 return {clean,base,medianDb,contour:clean.map(p=>({t:p.t,st:12*Math.log2(p.hz/base)}))};
}
function evidence(words,frames,feature={start:0,end:60,gate:-62}){
 const {clean:v,base,medianDb}=pitchEvidence(frames,feature);
 return words.map(w=>{
  const voiced=v.filter(p=>p.t>=w.start&&p.t<w.end),pitch=voiced.map(p=>12*Math.log2(p.hz/base)),d=voiced.map(p=>p.db);
  const stable=pitch.length>=5&&voiced.at(-1).t-voiced[0].t<=w.end-w.start&&voiced.slice(1).every((p,i)=>p.t-voiced[i].t<=.14);
  return {...w,duration:w.end-w.start,db:d.length>=3?q(d,.5)-medianDb:null,pitch:pitch.length>=3?q(pitch,.5):null,delta:stable?q(pitch.slice(-Math.ceil(pitch.length/3)),.5)-q(pitch.slice(0,Math.ceil(pitch.length/3)),.5):null};
 });
}
function align(pcm,sr,words,models,frames){
 const fail=(reason)=>({ok:false,reason});
 if(!Array.isArray(words)||!words.length||words.length>15)return fail('unsupported');
 const model=models?.[normalize(words)];if(!model)return fail('unsupported');
 const f=features(pcm,sr);if(!f)return fail('audio');
 const candidates=model.map(r=>transfer(r,f)).filter(Boolean).sort((a,b)=>a.cost-b.cost);if(candidates.length<2)return fail('timing');
 const [best,second]=candidates,disagreement=best.boundaries.reduce((s,w,i)=>s+(Math.abs(w.start-second.boundaries[i].start)+Math.abs(w.end-second.boundaries[i].end))/2,0)/words.length;
 // Empirical gates are conservative; agreement is not calibrated probability.
 if(best.cost>1.65||second.cost>1.95||disagreement>.15||best.maxRun>18||best.boundaries.some(w=>w.end-w.start<.055||w.end-w.start>2.8))return {...fail('uncertain'),cost:best.cost,agreement:disagreement};
 // An incorrect sentence can also be forcibly warped. Reject if another standard
 // exercise matches nearly as well. This is a rejection gate, not open vocabulary ASR.
 let alternative=Infinity;
 if(best.cost<=1.05&&second.cost<=1.33)for(const [key,refs] of Object.entries(models)){
  if(key===normalize(words))continue;
  for(const r of refs){const p=path(unpack(r.f),f.data);if(p)alternative=Math.min(alternative,p.cost);}
 }
 // With a confirmed full transcript, a less speaker-invariant path can still
 // provide review timing. A candidate without this evidence must pass both
 // the strict spectral gate and the competing-sentence rejection gate.
 const strict=best.cost<=1.05&&second.cost<=1.33&&alternative-best.cost>=.12;
 const maxDisagreement=Math.max(...best.boundaries.map((w,i)=>Math.max(Math.abs(w.start-second.boundaries[i].start),Math.abs(w.end-second.boundaries[i].end))));
 if(!strict&&(disagreement>.10||maxDisagreement>.25))return {...fail('uncertain'),cost:best.cost,agreement:disagreement};
 const requiresTranscript=!strict;
 const aligned=best.boundaries.map((w,i)=>({word:words[i],start:clamp(w.start,0,pcm.length/sr),end:clamp(w.end,0,pcm.length/sr)}));
 return {ok:true,requiresTranscript,method:'multi-reference-mfcc-dtw',cost:best.cost,agreement:disagreement,words:evidence(aligned,frames,f),contour:pitchEvidence(frames,f).contour};
}
const api={features,pack,unpack,path,align,normalize,evidence,transfer};if(typeof module==='object'&&module.exports)module.exports=api;else root.CopeakForced=api;
})(globalThis);

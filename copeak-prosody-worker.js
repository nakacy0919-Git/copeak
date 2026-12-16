'use strict';
importScripts('./copeak-prosody-engine.js?v=20-0');
self.onmessage=({data})=>{
  try{
    if(!data||!(data.pcm instanceof Float32Array)||!['live','compare'].includes(data.mode))throw Error('不正な音声データです。');
    let result;
    if(data.mode==='live'){
      const frames=self.CopeakProsody.scanLive(data.pcm,data.sampleRate);
      let forced={ok:false,reason:'unsupported'};
      if(Array.isArray(data.words)&&data.words.length<=15&&data.pcm.length/data.sampleRate<=20){
        try{
          importScripts('./copeak-prosody-forced.js?v=22-0','./copeak-prosody-forced-model.js?v=22-0');
          forced=self.CopeakForced.align(data.pcm,data.sampleRate,data.words,self.CopeakForcedModel,frames);
        }catch{forced={ok:false,reason:'engine'};}
      }
      result={frames,forced};
    }else result=self.CopeakProsody.analyze(data.pcm,data.sampleRate);
    self.postMessage({ok:true,result});
  }catch(e){self.postMessage({ok:false,error:e instanceof Error?e.message:'解析に失敗しました。'});}
};

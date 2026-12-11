'use strict';
importScripts('./copeak-prosody-engine.js?v=14-security1');
self.onmessage=({data})=>{
  try{
    if(!data||!(data.pcm instanceof Float32Array)||!['live','compare'].includes(data.mode))throw Error('不正な音声データです。');
    const result=data.mode==='live'?self.CopeakProsody.scanLive(data.pcm,data.sampleRate):self.CopeakProsody.analyze(data.pcm,data.sampleRate);
    self.postMessage({ok:true,result});
  }catch(e){self.postMessage({ok:false,error:e instanceof Error?e.message:'解析に失敗しました。'});}
};

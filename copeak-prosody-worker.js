'use strict';
importScripts('./copeak-prosody-engine.js');
self.onmessage=({data})=>{
  try{
    if(!data||!(data.pcm instanceof Float32Array))throw Error('不正な音声データです。');
    const result=self.CopeakProsody.analyze(data.pcm,data.sampleRate);
    self.postMessage({ok:true,result});
  }catch(e){self.postMessage({ok:false,error:e instanceof Error?e.message:'解析に失敗しました。'});}
};

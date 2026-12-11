/* 50ms windows, 25ms hop; bounded one-window outstanding message. */
class CopeakPitchCapture extends AudioWorkletProcessor{
constructor(){super();this.size=Math.ceil(sampleRate*.05);this.hop=Math.round(sampleRate*.025);this.buf=new Float32Array(this.size);this.index=0;this.total=0;this.next=this.size;this.waiting=false;this.port.onmessage=e=>{if(e.data==='ack')this.waiting=false;};}
process(inputs){const x=inputs[0]?.[0];if(!x)return true;for(let i=0;i<x.length;i++){this.buf[this.index]=x[i];this.index=(this.index+1)%this.size;this.total++;if(this.total>=this.next){this.next+=this.hop;if(this.waiting)continue;const pcm=new Float32Array(this.size);for(let j=0;j<this.size;j++)pcm[j]=this.buf[(this.index+j)%this.size];this.waiting=true;this.port.postMessage({pcm,t:this.total/sampleRate},[pcm.buffer]);}}return true;}}
registerProcessor('copeak-pitch-capture',CopeakPitchCapture);

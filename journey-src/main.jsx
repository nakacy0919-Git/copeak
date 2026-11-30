import React,{useState,useRef,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import JourneyBoard from './components/world-games/JourneyBoard.jsx';
import {getGeography197Profile} from './utils/geography197.js';
import {getUiSoundEnabled,setUiSoundEnabled} from './utils/uiSound.js';
import flags from './data/exploreCountryFlags.json';
import {cities} from './cities.js';
import {ROLL_COST,READ_SP,QUIZ_SP,journeyState,rollJourney,rewardReading,finishQuiz,readingAccuracy} from './logic.js';
import './components/world-games/brightWorldGames.css';
import './components/world-games/journeyGeographic.css';
import './components/world-games/journeyPolish.css';
import './components/world-games/journeyFullStage.css';
import './solo.css';
import './solo-polish.css';

const stops=cities.map(([country,labelEn,label,lon,lat],index)=>({id:'copeak-'+index,country,label,labelEn,coordinates:[lon,lat],index,continent:getGeography197Profile(country)?.continent||'',named:true}));
const route=[...new Set(stops.map(s=>s.country))];
const countryName=c=>getGeography197Profile(c)?.nameJa||c.toUpperCase();
const store=window.CopeakRewardsStorage;
const count=stops.length;
function mutate(fn){let changed=false;const saved=store.update(data=>{changed=fn(data);return data;});return changed&&saved?saved:null;}

function Mission({position,pending,onChange,onClose}){
 const [country,city,label,,,passage,question,answer,...wrong]=cities[position];
 const [status,setStatus]=useState(''),[listening,setListening]=useState(false),[heard,setHeard]=useState(''),[choice,setChoice]=useState('');
 const rec=useRef(null),active=useRef(true);
 useEffect(()=>{active.current=true;return()=>{active.current=false;rec.current?.abort();window.speechSynthesis?.cancel();};},[]);
 const choices=[answer,...wrong];const shift=position%3;const options=[...choices.slice(shift),...choices.slice(0,shift)];
 function listen(){
  if(rec.current||pending.read)return;
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){setStatus('このブラウザは音声認識に対応していません。ChromeまたはSafariでお試しください。');return;}
  window.speechSynthesis?.cancel();let transcript='';const r=new SR();rec.current=r;r.lang='en-US';r.continuous=true;r.interimResults=true;
  r.onresult=e=>{transcript=Array.from(e.results).map(x=>x[0].transcript).join(' ');if(active.current)setHeard(transcript);};
  r.onerror=e=>{if(active.current)setStatus('音声認識エラー：'+e.error+'。マイクを確認して再挑戦してください。');};
  r.onend=()=>{rec.current=null;if(!active.current)return;setListening(false);const accuracy=readingAccuracy(passage,transcript);setStatus('音読一致率：'+Math.round(accuracy*100)+'%'+(accuracy>=.7?' — Clear!':' — 70%以上を目指そう！'));if(accuracy>=.7){const saved=mutate(d=>rewardReading(d,count,position,accuracy));if(saved)onChange(saved);}};
  try{r.start();setHeard('');setStatus('英文を読んでください。読み終わったら停止を押します。');setListening(true);}catch{rec.current=null;setStatus('マイクを開始できませんでした。');}
 }
 function choose(value){setChoice(value);if(value!==answer)return;const saved=mutate(d=>finishQuiz(d,count,position,true));if(saved)onChange(saved);}
 return <div className="cj-mission-shade"><section className="cj-mission" role="dialog" aria-modal="true" aria-label="街の音読ミッション"><header><div><small>ARRIVAL · CITY MISSION</small><h1><img src={flags.flags[country]} alt=""/> {city} <small>{label}</small></h1></div><button onClick={onClose} aria-label="ホームへ戻る">×</button></header><div className="cj-step">{pending.read?'✓ Reading clear! +'+READ_SP+' SP':'01 · READ ALOUD · +'+READ_SP+' SP'}</div><p className="cj-passage">{passage}</p><div className="cj-actions"><button disabled={listening} onClick={()=>{const u=new SpeechSynthesisUtterance(passage);u.lang='en-US';u.rate=.85;window.speechSynthesis.cancel();window.speechSynthesis.speak(u);}}>🔊 お手本</button>{!pending.read&&<button className="cj-primary" onClick={()=>listening?rec.current?.stop():listen()}>{listening?'■ 音読を終了':'🎙 音読スタート'}</button>}</div>{status&&<p role="status">{status}</p>}{heard&&<small className="cj-heard">認識結果：{heard}</small>}{pending.read&&<><div className="cj-step">02 · CITY QUIZ · +{QUIZ_SP} SP</div><h2>{question}</h2><div className="cj-answers">{options.map(v=><button key={v} disabled={choice===v&&v!==answer} onClick={()=>choose(v)}>{v}</button>)}</div>{choice&&choice!==answer&&<p role="status">Try again! 英文をもう一度確認しよう。</p>}</>}</section></div>;
}
function App(){
 const [data,setData]=useState(()=>store.load()),[speed,setSpeed]=useState('fast'),[sound,setSound]=useState(getUiSoundEnabled),[notice,setNotice]=useState(''),[passport,setPassport]=useState(false);
 const j=journeyState(data,count);
 const exit=()=>location.assign('../index.html');
 const game={teams:[{id:0,name:'Explorer',color:'#ee792b',position:j.position,money:0}],turn:0,journeyStops:stops,route,diceCount:1,round:j.rolls,limit:9999,phase:j.pending?'mission':'select',dice:null,goalIndex:null};
 useEffect(()=>{const f=e=>{if(e.key===window.COPEAK_REWARDS_CONFIG.storageKey)setData(store.load());};window.addEventListener('storage',f);return()=>window.removeEventListener('storage',f);},[]);
 function before(values){const saved=mutate(d=>rollJourney(d,values[0],count));if(!saved){setNotice('SPが足りないか、未完了のミッションがあります。');setData(store.load());}return !!saved;}
 function onChange(saved){const wasPending=!!j.pending;setData(saved);if(wasPending&&!journeyState(saved,count).pending)setNotice('🎉 City mission complete! +100 SP · パスポートに記録しました。');}
 return <main className="cj-shell wg-arcade wg-theme-journey wj-full-map"><JourneyBoard game={game} onBeforeRoll={before} onRoll={()=>{setNotice('');setData(store.load());}} countryName={countryName} countryFlag={c=>flags.flags[c]} speed={speed} onSpeedChange={setSpeed} canControl={data.spBalance>=ROLL_COST&&!j.pending} onExit={exit} sound={sound} onToggleSound={()=>{setUiSoundEnabled(!sound);setSound(!sound);}} full={!!document.fullscreenElement} onFullscreen={()=>document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.()} scoreboard={<div className="cj-sp"><span>COPEAK JOURNEY</span><b>✦ {data.spBalance} SP</b><small>🎲 1回 {ROLL_COST} SP · {j.visited.length}/{count} cities</small></div>}/><div className="cj-top-actions"><button onClick={exit}>← Copeak</button><button onClick={()=>setPassport(true)}>📘 Passport</button></div>{data.spBalance<ROLL_COST&&!j.pending&&<aside className="cj-notice">SPが足りません。Copeakの音読でSPを貯めよう！</aside>}{notice&&!j.pending&&<aside className="cj-notice" role="status">{notice}<button onClick={()=>setNotice('')}>×</button></aside>}{j.pending&&<Mission key={j.pending.position} position={j.pending.position} pending={j.pending} onChange={onChange} onClose={exit}/ >}{passport&&<div className="cj-mission-shade"><section className="cj-mission"><header><h1>📘 Travel Passport</h1><button onClick={()=>setPassport(false)}>×</button></header><p>{j.visited.length} / {count} cities explored</p><div className="cj-passport">{cities.map(([c,name],i)=><span key={i} className={j.visited.includes(i)?'done':''}>{j.visited.includes(i)?'✓':'○'} {name}</span>)}</div></section></div>}</main>;
}
createRoot(document.getElementById('journey-root')).render(<App/>);

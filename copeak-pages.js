function initCopeakDedicatedPages() {
  'use strict';
  const home=document.getElementById('homeScreen'),hub=document.getElementById('copeakHomeHub');
  if(!home||!hub||document.getElementById('cpReaderPage'))return;
  const page=(id,step,title,subtitle,body,active)=>{
    const el=document.createElement('section');el.id=id;el.className='cp-page';el.hidden=true;
    el.innerHTML=`<header class="cp-page-head">
      <div class="cp-page-head-main"><button class="cp-page-home" data-page-go="home" type="button" aria-label="ホームに戻る">‹</button>
      <div><div class="cp-page-eyebrow">${step}</div><h2>${title}</h2><div class="cp-page-subtitle">${subtitle}</div></div></div>
      <div class="cp-page-brand"><img src="logo.png" alt="Copeak">Copeak</div></header>
      <div class="cp-page-scroll">${body}</div>
      <nav class="cp-page-bottom" aria-label="ページナビゲーション">
      <button type="button" data-page-go="home" ${active==='home'?'aria-current="page"':''}>⌂ ホーム</button>
      <button type="button" data-page-go="read" ${active==='read'?'aria-current="page"':''}>📖 教材をよむ</button>
      <button type="button" data-page-go="create" ${active==='create'?'aria-current="page"':''}>✎ 教材を作る</button>
      <button type="button" data-page-go="menu">☷ メニュー</button></nav>`;
    home.appendChild(el);return el;
  };
  const reader=page('cpReaderPage','READ • PRACTICE','音読教材をよむ','教材を選んで音読・シャドーイングを始めよう',
    `<div class="cp-panel" id="cpReaderLibrary"><div class="cp-panel-title"><h3>📚 教材ライブラリ</h3><button class="cp-link-pill" data-page-go="create" type="button">＋ 教材を作る</button></div><div id="cpReadFolders"></div></div>
    <div class="cp-panel" id="cpStoryTheaterEntry"><div class="cp-panel-title"><h3>📖 シアター絵本 / Story Theater</h3><small>画像 × 英文 × 音読</small></div>
      <p style="font-size:13px;color:#617a91;line-height:1.8;margin:6px 0 14px">5段階のオリジナル物語を、ナレーション・和訳・語彙・文法・内容理解と一緒に学べます。</p>
      <div class="cp-page-actions"><a class="cp-link-pill" href="./story-theater.html">🎬 シアター絵本を開く</a></div></div>
    <div class="cp-panel"><div class="cp-panel-title"><h3>🗺️ Copeak Quest</h3><small>連続ミッション</small></div><div id="cpReadQuest"></div></div>
    <div class="cp-panel"><div class="cp-panel-title"><h3>学習サポート・イベント</h3></div>
      <div class="cp-page-actions"><button type="button" data-page-go="target">🎯 Target Scores</button>
       <button type="button" data-page-go="ncc">🏆 National Copeak Challenge</button>
       <button type="button" data-page-go="warning">⚠️ データ保存のお願い</button></div>
      <div id="cpReadGuides"></div></div>`,'read');
  const creator=page('cpCreatorPage','CREATE • EDIT','音読教材を作る','既存の教材作成・編集機能をそのまま利用できます',
    `<div class="cp-panel"><div class="cp-panel-title"><h3>✎ 教材を作成・編集</h3>
      <button type="button" class="cp-link-pill" data-page-go="read">保存済み教材を開く</button></div>
      <div id="cpCreateForm"></div></div>
    <div class="cp-panel"><div class="cp-panel-title"><h3>👨‍🏫 先生向け設定・教材作成</h3>
      <button type="button" class="cp-link-pill" data-page-go="teacher">教員用メニューを開く</button></div>
      <p style="font-size:12px;color:#6e829b;margin:0 0 12px">成績回収設定とCopeak Questの作成機能を引き継いでいます。</p>
      <div id="cpCreateTeacher" hidden></div></div>`,'create');
  const move=(id,node)=>{const target=document.getElementById(id);if(target&&node)target.appendChild(node);};
  const libraryTitle=document.getElementById('librarySectionTitle');
  if(libraryTitle)move('cpReadFolders',libraryTitle.parentElement?.parentElement?.parentElement);
  move('cpReadFolders',document.getElementById('savedLessonsList'));
  const quest=document.getElementById('questLibraryList');
  if(quest){move('cpReadQuest',quest.previousElementSibling);move('cpReadQuest',quest);}
  const form=document.getElementById('acc-form-content');
  if(form){
    const wrapper=form.parentElement;wrapper.id='cpOriginalFormSection';
    move('cpCreateForm',wrapper);form.classList.add('is-open');
  }
  move('cpCreateTeacher',document.getElementById('teacherModeArea'));
  ['target','ncc','warning'].forEach(key=>{
    const accordion=document.getElementById('acc-'+key+'-content');
    if(!accordion)return;
    const wrap=accordion.parentElement;wrap.id='cpGuide'+key;wrap.classList.add('cp-guide-section');
    move('cpReadGuides',wrap);
    accordion.classList.remove('is-open');
    const icon=document.getElementById('acc-'+key+'-icon');if(icon)icon.textContent='＋';
  });
  const menu=document.getElementById('cpHomeMenu');
  function go(which){
    const onHome=which==='home';
    reader.hidden=which!=='read';creator.hidden=which!=='create';hub.hidden=!onHome;
    home.classList.toggle('cp-section-mode',!onHome);
    home.classList.add('cp-dashboard-mode');
    document.body.classList.add('copeak-home-mode');
    const previous=document.getElementById('copeakLegacyWorkspace');if(previous)previous.hidden=true;
    const legacyBack=document.getElementById('copeakLegacyBack');if(legacyBack)legacyBack.hidden=true;
    if(menu)menu.hidden=true;
    const settings=hub.querySelector('.cp-settings');if(settings)settings.setAttribute('aria-expanded','false');
    if(onHome)refreshActivity();
    else{
      const panel=which==='read'?reader:creator;
      const scroll=panel.querySelector('.cp-page-scroll');if(scroll)scroll.scrollTop=0;
      if(which==='read'){try{if(typeof db!=='undefined'&&db&&typeof loadSavedLessons==='function')loadSavedLessons();}catch(_){}}
    }
    window.scrollTo(0,0);
  }
  function guide(key) {
    go('read');
    const wrapper=document.getElementById('cpGuide'+key);if(!wrapper)return;
    document.querySelectorAll('#cpReadGuides .cp-guide-section').forEach(x=>x.classList.toggle('cp-is-visible',x===wrapper));
    const content=document.getElementById('acc-'+key+'-content');
    if(content&&!content.classList.contains('is-open'))content.classList.add('is-open');
    const icon=document.getElementById('acc-'+key+'-icon');if(icon)icon.textContent='－';
    setTimeout(()=>{
      wrapper.scrollIntoView({block:'start',behavior:'smooth'});
      if(key==='target'&&typeof window.initTargetChart==='function')window.initTargetChart();
    },90);
  }
  function teacher(){
    go('create');
    const section=document.getElementById('cpCreateTeacher'),area=document.getElementById('teacherModeArea');
    if(!section||!area)return;
    if((area.style.display==='none'||area.style.display==='')&&typeof window.toggleTeacherMode==='function')window.toggleTeacherMode();
    if(area.style.display!=='none'){section.hidden=false;setTimeout(()=>section.scrollIntoView({block:'start',behavior:'smooth'}),80);}
  }
  function action(which){
    if(which==='home'||which==='read'||which==='create')go(which);
    else if(which==='sound')window.location.assign('sound-quest.html');
    else if(which==='menu')window.CopeakInfoMenu?.open();
    else if(which==='ncc'||which==='challenge')window.location.assign('challenge.html');
    else if(which==='target'||which==='warning')guide(which);
    else if(which==='teacher')teacher();
  }
  [reader,creator].forEach(p=>p.addEventListener('click',event=>{
    const btn=event.target.closest('[data-page-go]');
    if(!btn)return;event.preventDefault();event.stopPropagation();action(btn.dataset.pageGo);
  }));
  // Intercept the old home-screen router before it can expose the legacy
  // scrolling workspace. Sound Quest and Japeak retain their direct routes.
  hub.addEventListener('click',event=>{
    const btn=event.target.closest('[data-cp-action]');if(!btn)return;
    const commands={read:'read',create:'create',targets:'target',challenge:'ncc',quest:'read',teacher:'teacher'};
    const act=commands[btn.dataset.cpAction];if(!act)return;
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();action(act);
  },true);
  if(typeof window.editLesson==='function'&&!window.editLesson.__cpPagePatched){
    const original=window.editLesson;
    const wrapper=function(){const value=original.apply(this,arguments);go('create');return value;};
    wrapper.__cpPagePatched=true;window.editLesson=wrapper;
  }

  // Home – preserve existing logo, reuse original SP indicator, remove hero.
  hub.querySelector('.cp-home-illustration')?.remove();
  const strapline=hub.querySelector('.cp-brand-sub');if(strapline)strapline.textContent='AI ENGLISH SHADOWING PLATFORM';
  const controls=hub.querySelector('.cp-header-actions');
  if(controls){
    const w=document.createElement('button');w.type='button';w.className='cp-world-home';
    w.innerHTML='<span>🌍</span><span class="cp-world-text">COPEAK JOURNEY</span><span class="cp-sp-count" id="cpWorldSP">0 SP</span>';
    controls.prepend(w);w.addEventListener('click',()=>document.getElementById('btnWorldCollection')?.click());
    const source=document.getElementById('worldCollectionSp');
    const sync=()=>{const t=source?.textContent?.trim();if(t)document.getElementById('cpWorldSP').textContent=t;};
    sync();if(source)new MutationObserver(sync).observe(source,{subtree:true,characterData:true,childList:true});
  }
  const activityPanel=hub.querySelector('.cp-home-extras .cp-activity-premium');
  let journeyLogs=[], manualTotals={count:0,seconds:0,estimatedCount:0}, reportedPlan=null, metric='wpm', period='all', loaded=false;
  const ESTIMATE_WPM=120;
  function aggregateManual(lessons,wordCount,addition,wpm=ESTIMATE_WPM){
    const total={count:0,seconds:0,estimatedCount:0};
    for(const lesson of lessons){const n=addition(lesson);if(!Number.isInteger(n)||n<=0)continue;total.count+=n;
      const words=wordCount(lesson);if(Number.isFinite(words)&&words>0){total.seconds+=n*words*60/wpm;total.estimatedCount+=n;}}
    return total;
  }
  function reportedDays(keys,plan){
    const unique=new Set(keys.filter(Boolean));if(!plan)return unique.size;
    const length=Math.round((Date.parse(plan.through)-Date.parse(plan.start))/86400000)+1;
    const expected=Math.round(Math.max(0,length)*plan.daysPerWeek/7);
    let inside=0,outside=0;for(const key of unique){if(key>=plan.start&&key<=plan.through)inside++;else outside++;}
    return Math.max(expected,inside)+outside;
  }
  const labels={
    title:['▥ 音読の成長記録','▥ Reading Journey','▥ 朗讀成長記錄','▥ Hành trình đọc','▥ Perjalanan Membaca','▥ Reading Journey','▥ पढ़ने की प्रगति'],
    total:['累計音読回数','Total Readings','累計朗讀','Tổng lượt đọc','Total Latihan','Kabuuang Pagbasa','कुल अभ्यास'],
    days:['累計学習日数','Learning Days','學習天數','Ngày học','Hari Belajar','Mga Araw','अभ्यास के दिन'],
    time:['累計音読時間*','Reading Time*','朗讀時間*','Thời gian đọc*','Waktu Membaca*','Reading Time*','पढ़ने का समय*'],
    accuracy:['平均 Accuracy（全期間）','Avg. Accuracy (all)','平均準確率','Độ chính xác TB','Rata-rata Akurasi','Average Accuracy','औसत सटीकता'],
    growth:['音読の成長','Reading Growth','朗讀成長','Tiến bộ đọc','Kemajuan Membaca','Reading Growth','पढ़ने की प्रगति'],
    p30:['30日','30d','30天','30 ngày','30h','30d','30 दिन'],
    p90:['90日','90d','90天','90 ngày','90h','90d','90 दिन'],
    all:['全期間','All','全部','Tất cả','Semua','Lahat','सभी'],
    last:['最後の音読','Last Reading','最近朗讀','Lần đọc cuối','Terakhir','Last Reading','अंतिम अभ्यास'],
    empty:['音読すると、ここに成長が記録されます','Your reading growth will appear here','朗讀後將顯示成長記錄','Tiến bộ đọc sẽ xuất hiện tại đây','Kemajuan akan muncul di sini','Your reading growth will appear here','आपकी प्रगति यहाँ दिखेगी'],
    noMetric:['この期間の対象スコアはありません','No scores for this period','此期間沒有分數','Không có điểm','Tidak ada skor','No scores for this period','इस अवधि का स्कोर नहीं है'],
    loading:['学習記録を読み込み中…','Loading reading history…','載入學習記錄…','Đang tải…','Memuat…','Loading…','लोड हो रहा है…'],
    best:['最高WPM','Best WPM','最高WPM','WPM tốt nhất','WPM Terbaik','Best WPM','सर्वश्रेष्ठ WPM'],
    covered:['記録済み','recorded','已記錄','đã ghi','tercatat','recorded','दर्ज'],
    speedNote:['計測根拠が不十分なWPMを集計から保留：','WPM records withheld pending verification: ','暫不統計待確認的WPM：','WPM chưa đủ dữ liệu xác minh: ','WPM yang menunggu verifikasi: ','WPM pending verification: ','सत्यापन हेतु रोके गए WPM: '],
    timeNote:['* 時間は更新後に計測した記録のみ','* Time includes measured sessions only','* 僅計算已測量的時間','* Chỉ tính thời gian đã đo','* Hanya sesi terukur','* Measured sessions only','* केवल दर्ज समय']
  };
  const language=()=>window.CopeakUI?.getLanguage?.()||document.getElementById('appLangSelector')?.value||'ja';
  const tr=(key,lang)=>{const i=['ja','en','zh-TW','vi','id','tl','hi'].indexOf(lang);return labels[key][i<0?1:i];};
  const number=(v,lo,hi)=>{if(typeof v!=='number'&&!(typeof v==='string'&&v.trim()))return null;const n=Number(v);return Number.isFinite(n)&&n>=lo&&n<=hi?n:null;};
  if(activityPanel){
    activityPanel.classList.add('cp-reading-journey');
    activityPanel.innerHTML=
      '<div class="cp-record-header"><h3 data-cpj="title"></h3><span class="cp-record-overline">LEARNING ACTIVITY</span></div>'+
      '<div class="cp-journey-stats">'+
      ['total','days','time','accuracy'].map(k=>'<div class="cp-journey-stat"><span data-cpj="'+k+'"></span><strong id="cpj-'+k+'">—</strong>'+(k==='time'?'<small id="cpj-coverage"></small>':k==='days'?'<small id="cpj-days-note"></small>':k==='accuracy'?'<small id="cpj-accuracy-goal"></small>':'')+'</div>').join('')+'</div>'+
      '<div class="cp-journey-chart-head"><span data-cpj="growth"></span><div class="cp-journey-controls">'+
      '<div class="cp-journey-switch" role="group" aria-label="Metric"><button type="button" data-cpj-metric="wpm">WPM</button><button type="button" data-cpj-metric="score">Accuracy</button></div>'+
      '<div class="cp-journey-switch" role="group" aria-label="Period"><button type="button" data-cpj-period="30" data-cpj="p30"></button><button type="button" data-cpj-period="90" data-cpj="p90"></button><button type="button" data-cpj-period="all" data-cpj="all"></button></div></div></div>'+
      '<div id="cpj-chart" class="cp-journey-chart" role="img"></div>'+
      '<div class="cp-journey-footer"><span data-cpj="last"></span><strong id="cpj-last">—</strong><span id="cpj-best" class="cp-journey-best"></span></div><small id="cpj-speed-note" style="display:block;color:var(--cp-muted,#64748b);font-size:11px;margin-top:4px" hidden></small>';
    activityPanel.addEventListener('click',e=>{const b=e.target.closest('button[data-cpj-metric],button[data-cpj-period]');if(!b)return;if(b.dataset.cpjMetric)metric=b.dataset.cpjMetric;if(b.dataset.cpjPeriod)period=b.dataset.cpjPeriod;renderJourney();});
  }
  function renderJourney(){
    if(!activityPanel)return;
    const lang=language(),t=k=>tr(k,lang),fmt=n=>new Intl.NumberFormat(lang).format(n);
    const el=k=>document.getElementById('cpj-'+k),set=(k,v)=>{if(el(k))el(k).textContent=v;};
    activityPanel.querySelectorAll('[data-cpj]').forEach(x=>x.textContent=t(x.dataset.cpj));
    activityPanel.querySelectorAll('[data-cpj-metric],[data-cpj-period]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.cpjMetric===metric||x.dataset.cpjPeriod===period)));
    const chart=el('chart');if(!chart)return;
    const empty=msg=>{chart.replaceChildren();const span=document.createElement('span');span.className='cp-journey-empty';span.textContent=msg;chart.appendChild(span);chart.setAttribute('aria-label',msg);};
    if(!loaded){empty(t('loading'));return;}
    const scores=journeyLogs.map(x=>x.score).filter(x=>x!==null), durations=journeyLogs.map(x=>x.duration).filter(x=>x!==null), speeds=journeyLogs.map(x=>x.wpm).filter(x=>x!==null);
    const dated=journeyLogs.filter(x=>x.time!==null).sort((a,b)=>a.time-b.time);
    const days=reportedDays(dated.map(x=>dateKey(x.time)),reportedPlan);
    set('total',fmt(journeyLogs.length+manualTotals.count));set('days',(reportedPlan?(lang==='ja'?'約 ':'~'):'')+fmt(days));
    set('days-note',reportedPlan?(lang==='ja'?'申告：6月〜週6日':'Reported: 6 days/week since June'):'');
    set('accuracy-goal',reportedPlan?(lang==='ja'?'目標 '+reportedPlan.accuracyGoal+'%':'Goal '+reportedPlan.accuracyGoal+'%'):'');
    set('accuracy',scores.length?(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1)+'%':'—');
    const sec=durations.reduce((a,b)=>a+b,0)+manualTotals.seconds;
    const estimated=manualTotals.estimatedCount>0;
    set('time',durations.length||estimated?((estimated?'約 ':'')+(sec>=3600?(sec/3600).toFixed(1)+' h':sec>=60?Math.floor(sec/60)+' min':Math.round(sec)+' s')):'—');
    const estimateWpm=reportedPlan?.estimateWpm||ESTIMATE_WPM;
    const daily=days>0?Math.round(sec/60/days):0;
    set('coverage',estimated?(lang==='ja'?'推定含む '+estimateWpm+' WPM'+(reportedPlan?'・約'+daily+'分/日':''):'Est. '+estimateWpm+' WPM'+(reportedPlan?' · ~'+daily+' min/day':'')):t('covered')+' '+durations.length+'/'+journeyLogs.length);
    el('time').parentElement.title=estimated?(lang==='ja'?'実測時間＋手動追加回数×教材語数÷'+estimateWpm+' WPM。実測 '+durations.length+'回／推定 '+manualTotals.estimatedCount+'回。':'Measured time + added readings × word count / '+estimateWpm+' WPM.'):t('timeNote');
    set('best',speeds.length?t('best')+' '+fmt(speeds.reduce((a,b)=>Math.max(a,b),0)):'');
    const held=journeyLogs.filter(x=>x.wpmHeld).length,note=el('speed-note');if(note){note.hidden=!held;note.style.display=held?'block':'none';note.textContent=held?t('speedNote')+fmt(held):'';}
    set('last',dated.length?new Intl.DateTimeFormat(lang,{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(dated[dated.length-1].time)):'—');
    const cutoff=new Date();cutoff.setHours(0,0,0,0);if(period!=='all')cutoff.setDate(cutoff.getDate()-Number(period)+1);
    const points=dated.filter(x=>x[metric]!==null&&(period==='all'||x.time>=cutoff.getTime()));
    if(!points.length){empty(t(journeyLogs.length?'noMetric':'empty'));return;}
    const first=points[0].time,last=points[points.length-1].time,span=Math.max(1,Math.ceil((last-first)/86400000)),bucket=Math.max(1,Math.ceil(span/18))*86400000, groups=new Map();
    points.forEach(x=>{const d=new Date(x.time),k=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/bucket),g=groups.get(k)||{sum:0,n:0,time:0};g.sum+=x[metric];g.n++;g.time+=x.time;groups.set(k,g);});
    const data=Array.from(groups.values(),g=>({v:g.sum/g.n,t:g.time/g.n}));
    const max=metric==='score'?100:Math.max(60,Math.ceil(Math.max(...data.map(x=>x.v))/30)*30);
    const X=t=>data.length===1?290:40+(t-data[0].t)/(data[data.length-1].t-data[0].t||1)*500,Y=v=>91-v/max*76;
    const coords=data.map(p=>[X(p.t),Y(p.v)]), poly=coords.map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' ');
    const df=new Intl.DateTimeFormat(lang,{year:span>300?'2-digit':undefined,month:'numeric',day:'numeric'});
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 560 112');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
    function add(tag,attrs,content){const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));if(content!==undefined)n.textContent=content;svg.appendChild(n);return n;}
    [0,.5,1].forEach(f=>{add('line',{x1:40,y1:Y(max*f),x2:540,y2:Y(max*f),class:'cpj-grid'});add('text',{x:34,y:Y(max*f)+4,'text-anchor':'end',class:'cpj-axis'},Math.round(max*f)+(metric==='score'?'%':''));});
    if(coords.length>1){add('polygon',{points:'40,91 '+poly+' 540,91',class:'cpj-area'});add('polyline',{points:poly,class:'cpj-line',fill:'none','vector-effect':'non-scaling-stroke'});}
    coords.forEach((p,i)=>{const dot=add('circle',{cx:p[0],cy:p[1],r:3.4,class:'cpj-dot'});const tip=document.createElementNS(ns,'title');tip.textContent=df.format(new Date(data[i].t))+' · '+data[i].v.toFixed(1)+(metric==='score'?'%':' WPM');dot.appendChild(tip);});
    add('text',{x:40,y:108,class:'cpj-axis'},df.format(new Date(first)));
    if(dateKey(first)!==dateKey(last))add('text',{x:540,y:108,'text-anchor':'end',class:'cpj-axis'},df.format(new Date(last)));
    chart.replaceChildren(svg);chart.setAttribute('aria-label',(metric==='wpm'?'WPM':'Accuracy')+' · '+data[0].v.toFixed(1)+' → '+data[data.length-1].v.toFixed(1));
  }
  document.getElementById('appLangSelector')?.addEventListener('change',()=>queueMicrotask(renderJourney));
  window.addEventListener('copeak:languagechange',()=>queueMicrotask(renderJourney));
  const dateKey=value=>{
    const d=new Date(value);if(!Number.isFinite(d.getTime()))return null;
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const logTime=log=>{
    const v=log?.timestamp??log?.createdAt??log?.date;
    if(typeof v==='number')return Number.isFinite(v)&&v>0&&Number.isFinite(new Date(v).getTime())?v:null;
    if(typeof v==='string'){const n=/^\d{10,13}$/.test(v)?Number(v)*(v.length===10?1000:1):Date.parse(v);return Number.isFinite(n)&&n>0&&Number.isFinite(new Date(n).getTime())?n:null;}
    return null;
  };
  function refreshActivity(){
    let database;try{database=typeof db==='undefined'?null:db;}catch(_){}
    const list=document.getElementById('cpRecentList');if(!list)return;
    if(!database||!database.objectStoreNames.contains('CustomLessons')){
      list.textContent='教材データを読み込んでいます';return;
    }
    try{
      const request=database.transaction('CustomLessons','readonly').objectStore('CustomLessons').getAll();
      request.onsuccess=()=>paint(Array.isArray(request.result)?request.result:[]);
      request.onerror=()=>{list.textContent='履歴を読み込めませんでした';if(!loaded){const chart=document.getElementById('cpj-chart');if(chart)chart.textContent=window.CopeakUI?.t?.('loadError')||'履歴を読み込めませんでした';}};
    }catch(_){list.textContent='履歴を読み込めませんでした';}
  }
  function paint(lessons){
    const list=document.getElementById('cpRecentList');if(!list)return;
    list.replaceChildren();
    const recents=lessons.map(lesson=>{
      const history=Array.isArray(lesson.history)?lesson.history:[];
      const toTime=v=>typeof v==='number'&&Number.isFinite(v)?v:typeof v==='string'?(Number(v)||Date.parse(v)||0):0;
      const practiced=Math.max(0,toTime(lesson.lastPracticed),...history.map(logTime).filter(Boolean));
      const classroom=Boolean(lesson.classroomSource||lesson.classroomAssignmentId||lesson.folderId==='__copeak_classroom__');
      const bundled=Boolean(lesson.copeakLibrary||lesson.isPreset||String(lesson.folderId||'').startsWith('__copeak_')&&!classroom);
      return {lesson,eligible:practiced>0||history.length>0||classroom||!bundled,latest:Math.max(practiced,classroom||!bundled?toTime(lesson.createdAt):0)};
    }).filter(x=>x.eligible).sort((a,b)=>b.latest-a.latest).slice(0,6);
    if(!recents.length)list.textContent='音読した教材や届いた課題がここに表示されます';
    else recents.forEach(({lesson})=>{
      const btn=document.createElement('button');btn.type='button';btn.className='cp-recent-row';
      const label=document.createElement('span');label.className='cp-recent-name';label.textContent='📖 '+(lesson.title||'無題の教材');
      const small=document.createElement('small');const displayReads=window.CopeakReadingCounts?.displayCount(lesson)??(lesson.history?.length||0);small.textContent=displayReads ? `${displayReads}回音読` : '未学習';
      label.title=lesson.title||'無題の教材';
      btn.append(label,small);
      btn.addEventListener('click',()=>{
        go('read');
        if(typeof startCustomLesson==='function')startCustomLesson(lesson);
        else if(typeof window.openLibraryFolder==='function')window.openLibraryFolder(lesson.folderId||'__unfiled__');
      });
      list.appendChild(btn);
    });
    const referenceCache=new WeakMap();
    function referenceWords(lesson,lang){
      const cached=referenceCache.get(lesson);if(cached?.has(lang))return cached.get(lang);
      try{const text=lesson.type==='dialogue'&&Array.isArray(lesson.dialogue)?lesson.dialogue.map(x=>String(x?.text||'')).join(' '):String(lesson.eng||'');
        const count=segmentSpeechText(normalizeEnglishCurrencyText(text,lang||'en-US'),lang||'en-US').filter(x=>x.isWord&&x.normalized).length;
        const values=cached||new Map();values.set(lang,count);referenceCache.set(lesson,values);return count;
      }catch(_){return null;}
    }
    reportedPlan=window.CopeakReadingCounts?.reportedPlan?.(lessons)||null;
    manualTotals=aggregateManual(lessons,l=>{const lang=l.lang||l.language||'en-US';if(!/^en(?:-|$)/i.test(lang))return null;const words=referenceWords(l,lang);if(Number.isFinite(words)&&words>0)return words;const body=l.type==='dialogue'&&Array.isArray(l.dialogue)?l.dialogue.map(x=>String(x?.text||'')).join(' '):String(l.eng||'');return (body.match(/[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*/g)||[]).length;},l=>window.CopeakReadingCounts?.manualAddition(l)||0,reportedPlan?.estimateWpm||ESTIMATE_WPM);
    journeyLogs=lessons.flatMap(l=>Array.isArray(l.history)?l.history.filter(log=>log&&typeof log==='object').map(log=>{
      const lang=log.scoredLanguage||l.language||l.lang||'';
      const english=log.readingPerformanceVersion!=='accuracy-only-v1'&&(!lang||/^en(?:-|$)/i.test(lang));
      const speed=english?(window.CopeakWpmHistory?.assess(log,log.wpmMeasurement?.version===1?null:referenceWords(l,lang))||{wpm:number(log.wpm,1,Infinity),held:false}):{wpm:null,held:false};
      return {time:logTime(log),score:number(log.score,0,100),
        wpm:speed.wpm,wpmHeld:speed.held,
        duration:number(log.durationSeconds,0,Infinity)};
    }):[]);
    loaded=true;renderJourney();
  }
  renderJourney();
  window.CopeakHomePages={open:go,refresh:refreshActivity};
  window.addEventListener('copeak-storage-ready',refreshActivity);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshActivity();});
  window.addEventListener('focus',refreshActivity);
  setTimeout(refreshActivity,450);setTimeout(refreshActivity,1900);
  // Existing Copeak learning and classroom navigation own their screen
  // transitions; only reset our subview when leaving & reentering home.
  let left=false;
  new MutationObserver(()=>{
    const active=home.classList.contains('active')&&home.style.display!=='none';
    if(!active)left=true;
    else if(left){left=false;reader.hidden=true;creator.hidden=true;home.classList.remove('cp-section-mode');refreshActivity();}
  }).observe(home,{attributes:true,attributeFilter:['class','style']});
}
document.addEventListener('click',function(event){if(event.target.closest('#enterCopeakBtn,.copeak-opening-enter-hit')){try{localStorage.setItem('copeak_opening_seen_v1','1')}catch(_){}}},true);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(initCopeakDedicatedPages,0));else setTimeout(initCopeakDedicatedPages,0);

/* Continuous, whole-article Writing Cycle on the native Copeak reader. */
(function(){
'use strict';
const data=window.CopeakWritingCycleArticles||[];
const names=['READ','NOTICE','EXPAND','TRANSFER'];
const roles={
 reason:['理由を加える','Adding a reason','because節で主張の理由を明確にします。'],
 method:['手段・方法を加える','Explaining how','by + 動名詞で実現する方法を具体的に示します。'],
 parallel:['利点を並列して示す','Adding supporting details','並列構造で複数の利点を分かりやすく示します。'],
 concession:['譲歩を加える','Making a concession','although節で別の側面を認め、主張のバランスを取ります。'],
 condition:['条件を加える','Adding a condition','if節で主張が成立する条件を明確にします。'],
 example:['具体例を加える','Giving an example','具体的な場面や事例を示し、主張を分かりやすくします。'],
 effect:['効果を説明する','Explaining an effect','主張や行動から生じる効果を説明します。'],
 detail:['補足情報を加える','Adding supporting information','関連する情報で論点を補足します。'],
 risk:['懸念点を具体化する','Explaining a risk','考えられる問題やリスクを具体的に示します。'],
 consideration:['留意点を加える','Adding a consideration','主張を実現する際に考慮すべき点を示します。']
};

const PASS=80,key='copeak-writing-cycle-article-completed-v2',skipKey='copeak-writing-cycle-skip-confirm-v1';
let completed=new Set(),active=null,skipped=0,resultHome=null,skipQuiet=false,animatedIndices=new Set(),showJapanese=true,choices={notice:[],expand:[]},rewordings={notice:[],expand:[]},scores=[];
const jpKey='copeak-writing-cycle-japanese-v1';
try{showJapanese=localStorage.getItem(jpKey)!=='0';}catch(_){}
try{const saved=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(saved))completed=new Set(saved);skipQuiet=localStorage.getItem(skipKey)==='1';}catch(_){}
const $=id=>document.getElementById(id);
const words=s=>s.trim().split(/\s+/).filter(Boolean);
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function button(cls,text,fn){const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;}
function article(m,s){return m.articles[s===3?1:0];}
const roleInfo={
 hook:['Hookを選びましょう','Hook sentence','読み手の関心を引き、論題への入り口を作る。'],
 background:['背景・論点を加えましょう','Background / roadmap','主張につながる背景や論点を示す。'],
 reason:['理由を選びましょう','Supporting reason','Topic sentenceの主張を支える理由を選ぶ。'],
 example:['具体例を選びましょう','Supporting example','選んだ理由に合う具体的な場面を示す。'],
 summary:['結論のつなぎを選びましょう','Conclusion marker','結論を示す表現で主張をまとめる。'],
 recommendation:['提案を加えましょう','Final recommendation','新しい論点ではなく、主張に沿った提案で締めくくる。']
};
function slotAt(p,s){return s===1?p.notice:p.expand;}
function available(p,slot,i,transfer=false){if(slot==='expand'&&p.expandByNotice){const n=transfer?0:(choices.notice[i]??0);return p.expandByNotice[n]||p.expandByNotice[0];}return p[slot].options;}
const lexicon=window.CopeakWritingLexicon||{entries:[],variants:[]};
function variantsFor(o){
 const out=[{...o,variantLabel:'元の表現'}];
 for(const [pattern,replacement,label,ja] of lexicon.variants){
  const re=new RegExp(pattern);if(!re.test(o.en))continue;
  const en=o.en.replace(re,replacement);if(!out.some(v=>v.en===en))out.push({...o,en,ja:ja||o.ja,variantLabel:label});
 }
 return out;
}
function selected(p,slot,i,transfer=false,override=null){
 const editing=override?.slot===slot,n=editing?override.index:transfer?0:choices[slot][i],opts=available(p,slot,i,transfer),o=opts[Number.isInteger(n)?n:0]||opts[0];
 const variant=editing?override.variant:transfer?0:rewordings[slot][i];
 const options=variantsFor(o);return options[Number.isInteger(variant)?variant:0]||options[0];
}
function lexMatches(text){
 const normalize=s=>' '+s.toLowerCase().replace(/[^a-z0-9']+/g,' ').trim()+' ';
 const hay=normalize(text);
 return lexicon.entries.filter(e=>e.forms.some(form=>form.endsWith(',')?new RegExp('\\b'+form.slice(0,-1)+'\\s*,','i').test(text):hay.includes(normalize(form))));
}
const vocaOrigin='https://vocadash.pic-speak-story.com';
function bookUrl(query,embedded=false){const url=new URL('/',vocaOrigin);url.searchParams.set('vocasheet','1');if(embedded)url.searchParams.set('embed','1');if(query)url.searchParams.set('q',query);return url.href;}
function vocabularyTerms(text){
 const priority=lexMatches(text).map(e=>e.head);
 const tokens=String(text).match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[];
 const normalized=tokens.map(t=>t.toLowerCase().replace(/’/g,"'")).map(t=>lexicon.entries.find(e=>e.forms.includes(t))?.head||t);
 return [...new Set([...priority,...normalized])];
}
function vocabContent(holder,text,section='',embedded=false){
 holder.replaceChildren();
 if(!embedded){holder.append(node('h3','wc-vocab-title','表現・語彙ノート'),button('wc-native-link wc-voca-launch','▤ VocaDash 見開き単語帳',()=>openVocabText(text,section)));}
 const entries=lexMatches(text);
 if(!entries.length){holder.append(node('p','wc-vocab-note','登録済みのWriting Noteはありません。VocaDashで単語を検索できます。'));return;}
 entries.forEach(e=>{
  const card=node('article','wc-vocab-entry'),heading=node('div','wc-vocab-entry-head');
  heading.append(node('strong','',e.head),node('span','',e.meaning));
  card.append(heading,node('small','wc-vocab-kicker','RELATED EXPRESSIONS'),node('p','wc-vocab-relations',e.alternatives),node('small','wc-vocab-kicker','USAGE & NUANCE'),node('p','wc-vocab-note',e.note));
  if(e.example){const ex=node('div','wc-vocab-example');ex.append(node('small','wc-vocab-kicker','EXAMPLE'),node('p','wc-vocab-example-en',e.example),node('p','wc-vocab-example-ja',e.exampleJa||''));card.append(ex);}
  holder.append(card);
 });
}
let vocaListener=null;
function closeVocab(){if(vocaListener){window.removeEventListener('message',vocaListener);vocaListener=null;}const d=$('wcVocabDialog');if(d?.open)d.close();d?.remove();}
function openVocabText(text,section=''){
 if(!activeLesson()||busy())return;closeVocab();
 const terms=vocabularyTerms(text),entries=lexMatches(text);
 const ignore=new Set(['a','an','the','i','it','is','are','was','were','to','of','in','on','at','and','or','for','that','this','they','we','you','he','she','can','could','should','would','will','may','with','as','be','by']);
 let query=entries[0]?.head||terms.find(t=>!ignore.has(t))||terms[0]||'',ready=false;
 const d=node('dialog','wc-growth-dialog wc-vocab-dialog wc-voca-studio');d.id='wcVocabDialog';d.dataset.section=section;d.setAttribute('aria-labelledby','wcVocaTitle');
 const head=node('header','wc-growth-head wc-voca-head'),heading=node('div','wc-voca-heading');
 heading.append(node('h2','','表現・語彙ライブラリ'),node('small','wc-vocab-kicker','COPEAK × VOCADASH'));heading.children[0].id='wcVocaTitle';
 const tools=node('div','wc-voca-tools'),external=node('a','wc-native-primary','VocaDash ↗');external.href=vocaOrigin+'/';external.target='_blank';external.rel='noopener noreferrer';
 const externalBook=node('a','wc-native-link','単語帳 ↗');externalBook.target='_blank';externalBook.rel='noopener noreferrer';
 tools.append(externalBook,external,button('wc-native-link','閉じる ×',closeVocab));head.append(heading,tools);
 const body=node('div','wc-voca-body'),side=node('aside','wc-voca-side'),main=node('section','wc-voca-main'),divider=node('div','wc-voca-resizer');
 side.id='wcVocaSearchPane';divider.tabIndex=0;divider.setAttribute('role','separator');divider.setAttribute('aria-orientation','vertical');divider.setAttribute('aria-label','検索欄の幅を調整');divider.setAttribute('aria-controls',side.id);
 divider.append(node('span','wc-voca-grip',''));
 let savedWidth=220;try{savedWidth=Number(localStorage.getItem('copeak-voca-pane-width'))||220;}catch(_){}
 function bounds(){return [120,Math.max(120,Math.min(420,body.clientWidth-360))];}
 function resizePane(value,save=false){const [min,max]=bounds();const w=Math.round(Math.max(min,Math.min(max,value)));body.style.setProperty('--wc-search-width',w+'px');divider.setAttribute('aria-valuemin',String(min));divider.setAttribute('aria-valuemax',String(max));divider.setAttribute('aria-valuenow',String(w));if(save){savedWidth=w;try{localStorage.setItem('copeak-voca-pane-width',String(w));}catch(_){}}}
 let drag=null;
 divider.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;e.preventDefault();drag={id:e.pointerId,x:e.clientX,w:side.getBoundingClientRect().width};divider.setPointerCapture(e.pointerId);body.classList.add('wc-voca-resizing');});
 divider.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;resizePane(drag.w+e.clientX-drag.x);});
 function stopDrag(e){if(drag?.id!==e.pointerId)return;drag=null;body.classList.remove('wc-voca-resizing');resizePane(side.getBoundingClientRect().width,true);}
 ['pointerup','pointercancel','lostpointercapture'].forEach(type=>divider.addEventListener(type,stopDrag));
 divider.addEventListener('keydown',e=>{const w=side.getBoundingClientRect().width;let next;if(e.key==='ArrowLeft')next=w-20;else if(e.key==='ArrowRight')next=w+20;else if(e.key==='Home')next=bounds()[0];else if(e.key==='End')next=bounds()[1];else return;e.preventDefault();resizePane(next,true);});
 divider.addEventListener('dblclick',()=>resizePane(220,true));
 const toggle=button('wc-native-link wc-voca-toggle','検索欄を隠す',()=>{const collapsed=body.classList.toggle('wc-voca-collapsed');toggle.textContent=collapsed?'検索欄を表示':'検索欄を隠す';toggle.setAttribute('aria-expanded',String(!collapsed));if(!collapsed)resizePane(savedWidth);});toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-controls',side.id);tools.prepend(toggle);
 const form=node('form','wc-voca-search'),input=node('input');input.type='search';input.maxLength=100;input.placeholder='英単語・日本語を検索';input.value=query;input.setAttribute('aria-label','VocaDashの単語を検索');
 const search=node('button','wc-native-primary','検索');search.type='submit';form.append(input,search);
 const list=node('div','wc-voca-terms'),chips=[];
 const note=node('div','wc-voca-notes');vocabContent(note,text,section,true);
 const status=node('p','wc-voca-status','VocaSheetを読み込んでいます…');
 const frame=node('iframe','wc-voca-frame');frame.title='VocaDash 見開き単語帳';frame.referrerPolicy='strict-origin-when-cross-origin';frame.src=bookUrl(query,true);
 function select(value){query=String(value||'').trim().slice(0,100);input.value=query;externalBook.href=bookUrl(query);chips.forEach(([t,b])=>{b.setAttribute('aria-pressed',String(t===query));});
  if(ready){frame.contentWindow?.postMessage({type:'copeak:vocasheet:search',query},vocaOrigin);status.textContent=query?'検索：'+query:'すべての語彙';}
  else{frame.src=bookUrl(query,true);status.textContent='VocaSheetを読み込んでいます…';}
 }
 form.onsubmit=e=>{e.preventDefault();select(input.value);};
 terms.forEach(t=>{const b=button('wc-voca-chip',t,()=>select(t));b.setAttribute('aria-pressed',String(t===query));chips.push([t,b]);list.append(b);});
 vocaListener=e=>{if(e.origin!==vocaOrigin||e.source!==frame.contentWindow||e.data?.type!=='vocadash:vocasheet:ready')return;ready=true;status.textContent=query?'検索：'+query:'すべての語彙';};window.addEventListener('message',vocaListener);
 frame.addEventListener('load',()=>{if(!ready)status.textContent='単語帳が表示されない場合は、別タブで開いてください。';});
 externalBook.href=bookUrl(query);
 side.append(node('h3','wc-voca-section-title','この文章の単語・表現'),form,list,node('h3','wc-voca-section-title','Writing Notes'),note);
 main.append(status,frame);body.append(side,divider,main);d.append(head,body);d.addEventListener('cancel',e=>{e.preventDefault();closeVocab();});document.body.append(d);d.showModal();resizePane(savedWidth);
}
function openVocab(p,s,i,revealed){openVocabText(textAt(p,s,i,revealed),p.section);}

function segments(p,s,i,revealed,override=null){
 const transfer=s===3, n=s>=2||s===1&&revealed[i], e=transfer||s===2&&revealed[i], seg=[];
 const notice=n?selected(p,'notice',i,transfer,override):null, expand=e?selected(p,'expand',i,transfer,override):null;
 const add=(v,k)=>seg.push({en:v.en,ja:v.ja,newly:s===1&&k==='notice'||s===2&&k==='expand'||transfer&&k!=='base',kind:k});
 if(notice&&p.notice.position==='prefix')add(notice,'notice');
 if(expand&&p.expand.position==='prefix')add(expand,'expand');
 let base=p.base;
 if(notice&&p.notice.role==='summary'){base={...base,en:base.en.replace(/^[A-Z](?=[a-z])|^A(?=\s)/,x=>x.toLowerCase())};}
 add(base,'base');
 if(notice&&p.notice.position==='suffix')add(notice,'notice');
 if(expand&&p.expand.position==='suffix')add(expand,'expand');
 return seg;
}
function textAt(p,s,i,revealed){return segments(p,s,i,revealed).map(x=>x.en).join(' ');}
function translationAt(p,s,i,revealed){return segments(p,s,i,revealed).map(x=>x.ja).join('');}
function invitation(p,s){return roleInfo[slotAt(p,s).role][0];}
function syncJapanese(){
 document.body.classList.toggle('wc-hide-japanese',!showJapanese);
 document.querySelectorAll('.wc-jp-toggle').forEach(b=>{b.textContent=showJapanese?'和訳 ON':'和訳 OFF';b.setAttribute('aria-pressed',String(showJapanese));});
}
function japaneseToggle(){const b=button('wc-native-link wc-jp-toggle',showJapanese?'和訳 ON':'和訳 OFF',()=>{showJapanese=!showJapanese;try{localStorage.setItem(jpKey,showJapanese?'1':'0');}catch(_){}syncJapanese();});b.setAttribute('aria-pressed',String(showJapanese));return b;}
function addJapanese(box,p,s,i,revealed){const ja=translationAt(p,s,i,revealed);if(ja){const line=node('p','wc-paragraph-ja',ja);line.lang='ja';box.append(line);}}

function nativeLesson(m,s,revealed){
 const a=article(m,s);
 return {id:'wc-essay-'+m.id+'-'+s,title:a.title+' · '+names[s],type:'text',eng:a.paragraphs.map((p,i)=>textAt(p,s,i,revealed)).join('\n\n'),jpn:'',lang:'en-US',langName:'English',cefr:m.level,history:[],skipLocalHistory:true,writingCycle:true};
}
function activeLesson(){return active&&typeof currentCustomLesson!=='undefined'&&currentCustomLesson?.writingCycle===true&&currentCustomLesson.id===active.lessonId;}
function busy(){return (typeof isMainRecording!=='undefined'&&isMainRecording)||(typeof recognitionFinishing!=='undefined'&&recognitionFinishing);}
function clearBar(){$('wcNativeBar')?.remove();closeChoice();closeVocab();closeResult();closeSkip();closeFinish();document.body.classList.remove('wc-native-active','wc-await-add');}
function renderBar(){
 $('wcNativeBar')?.remove();if(!activeLesson())return;
 document.body.classList.add('wc-native-active');
 document.body.classList.toggle('wc-await-add',active.pending);
 const {m,stage:s,revealed,pending}=active,a=article(m,s),bar=node('section','wc-native-bar');bar.id='wcNativeBar';
 const top=node('div','wc-native-top');const tools=node('div','wc-top-tools');tools.append(japaneseToggle(),node('span','wc-native-level',m.level+' · '+(s+1)+' / 4'));top.append(node('strong','','Writing Cycle'),tools);
 const stages=node('div','wc-native-stages');names.forEach((n,i)=>{const el=node('span','wc-native-step'+(i<s?' done':i===s?' current':''),(i+1)+' '+n);if(i===s)el.setAttribute('aria-current','step');stages.append(el);});
 bar.append(top,stages);
 if(s===3)bar.append(node('p','wc-native-transfer',m.articles[0].title+' → '+a.title));
 const info=node('div','wc-essay-info wc-compact-info');
 const detail=node('div','wc-essay-detail');
 const total=a.paragraphs.length,done=revealed.filter(Boolean).length;
 if(s===0)detail.append(node('strong','','まず記事全体を読んでみましょう。'));
 else if(s===3)detail.append(node('strong','','別のテーマで同じ表現を確認し、全文を読んでみましょう。'));
 else detail.append(node('strong','',pending?'各段落のボタンで追加表現を確認しましょう。':'すべての表現を確認しました。全文を読んでみましょう。'));
 detail.append(node('p','wc-native-caption',(s===1||s===2?done+' / '+total+' 段落確認 · ':'')+(s===0?'主張の流れをつかむ':m.pattern)+' · Accuracy '+PASS+'%以上'));
 info.append(detail);
 const actions=node('div','wc-essay-secondary');
 if(pending)actions.append(button('wc-native-link wc-add-all','未選択にモデルを追加',()=>revealParagraphs()));
 else {
  if(s>0)actions.append(button('wc-native-link','↻ 追加表現を再表示',()=>{if(!busy()){animatedIndices=new Set(revealed.map((v,i)=>v?i:-1).filter(i=>i>=0));renderTargetText();animatedIndices.clear();}}));
  actions.append(button('wc-native-link wc-skip','音読をスキップ',requestSkip));
 }
 if(skipQuiet)actions.append(button('wc-skip-reset','スキップ確認を再表示',()=>{skipQuiet=false;try{localStorage.removeItem(skipKey);}catch(_){}renderBar();}));
 info.append(actions);
 bar.append(info);
 $('learningTabs')?.after(bar);syncJapanese();
}
function revealParagraphs(index,option,variant=0){
 if(!activeLesson()||busy()||![1,2].includes(active.stage))return;
 const indices=active.revealed.map((v,i)=>(index===undefined?!v:index===i)?i:-1).filter(i=>i>=0);
 if(!indices.length)return;
 if(window.speechSynthesis?.speaking||window.speechSynthesis?.pending)window.speechSynthesis.cancel();
 const slot=active.stage===1?'notice':'expand';
 indices.forEach(i=>{choices[slot][i]=index===undefined?0:option;rewordings[slot][i]=index===undefined?0:variant;active.revealed[i]=true;});
 active.pending=active.revealed.some(v=>!v);
 currentCustomLesson.eng=nativeLesson(active.m,active.stage,active.revealed).eng;
 if(typeof buildMultilingualTargetTextArray==='function'&&typeof targetTextArray!=='undefined')targetTextArray=buildMultilingualTargetTextArray(currentCustomLesson);
 animatedIndices=new Set(indices);
 renderTargetText();renderBar();decorateFullscreen();animatedIndices.clear();
}
function closeChoice(){const d=$('wcChoiceDialog');if(d?.open)d.close();d?.remove();}
function chooseParagraph(i){
 if(!activeLesson()||busy()||![1,2].includes(active.stage))return;
 closeChoice();
 const s=active.stage,p=article(active.m,s).paragraphs[i],key=s===1?'notice':'expand',slot=slotAt(p,s),info=roleInfo[slot.role],opts=available(p,key,i);
 const d=node('dialog','wc-growth-dialog wc-choice-dialog wc-choice-studio');d.id='wcChoiceDialog';d.dataset.section=p.section;d.setAttribute('aria-labelledby','wcChoiceTitle');
 const head=node('header','wc-growth-head wc-choice-head'),h=node('div','wc-choice-heading');h.append(node('small','',p.section.toUpperCase()+'  /  '+info[1]),node('h2','',info[0]),node('p','',info[2]));h.children[1].id='wcChoiceTitle';head.append(h,node('span','wc-choice-level',active.m.level));
 const body=node('div','wc-growth-content wc-choice-workspace'),left=node('section','wc-choice-options-pane'),right=node('section','wc-choice-preview-pane');
 const title=node('div','wc-choice-pane-title');title.append(node('strong','','Choose your expression'),node('small','',opts.length+' 件の候補'));left.append(title);
 if(slot.role==='example')left.append(node('p','wc-choice-note','選んだ理由に対応する具体例だけを表示しています。事例は学習用の想定例です。'));
 const list=node('div','wc-choice-list'),preview=node('div','wc-choice-live'),state=node('p','wc-choice-status','候補を選ぶと、ここに追加後の段落が表示されます。');
 const cards=[];let picked=active.revealed[i]?(choices[key][i]??0):-1,pickedVariant=active.revealed[i]?(rewordings[key][i]??0):0;
 const variantsBox=node('div','wc-variant-box'),vocabBox=node('section','wc-vocab-box');
 const foot=node('footer','wc-growth-actions wc-choice-footer'),cancel=button('wc-native-link','キャンセル',closeChoice),apply=button('wc-native-primary','この表現を使う →',()=>{if(picked<0)return;const k=picked,v=pickedVariant;closeChoice();revealParagraphs(i,k,v);});apply.disabled=true;
 const explanation=node('div','wc-choice-focus wc-option-explanation');
 explanation.hidden=true;
 function draw(){
  preview.replaceChildren();
  const flags=active.revealed.slice();if(picked>=0)flags[i]=true;
  const chunks=segments(p,s,i,flags,picked>=0?{slot:key,index:picked,variant:pickedVariant}:null);
  const en=node('p','wc-choice-preview-en'),ja=node('p','wc-choice-preview-ja');
  chunks.forEach((chunk,k)=>{if(k)en.append(document.createTextNode(' '));if(picked>=0&&chunk.kind===key)en.append(node('mark','',chunk.en));else en.append(document.createTextNode(chunk.en));});
  ja.textContent=chunks.map(x=>x.ja).join('');preview.append(en,ja);
  state.textContent=picked<0?'候補を選ぶと、ここに追加後の段落が表示されます。':'追加部分を黄色で表示しています。文のつながりを確認しましょう。';
  cards.forEach((b,k)=>{b.setAttribute('aria-pressed',String(k===picked));b.classList.toggle('is-selected',k===picked);});apply.disabled=picked<0;
  variantsBox.replaceChildren();
  const variants=picked>=0?variantsFor(opts[picked]):[];
  variantsBox.hidden=variants.length<=1;
  if(variants.length>1){
   variantsBox.append(node('h3','wc-vocab-title','文脈に合う言い換え'));
   variants.forEach((v,i)=>{const b=button('wc-variant-option'+(i===pickedVariant?' is-selected':''),'',()=>{pickedVariant=i;draw();});b.setAttribute('aria-pressed',String(i===pickedVariant));b.append(node('strong','',v.en),node('small','',v.variantLabel));variantsBox.append(b);});
  }
  explanation.replaceChildren();
  explanation.hidden=picked<0;
  if(picked>=0){
   const chosen=variants[pickedVariant]||opts[picked];
   const role=slot.role;
   const guide=role==='hook'?(chosen.en.endsWith('?')?'疑問文のHook：読み手に考えさせて論題に導入します。次の主張文で自分の立場を明確にします。':'事実・背景を示すHook：論題の身近さや重要性を伝え、主張へつなげます。'):
    role==='background'?'背景・論点：なぜこのテーマを考える必要があるのかを補い、主張への流れを明確にします。':
    role==='reason'?'理由：この段落のTopic sentenceを支える説明です。続くEXPANDでは、この理由に合う具体例だけが候補になります。':
    role==='example'?'具体例：選択済みの理由を、行動・場面・比較などで具体化します。想定例は統計的な事実の証明とは区別します。':
    role==='summary'?'結論の接続表現：帰結（Therefore / Thus）と要約（In summary / In conclusion）の違いに注意します。前の論点を踏まえて主張をまとめます。':
    '提案：主張と理由を踏まえ、誰が何をすべきかを具体的に示します。新しい論点を突然加えないようにします。';
   explanation.append(node('strong','','この表現の働き'),node('p','',guide));
   if(chosen.variantLabel&&chosen.variantLabel!=='元の表現')explanation.append(node('p','',chosen.variantLabel));
  }
  vocabContent(vocabBox,chunks.map(x=>x.en).join(' '),p.section);
 }
 opts.forEach((o,k)=>{const b=button('wc-choice-option','',()=>{picked=k;pickedVariant=0;draw();});b.setAttribute('aria-pressed','false');const copy=node('span','wc-choice-copy');if(o.label)copy.append(node('span','wc-choice-type',o.label));copy.append(node('strong','',o.en),node('small','',o.ja));b.append(node('span','wc-choice-num',String(k+1).padStart(2,'0')),copy,node('span','wc-choice-indicator','✓'));cards.push(b);list.append(b);});
 left.append(list);
 const previewTitle=node('div','wc-choice-pane-title');previewTitle.append(node('strong','','Paragraph preview'),node('small','',p.section));
 right.append(previewTitle,preview,state);
 const focus=node('div','wc-choice-focus');focus.append(node('strong','','Writing focus'),node('p','',slot.role==='example'?'具体例は直前の理由を具体化するものです。':info[2]));right.append(focus,explanation,variantsBox,vocabBox);
 body.append(left,right);foot.append(cancel,apply);
 d.addEventListener('cancel',e=>{e.preventDefault();closeChoice();});d.append(head,body,foot);document.body.append(d);draw();d.showModal();
}
function paragraphAction(box,p,s,i,revealed){
 const controls=node('div','wc-paragraph-actions');
 if(s===1||s===2){if(revealed[i])controls.append(button('wc-native-link wc-paragraph-reselect','✓ 選択済み · 変更する',()=>chooseParagraph(i)));
 else controls.append(button('wc-native-primary wc-paragraph-add','＋ '+invitation(p,s),()=>chooseParagraph(i)));}
 controls.append(button('wc-native-link wc-paragraph-vocab','表現・語彙',()=>openVocab(p,s,i,revealed)));
 box.append(controls);
}
function paragraphBox(p,i){const box=node('section','wc-native-paragraph');box.dataset.paragraph=String(i+1);box.dataset.section=p.section;return box;}
function decorate(container){
 if(!activeLesson()||!container)return;
 const {m,stage:s,revealed}=active,ps=article(m,s).paragraphs,list=[...container.querySelectorAll('.pace-word')];
 const expected=ps.flatMap((p,i)=>words(textAt(p,s,i,revealed)));
 if(list.length!==expected.length||list.some((w,i)=>w.textContent!==expected[i]))return;
 const frag=document.createDocumentFragment();let offset=0;
 ps.forEach((p,i)=>{
  const box=paragraphBox(p,i);const content=node('div','wc-paragraph-content'),english=node('div','wc-paragraph-en');english.lang='en';content.append(english);box.append(content);
  const chunks=segments(p,s,i,revealed);
  chunks.forEach((chunk,k)=>{
   if(k)english.append(document.createTextNode(' '));
   const mark=chunk.newly?node('span','wc-essay-added'+(animatedIndices.has(i)?' wc-essay-reveal':'')):null;
   if(mark)english.append(mark);
   const dest=mark||english;
   words(chunk.en).forEach((_,j)=>{if(j)dest.append(document.createTextNode(' '));const w=list[offset++];w.classList.remove('wc-native-added');dest.append(w);});
  });
  addJapanese(content,p,s,i,revealed);paragraphAction(box,p,s,i,revealed);frag.append(box);
 });
 container.replaceChildren(frag);container.classList.add('wc-native-text');
}
function decorateFullscreen(){
 if(!activeLesson())return;
 const overlay=$('fullscreenPreviewOverlay'),container=$('fsEngContainer');if(!overlay||!container)return;
 const {m,stage:s,revealed}=active,ps=article(m,s).paragraphs;
 const frag=document.createDocumentFragment();
 ps.forEach((p,i)=>{
  const box=paragraphBox(p,i);
  const content=node('div','wc-paragraph-content'),english=node('div','wc-paragraph-en');english.lang='en';
  segments(p,s,i,revealed).forEach((chunk,k)=>{
   if(k)english.append(document.createTextNode(' '));
   if(chunk.newly)english.append(node('span','wc-essay-added'+(animatedIndices.has(i)?' wc-essay-reveal':''),chunk.en));
   else english.append(document.createTextNode(chunk.en));
  });
  content.append(english);box.append(content);
  if(typeof enableFullscreenTapPronunciation==='function')enableFullscreenTapPronunciation(english);
  addJapanese(content,p,s,i,revealed);paragraphAction(box,p,s,i,revealed);frag.append(box);
 });
 container.replaceChildren(frag);container.classList.add('wc-native-text');
 overlay.classList.add('wc-fullscreen-preview');
 const header=$('fsTitleDisplay');if(header&&!$('wcFsJpToggle')){const toggle=japaneseToggle();toggle.id='wcFsJpToggle';header.after(toggle);}
 $('wcFsActions')?.remove();
 if(s===1||s===2){
  const actions=node('div','wc-fs-actions');actions.id='wcFsActions';
  actions.append(node('span','wc-native-caption',revealed.filter(Boolean).length+' / '+ps.length+' 段落確認'));
  if(active.pending)actions.append(button('wc-native-link','未選択にモデルを追加',()=>revealParagraphs()));
  else actions.append(button('wc-native-primary','音読画面へ →',()=>{if(typeof closeFullscreenPreview==='function')closeFullscreenPreview();}));
  overlay.append(actions);
 }
 syncJapanese();
}
function closeResult(){
 const d=$('wcScoreDialog'),board=$('resultScoreBoard');if(d?.open)d.close();
 if(resultHome&&board){resultHome.parent.insertBefore(board,resultHome.next?.parentNode===resultHome.parent?resultHome.next:null);board.style.display='none';resultHome=null;}
 d?.remove();
}
function closeSkip(){const d=$('wcSkipDialog');if(d?.open)d.close();d?.remove();}
function closeEssaySave(){const d=$('wcEssaySaveDialog');if(d?.open)d.close();d?.remove();}
function closeFinish(){closeEssaySave();const d=$('wcFinishDialog');if(d?.open)d.close();d?.remove();}
function requestSkip(){
 if(!activeLesson()||busy()||active.pending)return;
 if(skipQuiet){advance(true);return;}
 closeSkip();const d=node('dialog','wc-growth-dialog wc-skip-dialog');d.id='wcSkipDialog';d.setAttribute('aria-labelledby','wcSkipTitle');
 const head=node('header','wc-growth-head'),t=node('div');t.append(node('small','','WRITING CYCLE'),node('h2','','音読をスキップしますか？'));t.lastChild.id='wcSkipTitle';head.append(t);
 const body=node('div','wc-growth-content');body.append(node('p','wc-growth-description','この音読は未達成として記録し、次の学習へ進みます。'));
 const label=node('label','wc-skip-option'),check=node('input');check.type='checkbox';label.append(check,node('span','','次回からこの確認を表示しない'));body.append(label);
 const foot=node('footer','wc-growth-actions');
 foot.append(button('wc-native-primary','スキップして次へ',()=>{if(check.checked){skipQuiet=true;try{localStorage.setItem(skipKey,'1');}catch(_){}}closeSkip();advance(true);}),button('wc-native-link','キャンセル',closeSkip));
 d.addEventListener('cancel',e=>{e.preventDefault();closeSkip();});d.append(head,body,foot);document.body.append(d);d.showModal();
}
function advance(skip){
 if(!activeLesson()||busy()||active.pending)return;
 if(skip)skipped++;scores[active.stage]=skip?null:active.lastAccuracy;
 const {m,stage:s}=active;closeSkip();closeResult();
 if(s<3){openStage(m,s+1);return;}
 if(!skipped){completed.add(m.id);try{localStorage.setItem(key,JSON.stringify([...completed]));window.CopeakPersonalDrive?.changed?.();}catch(_){}}
 finish(m);
}
function result(){
 if(!activeLesson()||active.pending)return;
 closeResult();const board=$('resultScoreBoard'),acc=parseFloat($('bigAccValue')?.textContent||'');if(!board||!Number.isFinite(acc))return;
 active.lastAccuracy=acc;board.style.display='flex';const pass=acc>=PASS,d=node('dialog','wc-growth-dialog wc-score-dialog');d.id='wcScoreDialog';d.setAttribute('aria-labelledby','wcScoreTitle');
 const head=node('header','wc-growth-head'),t=node('div');t.append(node('small','',names[active.stage]+' · FULL ARTICLE'),node('h2','',pass?'Reading Clear!':'もう一度音読してみよう'));t.lastChild.id='wcScoreTitle';head.append(t);
 const content=node('div','wc-growth-content');content.append(node('p','wc-growth-description',pass?'Accuracy 80%以上を達成しました。':'Accuracy 80%以上でクリアです。'));
 resultHome={parent:board.parentNode,next:board.nextSibling};content.append(board);
 const foot=node('footer','wc-growth-actions'),retry=button(pass?'wc-native-link':'wc-native-primary','もう一度音読する',()=>{closeResult();if(typeof resetLearningState==='function')resetLearningState();});
 const next=button('wc-native-primary',active.stage===3?'サイクルを完了 →':'次のステージ →',()=>advance(false));
 if(pass)foot.append(next,retry);else foot.append(retry,button('wc-native-link wc-skip','スキップして次へ',requestSkip));
 d.addEventListener('cancel',e=>{e.preventDefault();retry.click();});d.append(head,content,foot);$('learningScreen').append(d);d.showModal();
}
function openStage(m,s){
 closeChoice();closeVocab();closeResult();closeSkip();closeFinish();
 if(s===0){choices={notice:[],expand:[]};rewordings={notice:[],expand:[]};scores=[];}
 const revealed=article(m,s).paragraphs.map(()=>s===3),pending=s===1||s===2;
 const lesson=nativeLesson(m,s,revealed);active={m,stage:s,revealed,pending,lessonId:lesson.id};animatedIndices.clear();
 if(typeof startCustomLesson!=='function'){active=null;return;}
 try{startCustomLesson(lesson);renderBar();decorate($('engContainer'));}catch(e){console.error('[Copeak Writing Cycle] Could not open lesson',e);active=null;clearBar();if(typeof showMsg==='function')showMsg('教材を開始できません。通常タブで開くか、ページを再読み込みしてください。');}
}
const markers=[
 ['This is because','理由を説明する'],['For example,','具体例を示す'],['For instance,','具体例を示す'],['First,','第一の論点'],['Second,','第二の論点'],['Finally,','最後の論点'],['To begin with,','最初の論点'],['Furthermore,','論点を追加する'],['Admittedly,','譲歩を示す'],['but','対照・反論'],['rather than','対比・選択'],['In conclusion,','結論を示す'],['To sum up,','要点をまとめる'],['So,','結論・結果'],['Therefore,','論理的な帰結'],['Thus,','論理的な帰結'],['In summary,','要点をまとめる'],['To conclude,','結論を示す'],['In short,','要点をまとめる']
];
const phrases=[
 ['at their own pace','自分のペースで'],['in advance','前もって'],['take both health and safety into account','健康と安全の両方を考慮する'],['take into account','考慮する'],['on the way','途中で'],['rather than','～ではなく'],['at home','自宅で'],['make a difference','違いを生む'],['for its own sake','それ自体を目的として'],['dependence on cars','車への依存'],['informed choices','情報に基づく選択'],['critical thinking','批判的思考'],['as well as','～に加えて'],['instead of','～の代わりに'],['rely solely on','～だけに頼る'],['play a useful role','有用な役割を果たす'],['in the same way','同じ方法で'],['throughout life','生涯にわたって'],['in a hurry','急いで'],['get ready','準備する'],['stay active','元気に活動する'],['stay hydrated','水分を保つ'],['feel ready for','～の準備ができていると感じる'],['every day','毎日'],['during the day','日中'],['daily routine','日課'],['for the week','一週間分'],['work together','協力する'],['make sure','確実にする'],['have a chance to','～する機会がある'],['when needed','必要なとき'],['after class','授業後'],['in seconds','数秒で'],['take notes','メモを取る'],['make it easier to','～しやすくする'],['distinguish needs from wants','必要なものと欲しいものを区別する'],['plan ahead','事前に計画する']
];
function matches(text,term){return (' '+text.toLowerCase().replace(/[.,!?;:]/g,' ')+' ').includes(' '+term.toLowerCase().replace(/[.,!?;:]/g,'').trim()+' ');}
function reviewPage(m,body,page){
 body.replaceChildren();
 const a=m.articles[0],b=m.articles[1],flags=a.paragraphs.map(()=>true),other=b.paragraphs.map(()=>true);
 const allA=a.paragraphs.map((p,i)=>textAt(p,2,i,flags)).join('\n\n'),allB=b.paragraphs.map((p,i)=>textAt(p,3,i,other)).join('\n\n'),combined=allA+'\n'+allB;
 const heading=(t,sub)=>{const e=node('section','wc-review-heading');e.append(node('h3','',t),node('p','wc-native-caption',sub));body.append(e);};
 const grid=node('div','wc-review-grid');
 if(page===0){
  heading('Essay Structure','主張 → 支持する理由・具体例 → 結論');
  const outline=node('section','wc-review-panel');outline.append(node('h4','','文章の構成'));
  a.paragraphs.forEach(p=>{const line=node('div','wc-review-outline');line.append(node('strong','',p.section),node('span','',p.section==='Introduction'?'Hook・背景・Thesis（主張）':p.section==='Conclusion'?'主張の再提示と提案':'Topic sentence・理由・具体例'));outline.append(line);});
  const tips=node('section','wc-review-panel');tips.append(node('h4','','Writing Tips'),node('p','','Hook：読み手を引き込む問いかけや背景。Thesis：文章全体で伝えたい主張。Topic sentence：各Bodyの中心となる文。'),node('p','','具体例は理由と対応させる。Conclusionでは新しい論点を持ち込まず、主張を言い換えて締めくくる。'),node('p','','ディスコースマーカーは文を長くするためではなく、理由・順序・対照などの関係を読み手に示すために使う。'));
  grid.append(outline,tips);body.append(grid);
  const marks=node('section','wc-review-panel');marks.append(node('h4','','Reading Results'));const scoreGrid=node('div','wc-review-scores');names.forEach((n,i)=>{const cell=node('div');cell.append(node('small','',n),node('strong','',scores[i]==null?'Skip':scores[i]+'%'));scoreGrid.append(cell);});marks.append(scoreGrid);body.append(marks);
 }else if(page===1||page===2){
  const transfer=page===2,art=transfer?b:a;heading(art.title,transfer?'応用記事・完成版':'自分で選んだ表現を含む完成版');
  art.paragraphs.forEach((p,i)=>{const box=node('section','wc-review-essay');box.dataset.section=p.section;box.append(node('h4','',p.section));const en=node('p','wc-review-english');segments(p,transfer?3:2,i,transfer?other:flags).forEach((chunk,k)=>{if(k)en.append(document.createTextNode(' '));if(chunk.kind!=='base')en.append(node('mark','',chunk.en));else en.append(document.createTextNode(chunk.en));});box.append(en,node('p','wc-review-ja',translationAt(p,transfer?3:2,i,transfer?other:flags)));body.append(box);});
 }else{
  heading('Writing Toolbox','今回の2記事に実際に登場した表現');
  const dm=node('section','wc-review-panel');dm.append(node('h4','','Discourse Markers'));
  markers.filter(([t])=>matches(combined,t)).forEach(([t,j])=>{const line=node('div','wc-review-expression');line.append(node('strong','',t),node('span','',j));dm.append(line);});
  const vocab=node('section','wc-review-panel');vocab.append(node('h4','','Useful Expressions'));
  const used=phrases.filter(([t])=>matches(combined,t));used.forEach(([t,j])=>{const line=node('div','wc-review-expression');line.append(node('strong','',t),node('span','',j));vocab.append(line);});
  if(!used.length)vocab.append(node('p','','次の欄で選んだ表現を振り返りましょう。'));
  grid.append(dm,vocab);body.append(grid);const notes=node('section','wc-review-panel wc-vocab-box');vocabContent(notes,combined);body.append(notes);
  const selections=node('section','wc-review-panel');selections.append(node('h4','','Your Choices · 選んだ表現'));
  a.paragraphs.forEach((p,i)=>{['notice','expand'].forEach(k=>{const o=selected(p,k,i);const row=node('div','wc-review-expression');row.append(node('strong','',p.section+' · '+roleInfo[p[k].role][1]),node('span','',o.en+' — '+o.ja));selections.append(row);});});body.append(selections);
 }
}

/* Store the chosen, fully expanded text as a normal personal-library lesson.
   Offsets match the exact UTF-16 text used by native Focus Mode. */
function essaySnapshot(m,transfer){
 const s=transfer?3:2,a=article(m,s),flags=a.paragraphs.map(()=>true),paragraphs=[],focusRanges=[];
 let eng='';
 a.paragraphs.forEach((p,i)=>{
  if(i)eng+='\n\n';
  const start=eng.length;
  segments(p,s,i,flags).forEach((chunk,k)=>{
   if(k)eng+=' ';
   const from=eng.length;eng+=chunk.en;
   if(chunk.kind!=='base'&&eng.length>from)focusRanges.push([from,eng.length,-1,0,0]);
  });
  paragraphs.push({section:p.section,start,end:eng.length,text:eng.slice(start),ja:translationAt(p,s,i,flags)});
 });
 return {title:a.title,eng,jpn:paragraphs.map(p=>p.ja).join('\n\n'),focusRanges,writingEssay:{version:1,sourceId:m.id,article:transfer?'transfer':'completed',paragraphs},cefr:m.level};
}
function personalFolders(){
 return (typeof getLibraryFolders==='function'?getLibraryFolders():[]).filter(f=>f&&f.id!=null&&!f.system&&!String(f.id).startsWith('__'));
}
function saveEssayLesson(snapshot,title,folderId){
 return new Promise((resolve,reject)=>{
  try{
   if(typeof db==='undefined'||!db)throw Error('教材の保存領域が利用できません。');
   const tx=db.transaction(['CustomLessons'],'readwrite'),store=tx.objectStore('CustomLessons');
   const lesson={...snapshot,title,folderId:folderId||null,type:'standard',lang:'en-US',langName:'English',history:[],createdAt:Date.now(),dialogue:[],audioBlob:null,thumbnail:null,memoImage:null,formUrl:null,scoreExclusions:[]};
   const request=store.add(lesson);
   tx.oncomplete=()=>{window.CopeakPersonalDrive?.changed?.();resolve({...lesson,id:request.result})};
   tx.onerror=tx.onabort=()=>reject(tx.error||request.error||Error('教材を保存できませんでした。'));
  }catch(e){reject(e);}
 });
}
function openEssaySave(m,transfer){
 closeEssaySave();const snapshot=essaySnapshot(m,transfer),d=node('dialog','wc-growth-dialog wc-essay-save-dialog');d.id='wcEssaySaveDialog';d.setAttribute('aria-labelledby','wcEssaySaveTitle');
 const head=node('header','wc-growth-head'),h=node('h2','','音読教材として登録');h.id='wcEssaySaveTitle';head.append(h);
 const form=node('form','wc-essay-save-form'),body=node('div','wc-growth-content');
 const nameLabel=node('label','wc-save-label','教材名'),title=node('input');title.type='text';title.required=true;title.maxLength=120;title.value=snapshot.title;nameLabel.append(title);
 const folderLabel=node('label','wc-save-label','保存先フォルダ'),folder=node('select');const add=(value,label)=>{const o=node('option','',label);o.value=value;folder.append(o);};
 add('','フォルダ未設定（自分の教材）');personalFolders().forEach(f=>add(String(f.id),f.name));folderLabel.append(folder);
 const warning=node('p','wc-save-warning','保存先はこのブラウザの教材ライブラリです。Safariのプライベートブラウズなどでは保存が一時的になり、閉じると教材が消える場合があります。通常のブラウザタブで登録してください。');
 const status=node('p','wc-save-status','');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 body.append(node('p','wc-native-caption',(transfer?'応用エッセイ':'完成エッセイ')+' · '+snapshot.writingEssay.paragraphs.length+'段落 · 黄色の追加表現も保存'),nameLabel,folderLabel,warning,status);
 const foot=node('footer','wc-growth-actions wc-save-actions'),cancel=button('wc-native-link','キャンセル',closeEssaySave),save=node('button','wc-native-primary','教材を登録する');save.type='submit';foot.append(cancel,save);form.append(body,foot);d.append(head,form);
 let saving=false;
 d.addEventListener('cancel',e=>{e.preventDefault();if(!saving)closeEssaySave();});
 form.onsubmit=async e=>{
  e.preventDefault();if(saving)return;
  const name=title.value.trim(),dest=folder.value;if(!name){status.textContent='教材名を入力してください。';title.focus();return;}
  if(dest&&!personalFolders().some(f=>String(f.id)===dest)){status.textContent='保存先のフォルダが見つかりません。開き直して選択してください。';return;}
  saving=true;save.disabled=cancel.disabled=title.disabled=folder.disabled=true;status.textContent='教材を保存中…';
  try{
   const lesson=await saveEssayLesson(snapshot,name,dest);
   status.textContent='登録しました。教材フォルダからいつでも音読できます（通常タブでの保存を推奨）。';
   save.remove();cancel.textContent='レビューに戻る';cancel.disabled=false;
   foot.append(button('wc-native-primary','登録した教材を音読する →',()=>{closeEssaySave();closeFinish();startCustomLesson(lesson);}));
   try{if(typeof loadSavedLessons==='function')loadSavedLessons();window.CopeakReaderV2?.refresh();}catch(err){console.warn('[Writing Cycle] library refresh',err);}
  }catch(err){status.textContent='登録できませんでした。通常のブラウザタブ・空き容量を確認して、もう一度お試しください。';console.warn('[Writing Cycle] essay save',err);save.disabled=cancel.disabled=title.disabled=folder.disabled=false;}
  finally{saving=false;}
 };
 document.body.append(d);d.showModal();
}
/* Only decorate saved essays whose original text still matches the stored structure.
   Preserve native word nodes and scoring; edited text falls back to the normal reader. */
function savedParagraphs(lesson){
 const ps=lesson?.writingEssay?.version===1&&lesson.writingEssay.paragraphs,eng=lesson?.eng;
 if(!Array.isArray(ps)||!ps.length||typeof eng!=='string')return null;
 let cursor=0;
 for(const [i,p] of ps.entries()){
  if(!p||!['Introduction','Body','Body 1','Body 2','Body 3','Conclusion'].includes(p.section)||!Number.isInteger(p.start)||!Number.isInteger(p.end)||p.start!==cursor||p.end<=p.start||p.end>eng.length||p.text!==eng.slice(p.start,p.end))return null;
  cursor=p.end;if(i<ps.length-1){if(eng.slice(cursor,cursor+2)!=='\n\n')return null;cursor+=2;}
 }
 if(cursor!==eng.length||eng.split('\n\n').length!==ps.length)return null;
 return ps;
}
/* Join adjacent yellow additions across whitespace, as in the Writing Cycle reader.
   Keep other Focus Mode colors/flags separate and preserve the original word nodes. */
function savedYellowRanges(lesson){
 const text=lesson.eng,ranges=window.CopeakFocus?.clean(lesson.focusRanges,text)||[],out=[];
 for(const r of ranges){
  if(r[2]!==-1||r[3]!==0||r[4]!==0)continue;
  const last=out[out.length-1];
  if(last&&last[1]<=r[0]&&/^\s*$/.test(text.slice(last[1],r[0])))last[1]=r[1];
  else out.push([r[0],r[1]]);
 }
 return out;
}
function appendSavedHighlightGroups(english,children,p,lesson){
 const compactAt=n=>lesson.eng.slice(p.start,n).replace(/\s/g,'').length;
 const ranges=savedYellowRanges(lesson).filter(([a,b])=>a<p.end&&b>p.start)
  .map(([a,b])=>[compactAt(Math.max(p.start,a)),compactAt(Math.min(p.end,b))]);
 let pos=0,mark=null,gaps=[];
 for(const child of children){
  const value=(child.textContent||'').replace(/\s/g,'');
  if(child.nodeName==='BR'||!value){
   gaps.push(child.nodeName==='BR'?document.createTextNode(' '):child);
   continue;
  }
  const end=pos+value.length;
  const yellow=ranges.some(([a,b])=>a<=pos&&end<=b)&&!child.querySelector?.('.text-transparent');
  // Include the space between highlighted words; never include a gap before or after a range.
  if(yellow&&mark){mark.append(...gaps,child);}
  else{
   english.append(...gaps);
   mark=yellow?node('span','wc-essay-added'):null;
   if(mark){english.append(mark);mark.append(child);}
   else english.append(child);
  }
  gaps=[];pos=end;
 }
 english.append(...gaps);
}
function decorateSaved(container,lesson){
 if(!container)return;
 container.classList.remove('wc-saved-essay-text');
 const ps=savedParagraphs(lesson);if(!ps)return;
 const targets=ps.map(p=>lesson.eng.slice(p.start,p.end).replace(/\s/g,'')),groups=ps.map(()=>[]);let idx=0,pos=0;
 // Native memo mode has punctuation outside word spans; retain those text nodes too.
 for(const child of [...container.childNodes]){
  if(child.nodeName==='BR'||!(child.textContent||'').trim()){if(pos>0&&idx<groups.length)groups[idx].push(child);continue;}
  const token=child.textContent.replace(/\s/g,'');
  if(pos===targets[idx]?.length){idx++;pos=0;}
  if(!targets[idx]||targets[idx].slice(pos,pos+token.length)!==token)return;
  groups[idx].push(child);pos+=token.length;
 }
 if(idx!==ps.length-1||pos!==targets[idx].length)return;
 const frag=document.createDocumentFragment();
 ps.forEach((p,i)=>{
  const box=paragraphBox(p,i),english=node('div','wc-saved-english');english.lang='en';
  appendSavedHighlightGroups(english,groups[i],p,lesson);
  box.append(english);frag.append(box);
 });
 container.replaceChildren(frag);container.classList.add('wc-saved-essay-text');
}
function decorateSavedFullscreen(lesson){
 const ps=savedParagraphs(lesson),container=$('fsEngContainer');if(!ps||!container)return;
 const focus=[...savedYellowRanges(lesson).map(([a,b])=>[a,b,-1,0,0]),...(window.CopeakFocus?.clean(lesson.focusRanges,lesson.eng)||[]).filter(r=>r[3]===0&&(r[2]!==-1||r[4]!==0))].sort((a,b)=>a[0]-b[0]),frag=document.createDocumentFragment();
 ps.forEach((p,i)=>{
  const box=paragraphBox(p,i),english=node('div','wc-saved-english');english.lang='en';let at=p.start;
  focus.filter(r=>r[3]===0&&r[0]<p.end&&r[1]>p.start).forEach(r=>{const a=Math.max(at,r[0]),b=Math.min(p.end,r[1]);if(a>at)english.append(document.createTextNode(lesson.eng.slice(at,a)));if(b>a){english.append(node('span','wc-essay-added',lesson.eng.slice(a,b)));at=b;}});
  if(at<p.end)english.append(document.createTextNode(lesson.eng.slice(at,p.end)));
  if(typeof enableFullscreenTapPronunciation==='function')enableFullscreenTapPronunciation(english);
  box.append(english);frag.append(box);
 });
 container.replaceChildren(frag);container.classList.add('wc-saved-essay-text');
}

function finish(m){
 closeFinish();const d=node('dialog','wc-growth-dialog wc-review-dialog');d.id='wcFinishDialog';d.setAttribute('aria-labelledby','wcFinishTitle');
 const head=node('header','wc-growth-head wc-review-head'),h=node('div','wc-review-headline');h.append(node('h2','','Writing Cycle Review'),node('span','wc-review-status',skipped?'Cycle Finished! · Skip '+skipped:'Cycle Clear! · 80%+'));h.children[0].id='wcFinishTitle';const tools=node('div','wc-review-head-tools');tools.append(japaneseToggle(),node('span','wc-review-level',m.level));head.append(h,tools);
 const nav=node('nav','wc-review-tabs'),body=node('div','wc-growth-content wc-review-body');let page=1;
 const save=button('wc-native-primary wc-review-save','＋ 音読教材として登録',()=>openEssaySave(m,page===2));
 const labels=['構成・ポイント','完成エッセイ','応用エッセイ','表現集'];
 function show(i){page=i;nav.replaceChildren(...labels.map((t,k)=>{const b=button('wc-native-link'+(i===k?' selected':''),t,()=>show(k));b.setAttribute('aria-pressed',String(i===k));return b;}));reviewPage(m,body,i);save.hidden=i!==1&&i!==2;body.scrollTop=0;}
 const foot=node('footer','wc-growth-actions wc-review-footer');foot.append(save,button('wc-native-link','教材フォルダへ戻る',()=>{closeFinish();backToHome();}),button('wc-native-primary','次の教材へ →',()=>{skipped=0;openStage(data[(data.indexOf(m)+1)%data.length],0);}));
 d.addEventListener('cancel',e=>{e.preventDefault();closeFinish();backToHome();});d.append(head,nav,body,foot);document.body.append(d);show(1);syncJapanese();d.showModal();
}
if(typeof renderTargetText==='function'){const original=renderTargetText;renderTargetText=function(){const r=original.apply(this,arguments);const el=$('engContainer');if(activeLesson()){el?.classList.remove('wc-saved-essay-text');decorate(el);}else{el?.classList.remove('wc-native-text');decorateSaved(el,typeof currentCustomLesson==='undefined'?null:currentCustomLesson);}return r;};}
if(typeof openFullscreenPreview==='function'){const original=openFullscreenPreview;openFullscreenPreview=function(){const r=original.apply(this,arguments);if(activeLesson())decorateFullscreen();else if(typeof currentCustomLesson!=='undefined')decorateSavedFullscreen(currentCustomLesson);return r;};}
if(typeof toggleRecording==='function'){const original=toggleRecording;toggleRecording=function(){if(activeLesson()&&active.pending)return;return original.apply(this,arguments);};}
if(typeof showResultState==='function'){const original=showResultState;showResultState=function(){const canceled=window.isCopeakCanceling===true;const r=original.apply(this,arguments);if(!canceled)result();return r;};}
if(typeof showPreReadingState==='function'){const original=showPreReadingState;showPreReadingState=function(){closeResult();return original.apply(this,arguments);};}
if(typeof startCustomLesson==='function'){const original=startCustomLesson;startCustomLesson=function(lesson){if(!lesson?.writingCycle){active=null;clearBar();}return original.apply(this,arguments);};}
if(typeof backToHome==='function'){const original=backToHome;backToHome=function(){const was=!!active;active=null;clearBar();const r=original.apply(this,arguments);if(was){window.CopeakHomePages?.open('read');window.CopeakReaderV2?.openWritingCycle();}return r;};}
window.CopeakWritingCycle={missions:data,isComplete:id=>completed.has(id),reloadProgress:()=>{try{const saved=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(saved))completed=new Set(saved)}catch(_){}},start:id=>{const m=data.find(x=>x.id===id);if(m){skipped=0;openStage(m,0);}}};
})();

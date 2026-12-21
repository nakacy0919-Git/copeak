(function(){
"use strict";
var fallback="./assets/copeak-default-thumbnail.svg",selected="all",sort="new",term="",folderTerm="",all=[],folders=[],starred=new Set();
var CLASSROOM_FOLDER_ID="__copeak_classroom__",CYCLE_FOLDER_ID="__copeak_writing_cycle__";
var taxonomy=window.CopeakLessonTaxonomy;
var categoryFilters={source:"all",grade:"all",cert:"all",cefr:"all"};
try{starred=new Set(JSON.parse(localStorage.getItem("copeak_reader_starred")||"[]"));}catch(_){}
var $=s=>document.querySelector(s);
function setupPresentationAccess(){let embedded=false;try{embedded=window.top!==window&&new URL(document.referrer).origin==='https://nakacy0919-git.github.io'}catch(_){}if(!embedded)return;const box=$('#cprPresentationStorage'),button=$('#cprPresentationAccess'),status=$('#cprPresentationStatus');if(!box||!button)return;box.hidden=false;box.style.display="flex";button.onclick=async()=>{button.disabled=true;status.textContent='教材へのアクセスを確認中…';try{if(typeof document.requestStorageAccess!=='function')throw Error('このブラウザは教材ストレージ連携に非対応です');const handle=await document.requestStorageAccess({localStorage:true,indexedDB:true});if(!handle?.localStorage||!handle?.indexedDB)throw Error('このブラウザでは通常タブの教材保存領域を共有できません');await window.CopeakUsePresentationLibrary(handle);status.textContent='通常タブと同じURLの教材・フォルダを表示中';button.textContent='教材を再読み込み';button.onclick=()=>refresh();}catch(e){status.textContent='教材共有ができませんでした。SlideBridgeの「通常タブ ↗」で、保存したURLを開いてください。';console.warn('[Copeak] Presentation library access',e)}finally{button.disabled=false}}}
function dbRead(){return new Promise(done=>{try{if(typeof db==="undefined"||!db)return done([]);var r=db.transaction("CustomLessons","readonly").objectStore("CustomLessons").getAll();r.onsuccess=()=>done(r.result||[]);r.onerror=()=>done([]);}catch(_){done([])}});}
function folderData(){try{return (typeof getLibraryFolders==="function"?getLibraryFolders():[]).filter(f=>String(f.id)!==CLASSROOM_FOLDER_ID)}catch(_){return []}}
function isClassroomLesson(l){return Boolean(l&&(l.classroomSource===true||l.classroomAssignmentId||l.folderId===CLASSROOM_FOLDER_ID))}
function matchesFolder(l,id){if(id==="all")return true;if(id===CLASSROOM_FOLDER_ID)return isClassroomLesson(l);if(isClassroomLesson(l))return false;if(id==="__unfiled__")return !l.folderId;if(id==="__copeak_original__")return String(l.folderId||"").startsWith("__copeak_");return String(l.folderId)===id}

function image(l){var s=l.thumbnail||l.thumbnailUrl||"";return typeof s==="string"&&(/^(data:image\/(webp|png|jpeg);base64,|https:\/\/|\.?\/?assets\/)/i).test(s)&&s.length<180000?s:fallback}
function make(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function panel(){
 var r=$("#cpReaderPage"),scroll=r&&r.querySelector(".cp-page-scroll");if(!scroll||$("#cprLibrary"))return false;
 var p=make("section","cpr-root");p.id="cprLibrary";
 p.innerHTML=`
 <div id="cprPresentationStorage" hidden style="display:none;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 14px;margin-bottom:10px;border:1px solid #62c9e2;border-radius:12px;background:#0c3655;color:#fff"><button id="cprPresentationAccess" type="button" style="border:1px solid #67d5e9;border-radius:8px;background:#14769b;color:white;padding:8px 12px;font-weight:700;cursor:pointer">通常タブの教材を表示</button><span id="cprPresentationStatus" role="status" style="font-size:12px">SlideBridge実演中：ブラウザの許可が必要な場合があります。</span></div>
 <div class="cpr-tiles">
   <button class="cpr-tile cpr-blue" data-mode-choice="read" data-cat="normal" type="button"><span data-pic="book-open"></span><strong>Reading Aloud</strong><small>音読・シャドーイング</small><i></i></button>
   <button class="cpr-tile cpr-purple" data-mode-choice="write" data-cat="write" type="button"><span data-pic="pen-line"></span><strong>Reading × Writing</strong><small>音読で英文の型と表現を学ぶ</small><i></i></button>
   <a class="cpr-tile cpr-teal" href="./story-theater.html"><span data-pic="clapperboard"></span><strong>Story Theater</strong><small>物語を楽しみながら音読</small></a>
   <button class="cpr-tile cpr-gold" data-cat="quest" type="button"><span data-pic="trophy"></span><strong>Copeak Quest</strong><small>チャレンジで音読力を伸ばす</small></button>
   <button class="cpr-tile cpr-realtalk" type="button" data-cat="realtalk"><span aria-hidden="true">💬</span><strong>RealTalk</strong><small>日常英会話・二役音読</small></button>
 </div>
 <div class="cpr-main">
   <section class="cpr-box cpr-folders" aria-label="教材フォルダ">
     <header><h3 id="cprFolderName">フォルダ</h3><button id="cprAddFolder" type="button">＋ 作成</button></header>
     <div id="cprFolderRows" class="cpr-scroll"></div><div id="cprPinned"></div>
   </section>
   <section class="cpr-box cpr-lessons" aria-label="教材一覧">
     <header class="cpr-material-head">
       <h3><span id="cprListName"></span> <small id="cprLessonCount" aria-live="polite"></small></h3>
       <label class="cpr-search-field"><span aria-hidden="true">⌕</span><input id="cprSearch" type="search" placeholder="教材名・文法・学年" aria-label="教材名で検索" autocomplete="off"></label>
       <select id="cprSort" aria-label="教材の並び順"><option value="mix" hidden>おすすめ順</option><option value="new">新しい順</option><option value="popular">よく読んだ順</option><option value="name">タイトル順</option><option value="grade">学年順（やさしい順）</option><option value="cert">英語レベル順（やさしい順）</option></select>
     </header>
     <div id="cprLessonRows" class="cpr-scroll"></div>
   </section>
   <aside class="cpr-box cpr-tools" aria-label="教材を絞り込む">
     <header><h3>⌕ 教材を絞り込む</h3><button type="button" id="cprToggle" aria-expanded="false">開く</button><small id="cprVisibleTotal" aria-live="polite"></small></header>
     <button id="cprOpenFilter" class="cpr-find-button" type="button"><span>⚙ 教材を探す</span><span aria-hidden="true">↗</span></button>
     <div class="cpr-filter-fields">
       <label>教材の種類<select id="cprSource"><option value="all">すべて</option><option value="sample">サンプル</option><option value="original">Copeakオリジナル</option><option value="personal">自作教材</option><option value="classroom">Classroom</option></select></label>
       <label>学年<select id="cprGrade"><option value="all">すべての学年</option><option value="中1">中学1年</option><option value="中2">中学2年</option><option value="中3">中学3年</option><option value="高1">高校1年</option><option value="高2">高校2年</option><option value="高3">高校3年</option></select></label>
       <label>英語レベル<select id="cprCert"><option value="all">すべてのレベル</option><option value="5級">5級相当</option><option value="4級">4級相当</option><option value="3級">3級相当</option><option value="準2級">準2級相当</option><option value="準2級プラス">準2級プラス相当</option><option value="2級">2級相当</option><option value="準1級">準1級相当</option><option value="1級">1級相当</option></select></label>
       <label>CEFR<select id="cprCefr"><option value="all">すべてのCEFR</option><option value="A1">A1</option><option value="A2">A2</option><option value="B1">B1</option><option value="B2">B2</option><option value="C1">C1</option><option value="C2">C2</option></select></label>
       <div id="cprExtra"><label>英文の長さ<select id="cprWords"><option value="">すべての語数</option><option value="short">100語未満</option><option value="mid">100〜149語</option><option value="long">150語以上</option></select></label>
       <button type="button" id="cprFeature"></button></div>
       <button type="button" id="cprStars">☆ お気に入りのみ</button>
     </div>
     <p id="cprFilterSummary" class="cpr-filter-summary">すべての教材を表示中</p>
     <button id="cprClearFilters" class="cpr-reset-button" type="button">↻ 絞り込みを解除</button>
   </aside>
 </div>
 <dialog id="cprEditor" aria-labelledby="cprEditTitle">
  <form>
   <h3 id="cprEditTitle">フォルダを作成</h3>
   <label>フォルダ名<input id="cprName" required placeholder="例：スピーチ練習" autocomplete="off"></label>
   <p>アイコンを選択</p><div id="cprIcons"></div>
   <label>または好きな絵文字を1つ入力<input id="cprEmoji" placeholder="例：⚽" autocomplete="off"></label>
   <footer><button type="button" id="cprDelete">削除</button><button type="button" id="cprCancel">キャンセル</button><button type="submit">保存</button></footer>
  </form>
 </dialog>
 <dialog id="cprFilterDialog" class="cpr-filter-dialog" aria-labelledby="cprFilterDialogTitle">
   <div class="cpr-dialog-heading"><div><small>FIND YOUR READING</small><h3 id="cprFilterDialogTitle">教材を探す</h3><p>学年や英語のレベルを選ぶと、教材一覧が切り替わります。</p></div><button id="cprFilterClose" type="button" aria-label="閉じる">×</button></div>
   <div class="cpr-dialog-body">
     <div class="cpr-dialog-label">教材の種類</div>
     <div class="cpr-source-tabs" role="group" aria-label="教材の種類">
       <button type="button" data-cpr-source="all" aria-pressed="true">すべて</button><button type="button" data-cpr-source="sample" aria-pressed="false">サンプル</button><button type="button" data-cpr-source="original" aria-pressed="false">Copeakオリジナル</button><button type="button" data-cpr-source="personal" aria-pressed="false">自作教材</button><button type="button" data-cpr-source="classroom" aria-pressed="false">Classroom</button>
     </div>
     <div class="cpr-dialog-selects">
       <label>学年<select id="cprGradeModal"><option value="all">すべての学年</option><option value="中1">中学1年</option><option value="中2">中学2年</option><option value="中3">中学3年</option><option value="高1">高校1年</option><option value="高2">高校2年</option><option value="高3">高校3年</option></select></label>
       <label>英語レベル<select id="cprCertModal"><option value="all">すべてのレベル</option><option value="5級">5級相当</option><option value="4級">4級相当</option><option value="3級">3級相当</option><option value="準2級">準2級相当</option><option value="準2級プラス">準2級プラス相当</option><option value="2級">2級相当</option><option value="準1級">準1級相当</option><option value="1級">1級相当</option></select></label>
       <label>CEFR<select id="cprCefrModal"><option value="all">すべてのCEFR</option><option value="A1">A1</option><option value="A2">A2</option><option value="B1">B1</option><option value="B2">B2</option><option value="C1">C1</option><option value="C2">C2</option></select></label>
     </div>
     <p class="cpr-filter-note">※ 登録された学年・英語レベル・CEFRだけで絞り込みます。未設定の教材は「すべて」で表示されます。</p>
   </div>
   <div class="cpr-dialog-footer"><button id="cprClearModal" type="button">すべて解除</button><button id="cprApplyFilters" type="button">教材一覧を見る</button></div>
 </dialog>
 <dialog id="cprFolderDialog" class="cpr-folder-dialog" aria-labelledby="cprFolderDialogTitle">
   <div class="cpr-folder-modal-head"><div><small>LESSON LIBRARY</small><h3 id="cprFolderDialogTitle">フォルダの教材</h3><p id="cprFolderDialogCount" aria-live="polite"></p></div><button id="cprFolderClose" type="button" aria-label="教材一覧を閉じる">×</button></div>
   <div class="cpr-folder-modal-controls">
     <label class="cpr-folder-modal-search"><span aria-hidden="true">⌕</span><input id="cprFolderSearch" type="search" placeholder="このフォルダ内を検索" aria-label="このフォルダ内を検索" autocomplete="off"></label>
     <select id="cprFolderSort" aria-label="フォルダ内の教材の並び順"><option value="mix" hidden>おすすめ順</option><option value="new">新しい順</option><option value="popular">よく読んだ順</option><option value="name">タイトル順</option><option value="grade">学年順</option><option value="cert">英語レベル順</option></select>
   </div>
   <div id="cprFolderLessonRows" class="cpr-folder-modal-list" role="region" aria-label="選択したフォルダの教材一覧" tabindex="0"></div>
 </dialog>
 <dialog id="cprGuide"><button id="cprClose" type="button" aria-label="閉じる">×</button><h3>音読の始め方</h3><p>教材を選んだらREADから始めましょう。</p><ol><li>READ：英文を見て読む</li><li>PACED：ペースに合わせる</li><li>VANISH：消える英文を覚える</li><li>SHADOW：音声を追って読む</li></ol></dialog>`;
 scroll.prepend(p);
 p.querySelectorAll("[data-pic]").forEach(b=>b.append(svg(b.dataset.pic)));
 r.classList.add("cpr-active");
 var legacy=$("#cpReaderLibrary");if(legacy)legacy.hidden=true;
 var story=$("#cpStoryTheaterEntry");if(story)story.hidden=true;
 var quest=$("#cpReadQuest");if(quest){var qp=quest.closest(".cp-panel");if(qp){qp.id="cprQuestPanel";qp.hidden=true}}
 var guides=$("#cpReadGuides");if(guides&&guides.closest(".cp-panel"))guides.closest(".cp-panel").hidden=true;
 return true;
}
function isPhoneLayout(){return window.matchMedia("(max-width:700px)").matches}
function closeFolderDialog(){var d=$("#cprFolderDialog");if(d&&d.open)d.close()}
function openFolderDialog(folder){
 if(!isPhoneLayout())return;
 var d=$("#cprFolderDialog");if(!d)return;
 folderTerm="";$("#cprFolderSearch").value="";
 $("#cprFolderDialogTitle").textContent=String(folder.name||"フォルダの教材");
 $("#cprFolderSort").value=sort;
 lessonsDraw();
 if(!d.open)d.showModal();
 $("#cprFolderSearch").focus({preventScroll:true});
}
/* ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
 */
const paths={
  "graduation-cap": "<path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\" />\n  <path d=\"M22 10v6\" />\n  <path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\" />",
  "mic": "<path d=\"M12 19v3\" />\n  <path d=\"M19 10v2a7 7 0 0 1-14 0v-2\" />\n  <rect x=\"9\" y=\"2\" width=\"6\" height=\"13\" rx=\"3\" />",
  "music": "<path d=\"M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19\" />\n  <circle cx=\"18\" cy=\"16\" r=\"3\" />\n  <circle cx=\"6\" cy=\"19\" r=\"3\" />",
  "user-round": "<circle cx=\"12\" cy=\"8\" r=\"5\" />\n  <path d=\"M20 21a8 8 0 0 0-16 0\" />",
  "folder": "<path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\" />",
  "atom": "<circle cx=\"12\" cy=\"12\" r=\"1\" />\n  <path d=\"M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5\" />\n  <path d=\"M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5\" />",
  "heart": "<path d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\" />",
  "file-text": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" />\n  <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" />\n  <path d=\"M10 9H8\" />\n  <path d=\"M16 13H8\" />\n  <path d=\"M16 17H8\" />",
  "trophy": "<path d=\"M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2\" />\n  <path d=\"M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2\" />\n  <path d=\"M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3\" />\n  <path d=\"M4 22h16\" />\n  <path d=\"M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z\" />\n  <path d=\"M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3\" />",
  "leaf": "<path d=\"M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20\" />\n  <path d=\"M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13\" />",
  "book-open": "<path d=\"M12 5v16\" />\n  <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />",
  "languages": "<path d=\"m5 8 6 6\" />\n  <path d=\"m4 14 6-6 2-3\" />\n  <path d=\"M2 5h12\" />\n  <path d=\"M7 2h1\" />\n  <path d=\"m22 22-5-10-5 10\" />\n  <path d=\"M14 18h6\" />",
  "award": "<path d=\"m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526\" />\n  <circle cx=\"12\" cy=\"8\" r=\"6\" />",
  "headphones": "<path d=\"M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3\" />",
  "newspaper": "<path d=\"M15 18h-5\" />\n  <path d=\"M18 14h-8\" />\n  <path d=\"M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2\" />\n  <rect width=\"8\" height=\"4\" x=\"10\" y=\"6\" rx=\"1\" />",
  "school": "<path d=\"M14 21v-3a2 2 0 0 0-4 0v3\" />\n  <path d=\"M18 4.933V21\" />\n  <path d=\"m4 6 7.106-3.79a2 2 0 0 1 1.788 0L20 6\" />\n  <path d=\"m6 11-3.52 2.147a1 1 0 0 0-.48.854V19a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a1 1 0 0 0-.48-.853L18 11\" />\n  <path d=\"M6 4.933V21\" />\n  <circle cx=\"12\" cy=\"9\" r=\"2\" />",
  "pen-line": "<path d=\"M13 21h8\" />\n  <path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" />",
  "chevron-right": "<path d=\"m9 18 6-6-6-6\" />",
  "clapperboard": "<path d=\"m12.296 3.464 3.02 3.956\" />\n  <path d=\"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z\" />\n  <path d=\"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />\n  <path d=\"m6.18 5.276 3.1 3.899\" />",
  "laptop": "<path d=\"M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z\" />\n  <path d=\"M20.054 15.987H3.946\" />",
  "plane": "<path d=\"M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2\" />",
  "smile": "<path d=\"M15 10V9\" />\n  <path d=\"M16.472 15a6 6 0 0 1-8.943 0\" />\n  <path d=\"M9 10V9\" />\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />",
  "library-big": "<rect width=\"8\" height=\"18\" x=\"3\" y=\"3\" rx=\"1\" />\n  <path d=\"M7 3v18\" />\n  <path d=\"M20.4 18.9c.2.5-.1 1.1-.6 1.3l-1.9.7c-.5.2-1.1-.1-1.3-.6L11.1 5.1c-.2-.5.1-1.1.6-1.3l1.9-.7c.5-.2 1.1.1 1.3.6Z\" />",
  "audio-lines": "<path d=\"M2 10v3\" />\n  <path d=\"M6 6v11\" />\n  <path d=\"M10 3v18\" />\n  <path d=\"M14 8v7\" />\n  <path d=\"M18 5v13\" />\n  <path d=\"M22 10v3\" />",
  "circle-check": "<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"m16 9-5.5 5.5L8 12\" />",
  "globe": "<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" />\n  <path d=\"M2 12h20\" />",
  "brain": "<path d=\"M12 18V5\" />\n  <path d=\"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4\" />\n  <path d=\"M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294\" />\n  <path d=\"M17.996 5.125a4 4 0 0 1 2.526 5.77\" />\n  <path d=\"M18 18a4 4 0 0 0 2-7.465\" />\n  <path d=\"M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517\" />\n  <path d=\"M6 18a4 4 0 0 1-2-7.465\" />\n  <path d=\"M6.004 5.125a4 4 0 0 0-2.526 5.77\" />",
  "book-open-text": "<path d=\"M12 5v16\" />\n  <path d=\"M16 13h2\" />\n  <path d=\"M16 9h2\" />\n  <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />\n  <path d=\"M6 13h2\" />\n  <path d=\"M6 9h2\" />",
  "target": "<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <circle cx=\"12\" cy=\"12\" r=\"6\" />\n  <circle cx=\"12\" cy=\"12\" r=\"2\" />",
  "layout-grid": "<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\" />\n  <rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\" />\n  <rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\" />\n  <rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\" />"
};
const WID="__copeak_writing_theater__";
const genres={...{"Data Commentary":"データ解説","Proposal":"企画提案","Formal Email":"依頼メール","Review":"批評・レビュー","Experiment":"実験レポート","Reflection":"振り返り","Speech":"スピーチ原稿","Definition":"定義・概念説明"},Opinion:"意見",Argumentative:"議論・反論","Compare & Contrast":"比較・対照","Problem & Solution":"問題・解決","Cause & Effect":"原因・結果",Descriptive:"描写",Narrative:"物語",Process:"手順"};
const symbols={folder:"フォルダ","book-open":"本",mic:"マイク",headphones:"ヘッドホン",school:"学校","graduation-cap":"卒業帽",globe:"地球",plane:"飛行機",music:"音楽",trophy:"トロフィー",atom:"科学",leaf:"自然",heart:"ハート",smile:"スマイル",target:"目標",laptop:"パソコン",brain:"思考",languages:"言語",newspaper:"新聞","audio-lines":"音声"};
const types={...{"junior":"school","senior":"book-open","hs_exam":"award","uni_exam":"graduation-cap","ecology":"leaf","physics":"atom","earth":"globe","data":"laptop","economics":"school","language":"brain","history":"book-open","design":"folder"},famous_people:"user-round",world_news:"globe",short_stories:"book-open",speeches:"mic",school_english:"school",science_society:"atom",real_life:"plane",fun_reading:"smile",certification:"award",entrance_exam:"graduation-cap",original:"library-big",classroom:"graduation-cap",writing_theater:"book-open-text",writing_cycle:"pen-line"};
let writing=false,onlyStars=false,wordLimit="",feature="";
function svg(name){
 const node=make("span","cpr-symbol");
 const path=Object.hasOwn(paths,name)?paths[name]:paths.folder;
 node.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" fill="none">'+path+'</svg>';
 return node;
}
function symbol(f){
 if(f.emoji && emojiOK(f.emoji))return make("span","cpr-symbol",f.emoji);
 return svg(f.icon||types[String(f.id).replace(/^__copeak_|__$/g,"")]||"folder");
}
function emojiOK(v){return /^(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*)$/u.test(v)}
function editFolder(folder){
 const d=$("#cprEditor"),input=$("#cprName"),custom=$("#cprEmoji"),grid=$("#cprIcons");
 let choice=folder?.icon||"folder";
 $("#cprEditTitle").textContent=folder?"フォルダを編集":"フォルダを作成";
 input.value=folder?.name||"";custom.value=folder?.emoji||"";custom.setCustomValidity("");
 function mark(){for(const b of grid.children)b.setAttribute("aria-pressed",String(!custom.value&&b.dataset.icon===choice))}
 grid.replaceChildren();
 for(const [key,label] of Object.entries(symbols)){
   const b=make("button");b.type="button";b.title=label;b.setAttribute("aria-label",label);b.dataset.icon=key;b.append(svg(key));
   b.onclick=()=>{choice=key;custom.value="";custom.setCustomValidity("");mark()};grid.append(b);
 }
 custom.oninput=()=>{custom.setCustomValidity(custom.value&&!emojiOK(custom.value)?"絵文字を1つ入力してください":"");mark()};mark();
 $("#cprCancel").onclick=()=>d.close();
 const del=$("#cprDelete");del.hidden=!folder;
 del.onclick=()=>{d.close();deleteLibraryFolder({stopPropagation(){}},folder.id)};
 d.querySelector("form").onsubmit=e=>{
   e.preventDefault();if(!input.value.trim()){input.focus();return}
   const list=getLibraryFolders(),id=folder?.id||"folder_"+Date.now();
   const entry=folder?list.find(f=>f.id===id&&!f.system):{id};
   if(!entry){d.close();refresh();return}
   Object.assign(entry,{name:input.value.trim(),icon:choice,emoji:custom.value});
   if(!folder)list.push(entry);
   try{saveLibraryFolders(list)}catch{alert("フォルダを保存できませんでした。空き容量をご確認ください。");return}
   d.close();if(typeof loadSavedLessons==="function")loadSavedLessons();
   refresh().then(()=>$("#cprFolderRows .cpr-owned")?.scrollIntoView({block:"nearest"}));
 };
 d.showModal();input.focus();
}
function isModel(l){return !isClassroomLesson(l)&&(l.folderId===WID||/^writing-(essay|sdg|skills)-/.test(l.sourceId||""))}
function genre(l){return (l.tags||[]).find(x=>Object.hasOwn(genres,x))||""}
function missions(){return (window.CopeakWritingCycle?.missions||[]).map(m=>({id:"cycle:"+m.id,writingCycleMission:m,title:m.articles.map(a=>a.title+" "+a.ja).join(" → ")+" "+m.skill+" "+m.genre+" "+m.level,cefr:m.level,folderId:CYCLE_FOLDER_ID}))}
function groupRows(id){
 if(writing){
   if(id===CYCLE_FOLDER_ID)return missions();
   const models=all.filter(isModel);
   if(id==="all")return models.concat(missions());
   return id===WID?models:models.filter(l=>genre(l)===id);
 }
 return all.filter(l=>!isModel(l)&&matchesFolder(l,id));
}
function foldersDraw(){
 const root=$("#cprLibrary"),holder=$("#cprFolderRows"),pinned=$("#cprPinned");
 if(root.classList.contains("cpr-writing")!==writing){
   sort=writing?"mix":"new";
   for(const select of [$("#cprSort"),$("#cprFolderSort")]){
     select.querySelector('[value="mix"]').hidden=!writing;
     select.value=sort;
   }
 }
 root.classList.toggle("cpr-writing",writing);
 $("#cprAddFolder").hidden=writing;
 $("#cprFolderName").textContent=writing?"練習方法":"フォルダ";
 $("#cprListName").textContent=writing?"ライティング":"音読教材";
 root.querySelectorAll("[data-mode-choice]").forEach(b=>{
   const active=(b.dataset.modeChoice==="write")===writing;
   b.setAttribute("aria-pressed",String(active));b.lastElementChild.replaceChildren(svg(active?"circle-check":"chevron-right"));
 });
 holder.replaceChildren();pinned.replaceChildren();pinned.hidden=writing;
 function row(f,sub="",target=holder){
   const id=String(f.id),owned=!f.system;
   const name=f.system?f.name.replace(/^[^a-zA-Z0-9ぁ-んァ-ヶ一-龥]+/u,"").replace("Famous People｜人物紹介","Famous People"):f.name;
   const line=make("div","cpr-folder"+(selected===id?" chosen":"")+(owned?" cpr-owned":""));
   const b=make("button","cpr-folder-open");b.type="button";b.title=name;b.setAttribute("aria-pressed",String(selected===id));
   const label=make("span","cpr-folder-label",name);
   if(sub)label.append(make("span","cpr-sub",sub));
   b.append(symbol(f),label,make("small","",groupRows(id).length));
   b.onclick=()=>{
     selected=id;term="";$("#cprSearch").value="";
     if(id===CYCLE_FOLDER_ID){wordLimit=feature="";syncExtra()}
     foldersDraw();lessonsDraw();$("#cprLessonRows").scrollTop=0;
     if(isPhoneLayout())openFolderDialog({name});
   };
   line.append(b);
   if(owned){const edit=make("button","cpr-folder-more","⋯");edit.title="名前・アイコンの変更、削除";edit.setAttribute("aria-label",name+"を編集");edit.onclick=()=>editFolder(f);line.append(edit)}
   target.append(line);
 }
 const sys=(id,name,icon)=>({id,name,icon,system:true});
 row(sys("all",writing?"すべてのライティング":"すべての音読教材","layout-grid"));
 if(writing){
   row(sys(WID,"Writing Theater","book-open-text"),"お手本を読む");
   row(sys(CYCLE_FOLDER_ID,"Writing Cycle","pen-line"),"表現を選んで書く");
   holder.append(make("p","cpr-group","文章の型で探す"));
   for(const [key,name] of Object.entries(genres))if(groupRows(key).length)row(sys(key,name,"file-text"));
 }else{
   const own=folders.filter(f=>!f.system);
   if(own.length){holder.append(make("p","cpr-group","マイフォルダ"));own.forEach(f=>row(f))}

   const rank=f=>Object.keys(types).findIndex(k=>f.id==="__copeak_"+k+"__");
   folders.filter(f=>f.system&&f.id!==WID).sort((a,b)=>(rank(a)<0?99:rank(a))-(rank(b)<0?99:rank(b))).forEach(f=>{
     const group={__copeak_junior__:"学年別・入試対策",__copeak_ecology__:"アカデミック",__copeak_famous_people__:"ジャンル"}[f.id];
     if(group)holder.append(make("p","cpr-group",group));
     row(f);
   });
   row(sys(CLASSROOM_FOLDER_ID,"Copeak Classroom","graduation-cap"),"",pinned);
   row(sys("__unfiled__","フォルダ未設定","folder"),"",pinned);
 }
}
function syncExtra(){
 $("#cprStars").setAttribute("aria-pressed",String(onlyStars));
 $("#cprWords").value=wordLimit;
 $("#cprFeature").textContent=writing?"SDGs のみ":"お手本音声あり";
 $("#cprFeature").setAttribute("aria-pressed",String(!!feature));
 $("#cprExtra").hidden=selected===CYCLE_FOLDER_ID;
}
function favorite(l){
 const key=String(l.id),b=make("button","cpr-fav");
 function draw(){b.textContent=starred.has(key)?"★":"☆";b.setAttribute("aria-pressed",String(starred.has(key)))}
 b.type="button";b.title="お気に入り";b.setAttribute("aria-label","お気に入り");draw();
 b.onclick=()=>{starred.has(key)?starred.delete(key):starred.add(key);try{localStorage.setItem("copeak_reader_starred",JSON.stringify([...starred]))}catch{}draw();if(onlyStars)lessonsDraw()};
 return b;
}
function cover(l){
 const f=folders.find(f=>f.id===l.folderId)||{id:l.folderId};
 const tile=make("span","cpr-cover");tile.append(symbol(f));return tile;
}

function writingSearchText(l){const m=window.CopeakWritingModels?.models.find(x=>x.id===l.sourceId);return [l.title,...(l.tags||[]),l.schoolLevel,l.cefr,folders.find(f=>f.id===l.folderId)?.name,genres[genre(l)],m?.genre,m?.level,m?.ja,m?.sdg?"SDGs SDG "+m.sdg+" "+m.sdgTitle+" "+m.sdgJa:"",m?.format==="five-paragraph"?"5-Paragraph Essay 5パラグラフ 5段落 エッセイ":m?"Short model 短いモデル文 短文":""].filter(Boolean).join(" ").toLocaleLowerCase()}
function lessonSet(){
 const rows=groupRows(selected).filter(l=>{
   if(onlyStars&&!starred.has(String(l.id)))return false;
   if(taxonomy&&!taxonomy.matches(l,categoryFilters))return false;
   if(feature&&!(writing?l.tags?.includes("SDGs"):l.audioUrl||l.audioBlob||l.audioReady))return false;
   const n=l.wordCount||String(l.eng||"").trim().split(/\s+/).filter(Boolean).length;
   return !wordLimit||(n>0&&wordLimit===(n<100?"short":n<150?"mid":"long"));
 });
 let result=rows;

 if(term.trim())result=result.filter(l=>term.trim().toLocaleLowerCase().split(/\s+/).every(q=>writingSearchText(l).includes(q)));
 if(writing&&sort==="mix"){
   const models=result.filter(l=>!l.writingCycleMission),cycles=result.filter(l=>l.writingCycleMission);
   return models.flatMap((l,i)=>cycles[i]?[l,cycles[i]]:[l]).concat(cycles.slice(models.length));
 }
 return result.sort((a,b)=>{
  if((sort==="grade"||sort==="cert")&&taxonomy){
    const d=taxonomy.rank(a,sort)-taxonomy.rank(b,sort);
    return Number.isNaN(d)||d===0?String(a.title||"").localeCompare(String(b.title||""),"ja"):d;
  }
  return sort==="popular"?(window.CopeakReadingCounts?.displayCount(b)??(b.history||[]).length)-(window.CopeakReadingCounts?.displayCount(a)??(a.history||[]).length):sort==="name"?String(a.title||"").localeCompare(String(b.title||""),"ja"):(b.createdAt||0)-(a.createdAt||0);
 });
}
function renderLessonRows(holder,rows){
 if(!holder)return;
 holder.replaceChildren();
 if(!rows.length){holder.append(make("p","cpr-empty","この条件の教材はありません。"));return}
 rows.forEach(l=>{
  if(l.writingCycleMission){
    const m=l.writingCycleMission,item=make("div","cpr-lesson"),details=make("div","cpr-desc");
    const title=make("button","cpr-title",m.articles[0].title+" → "+m.articles[1].title);
    title.type="button";title.onclick=()=>{closeFolderDialog();window.CopeakWritingCycle.start(m.id)};
    details.append(make("span","cpr-kind",m.level+"　Writing Cycle"),title,make("small","",[m.genre,m.skill,window.CopeakWritingCycle.isComplete(m.id)?"✓ 完了":""].filter(Boolean).join(" · ")));
    const open=make("button","cpr-open","書く練習");open.type="button";open.onclick=title.onclick;
    item.append(cover(l),details,favorite(l),open);window.CopeakPreview.bind(holder,item,l,title,open);holder.append(item);return;
  }
  var item=make("div","cpr-lesson"),img=make("img","cpr-thumb");img.src=image(l);img.alt="";img.loading="lazy";img.onerror=()=>{img.onerror=null;img.src=fallback};
  var details=make("div","cpr-desc"),title=make("button","cpr-title",l.title||"無題の教材");title.type="button";
  title.onclick=()=>{closeFolderDialog();if(typeof startCustomLesson==="function")startCustomLesson(l)};
  const folder=folders.find(f=>f.id===l.folderId);
  const name=isModel(l)?"Writing Theater":isClassroomLesson(l)?"Classroom":folder?.name||"マイ教材";
  details.append(make("span","cpr-kind",[l.cefr,name.replace(/^[^a-zA-Z0-9ぁ-んァ-ヶ一-龥]+/u,""),genres[genre(l)]].filter(Boolean).join("　")),title);
  details.append(make("small","",[l.wordCount?l.wordCount+"語":l.langName,l.audioUrl||l.audioBlob?"お手本音声":"",(window.CopeakReadingCounts?.displayCount(l)??(l.history?.length||0))+"回音読"].filter(Boolean).join(" · ")));

  if(taxonomy){
    const badges=make("div","cpr-level-badges");[...new Set([l.schoolLevel,l.levelLabel,/^school-(grade|exam)-/.test(l.sourceId||"")?l.tags?.[0]:null])].filter(v=>v&&v!==l.cefr).forEach(v=>badges.append(make("span","",v)));

    if(badges.childElementCount)details.append(badges);
  }
  const fav=favorite(l);
  var move=make("button","cpr-move","⋯");move.type="button";move.title=isClassroomLesson(l)?"Classroom配信教材は自動分類されます":"フォルダを移動";move.disabled=isClassroomLesson(l);move.onclick=e=>{if(!isClassroomLesson(l)&&typeof openMoveLessonModal==="function"){closeFolderDialog();openMoveLessonModal(e,l.id)}};
  var open=make("button","cpr-open",writing?"型を学ぶ":"音読する");open.type="button";open.title="音読を開始";open.setAttribute("aria-label",String(l.title||"教材")+"の音読を開始");open.onclick=title.onclick;
  if(window.CopeakProsodyLesson&&(/^en(?:[-_]|$)/i.test(String(l.lang||''))||String(l.langName||'').toLowerCase()==='english')){const input=l.type==='dialogue'&&Array.isArray(l.dialogue)?l.dialogue.map(d=>d.text):l.eng;if(window.CopeakProsodyLesson.prepare(input,'library')){const p=make('button','cpr-title','♪ Prosody練習（実験）');p.type='button';p.onclick=()=>{const a=window.CopeakProsodyLesson.launch(input,isClassroomLesson(l)?'classroom':'library');if(!a.ok)window.alert(a.error);};details.append(p);}}item.append(image(l)===fallback?cover(l):img,details,fav,move,open);window.CopeakPreview.bind(holder,item,l,title,open);holder.append(item);
 });
}
function syncFilters(){
   const pairs=[["source","cprSource"],["grade","cprGrade"],["cert","cprCert"],["cefr","cprCefr"]];
   pairs.forEach(([key,id])=>{const a=$("#"+id),b=$("#"+id+"Modal");if(a)a.value=categoryFilters[key];if(b)b.value=categoryFilters[key]});
   document.querySelectorAll("#cprFilterDialog [data-cpr-source]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.cprSource===categoryFilters.source)));
   const values=[categoryFilters.source!=="all"?(taxonomy?.LABELS?.[categoryFilters.source]||categoryFilters.source):"",categoryFilters.grade!=="all"?categoryFilters.grade:"",categoryFilters.cert!=="all"?categoryFilters.cert:"",categoryFilters.cefr!=="all"?categoryFilters.cefr:""].filter(Boolean);
   if(wordLimit)values.push($("#cprWords").selectedOptions[0].textContent);
   if(feature)values.push($("#cprFeature").textContent);
   if(onlyStars)values.push("お気に入り");
   $("#cprFilterSummary").textContent=values.length?values.join(" · "):"すべての教材を表示中";
 }
function lessonsDraw(){
 window.CopeakPreview.close();
 syncFilters();
 var holder=$("#cprLessonRows");if(!holder)return;
 var rows=lessonSet();
 $("#cprLessonCount").textContent="("+rows.length+"件)";
 $("#cprVisibleTotal").textContent=rows.length+"件";
 renderLessonRows(holder,rows);
 var dialogRows=$("#cprFolderLessonRows");
 if(dialogRows){
   var query=folderTerm.trim().toLocaleLowerCase();
   var matched=query?rows.filter(l=>query.split(/\s+/).every(q=>writingSearchText(l).includes(q))):rows;
   $("#cprFolderDialogCount").textContent=matched.length===rows.length?rows.length+"件の教材":matched.length+" / "+rows.length+"件";
   renderLessonRows(dialogRows,matched);
 }
}
async function refresh(){if(!$("#cprLibrary"))return;all=await dbRead();folders=folderData();if(!writing&&selected!=="all"&&selected!=="__unfiled__"&&selected!==CLASSROOM_FOLDER_ID&&selected!==CYCLE_FOLDER_ID&&!folders.some(f=>String(f.id)===selected))selected="all";foldersDraw();lessonsDraw()}
function init(){if(!panel())return;
 $("#cprToggle").onclick=e=>{
   const open=e.currentTarget.closest("aside").classList.toggle("expanded");
   e.currentTarget.setAttribute("aria-expanded",String(open));
   e.currentTarget.textContent=open?"閉じる":"開く";
 };
 $("#cprAddFolder").onclick=()=>editFolder();
 $("#cprStars").onclick=()=>{onlyStars=!onlyStars;syncExtra();redrawFilter()};
 $("#cprWords").onchange=e=>{wordLimit=e.target.value;redrawFilter()};
 $("#cprFeature").onclick=()=>{feature=!feature;syncExtra();redrawFilter()};
 syncExtra();
 $("#cprSearch").oninput=e=>{term=e.target.value;lessonsDraw()};
 $("#cprSort").onchange=e=>{sort=e.target.value;$("#cprFolderSort").value=sort;lessonsDraw()};
 $("#cprFolderClose").onclick=closeFolderDialog;
 $("#cprFolderSearch").oninput=e=>{folderTerm=e.target.value;lessonsDraw()};
 $("#cprFolderSort").onchange=e=>{sort=e.target.value;$("#cprSort").value=sort;lessonsDraw()};
 $("#cprFolderDialog").addEventListener("click",e=>{if(e.target===$("#cprFolderDialog"))closeFolderDialog()});
 function redrawFilter(){lessonsDraw()}
 const selectPairs=[["cprSource","source"],["cprGrade","grade"],["cprCert","cert"],["cprCefr","cefr"],["cprGradeModal","grade"],["cprCertModal","cert"],["cprCefrModal","cefr"]];
 selectPairs.forEach(([id,key])=>{$("#"+id).onchange=e=>{categoryFilters[key]=e.target.value;redrawFilter()}});
 function clearFilters(){
   onlyStars=false;wordLimit=feature="";syncExtra();categoryFilters={source:"all",grade:"all",cert:"all",cefr:"all"};
   selected="all";term="";$("#cprSearch").value="";syncExtra();foldersDraw();redrawFilter();
 }
 $("#cprClearFilters").onclick=clearFilters;
 $("#cprClearModal").onclick=clearFilters;
 const filterDialog=$("#cprFilterDialog");
 $("#cprOpenFilter").onclick=()=>{syncFilters();filterDialog.showModal()};
 $("#cprFilterClose").onclick=()=>filterDialog.close();
 $("#cprApplyFilters").onclick=()=>{filterDialog.close();$("#cprSearch").focus({preventScroll:true})};
 filterDialog.addEventListener("click",e=>{
   const button=e.target.closest("[data-cpr-source]");
   if(button){categoryFilters.source=button.dataset.cprSource;redrawFilter();return}
   if(e.target===filterDialog)filterDialog.close();
 });
 syncFilters();
 $("#cprClose").onclick=()=>$("#cprGuide").close();
 $("#cprLibrary").addEventListener("click",e=>{
 const cat=e.target.closest("[data-cat]")?.dataset.cat;
 if(cat==="normal"||cat==="write"){
   writing=cat==="write";clearFilters();
   $("#cprFolderRows").scrollTop=0;$("#cprLessonRows").scrollTop=0;
 }
 if(cat==="realtalk"){window.CopeakRealTalkNative?.open();return}
 if(cat==="quest"){var quest=$("#cprQuestPanel");if(quest){var r=$("#cpReaderPage");r.classList.add("cpr-quest-open");$("#cprLibrary").hidden=true;quest.hidden=false;if(!$("#cprQuestBack")){var back=make("button","cpr-quest-back","← 教材ライブラリに戻る");back.id="cprQuestBack";back.type="button";back.onclick=()=>{quest.hidden=true;$("#cprLibrary").hidden=false;r.classList.remove("cpr-quest-open");refresh()};quest.prepend(back)}quest.scrollIntoView({block:"start"})}else location.href="./challenge.html"}
 });
 var reader=$("#cpReaderPage");new MutationObserver(()=>{if(!reader.hidden)refresh();else window.CopeakPreview.close()}).observe(reader,{attributes:true,attributeFilter:["hidden"]});
 setupPresentationAccess();window.addEventListener("copeak-storage-ready",refresh);var oldList=$("#savedLessonsList");if(oldList)new MutationObserver(()=>{if(!reader.hidden)refresh();else window.CopeakPreview.close()}).observe(oldList,{childList:true});window.CopeakReaderV2={refresh,openWritingCycle(){writing=true;onlyStars=false;wordLimit=feature="";selected=CYCLE_FOLDER_ID;term="";$("#cprSearch").value="";clearFiltersForCycle();syncExtra();foldersDraw();lessonsDraw();if(isPhoneLayout())openFolderDialog({id:CYCLE_FOLDER_ID,name:"Writing Cycle"});}};
 function clearFiltersForCycle(){categoryFilters={source:"all",grade:"all",cert:"all",cefr:"all"};syncFilters();}
 if(new URLSearchParams(location.search).get("writing-cycle")==="1"){window.CopeakHomePages?.open("read");window.CopeakReaderV2.openWritingCycle();history.replaceState(null,"",location.pathname+location.hash);}
 refresh();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(init,150));else setTimeout(init,150);
})();

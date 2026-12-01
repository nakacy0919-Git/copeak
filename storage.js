// ==========================================
// storage.js: データのローカル保存 (IndexedDB) と管理
// ==========================================

const dbName = "CopeakDB";
const storeName = "CustomLessons";
let db;
let presentationLibraryStorage=null;
function libraryStorage(){return presentationLibraryStorage||window.localStorage}
let currentCustomLesson = null;
let editingLessonId = null; 

const LIBRARY_FOLDERS_KEY = 'copeak_library_folders';
const UNFILED_FOLDER_ID = '__unfiled__';
const SAMPLE_FOLDER_ID = '__samples__';

let currentLibraryFolderId = null;
let pendingMoveLessonId = null;

function getLibraryFolders() {
    let folders = [];

    try {
        folders = JSON.parse(
            libraryStorage().getItem(LIBRARY_FOLDERS_KEY) || '[]'
        );

        if (!Array.isArray(folders)) folders = [];
    } catch (e) {
        folders = [];
    }

    // ★ Copeak標準のサンプルフォルダを必ず用意
    if (!folders.some(folder => folder.id === SAMPLE_FOLDER_ID)) {
        folders.unshift({
            id: SAMPLE_FOLDER_ID,
            name: 'サンプル教材',
            system: true
        });

        try{libraryStorage().setItem(LIBRARY_FOLDERS_KEY,JSON.stringify(folders))}catch(e){console.warn('[Copeak] Folder storage unavailable',e)}
    }

    return folders;
}

function saveLibraryFolders(folders) {
    libraryStorage().setItem(LIBRARY_FOLDERS_KEY, JSON.stringify(folders));
}

function escapeLibraryHtml(text) {
    return String(text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function createLibraryFolder() {
    const name = prompt('新しいフォルダ名を入力してください');
    if (!name || !name.trim()) return;

    const folders = getLibraryFolders();

    folders.push({
        id: `folder_${Date.now()}`,
        name: name.trim()
    });

    saveLibraryFolders(folders);
    currentLibraryFolderId = null;
    loadSavedLessons();
}

function openLibraryRoot() {
    currentLibraryFolderId = null;
    loadSavedLessons();
}

function openLibraryFolder(folderId) {
    currentLibraryFolderId = folderId;
    loadSavedLessons();
}

function renameLibraryFolder(event, folderId) {
    event.stopPropagation();

    const folders = getLibraryFolders();
    const folder = folders.find(f => f.id === folderId);
    if (!folder) return;

    const name = prompt('フォルダ名を変更', folder.name);
    if (!name || !name.trim()) return;

    folder.name = name.trim();
    saveLibraryFolders(folders);
    loadSavedLessons();
}

function deleteLibraryFolder(event, folderId) {
    event.stopPropagation();

    const folders = getLibraryFolders();
    const folder = folders.find(f => f.id === folderId);
    if (!folder) return;

    if (!confirm(`「${folder.name}」を削除しますか？\n中の教材は「未整理」へ移動します。`)) return;

    const tx = db.transaction([storeName], 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.getAll();

    req.onsuccess = () => {
        req.result.forEach(lesson => {
            if (lesson.folderId === folderId) {
                lesson.folderId = null;
                store.put(lesson);
            }
        });
    };

    tx.oncomplete = () => {
        saveLibraryFolders(folders.filter(f => f.id !== folderId));

        if (currentLibraryFolderId === folderId) {
            currentLibraryFolderId = null;
        }

        loadSavedLessons();
    };
}

function openMoveLessonModal(event, lessonId) {
    event.stopPropagation();

    pendingMoveLessonId = lessonId;

    const select = document.getElementById('moveLessonFolderSelect');
    const modal = document.getElementById('moveLessonModal');
    if (!select || !modal) return;

    const folders = getLibraryFolders();

    select.innerHTML =
        `<option value="">📂 未整理</option>` +
        folders.map(folder =>
            `<option value="${folder.id}">📁 ${escapeLibraryHtml(folder.name)}</option>`
        ).join('');

    const tx = db.transaction([storeName], 'readonly');
    const req = tx.objectStore(storeName).get(lessonId);

    req.onsuccess = () => {
        select.value = req.result?.folderId || '';
        modal.classList.remove('hidden');
    };
}

function closeMoveLessonModal() {
    pendingMoveLessonId = null;
    document.getElementById('moveLessonModal')?.classList.add('hidden');
}

function confirmMoveLesson() {
    if (!pendingMoveLessonId) return;

    const select = document.getElementById('moveLessonFolderSelect');
    const folderId = select?.value || null;

    const tx = db.transaction([storeName], 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.get(pendingMoveLessonId);

    req.onsuccess = () => {
        const lesson = req.result;
        if (!lesson) return;

        lesson.folderId = folderId;
        store.put(lesson);
    };

    tx.oncomplete = () => {
        closeMoveLessonModal();
        loadSavedLessons();

        if (typeof showMsg === 'function') {
            showMsg('📁 教材を移動しました');
        }
    };
}

const initDB = () => {
    return new Promise((resolve,reject)=>{
        const request=indexedDB.open(dbName,1);
        request.onupgradeneeded=e=>{const opened=e.target.result;if(!opened.objectStoreNames.contains(storeName))opened.createObjectStore(storeName,{keyPath:"id",autoIncrement:true})};
        request.onsuccess=e=>{const opened=e.target.result;if(presentationLibraryStorage)opened.close();else db=opened;resolve();window.dispatchEvent(new Event("copeak-storage-ready"))};
        request.onerror=e=>reject(e);
    });
};
// Called only by the explicit, browser-permitted Copeak presentation button.
// Switch the existing library connection, never copy it to the parent frame.
window.CopeakUsePresentationLibrary=async function(handle){
    if(window.top===window||!handle?.indexedDB||!handle?.localStorage)throw Error("通常の教材保存領域へのアクセスが利用できません");
    const storage=handle.localStorage;
    storage.getItem(LIBRARY_FOLDERS_KEY);
    const opened=await new Promise((resolve,reject)=>{
        const req=handle.indexedDB.open(dbName);
        req.onupgradeneeded=()=>{req.transaction.abort()};
        req.onerror=()=>reject(Error("このURLの通常タブに保存済み教材が見つかりません"));
        req.onsuccess=()=>{const result=req.result;if(!result.objectStoreNames.contains(storeName)){result.close();reject(Error("教材データベースが見つかりません"))}else resolve(result)};
        req.onblocked=()=>reject(Error("教材データベースを開けません"));
    });
    const previous=db;presentationLibraryStorage=storage;db=opened;
    if(previous&&previous!==opened)previous.close();
    try{loadSavedLessons()}catch(e){console.warn("[Copeak] Library refresh",e)}
    window.dispatchEvent(new Event("copeak-storage-ready"));
    await window.CopeakReaderV2?.refresh();
};

function editLesson(event, id) {
    event.stopPropagation();
    const transaction = db.transaction([storeName], "readonly");
    const store = transaction.objectStore(storeName);
    const request = store.get(id);
    
    request.onsuccess = () => {
        const lesson = request.result;
        if (!lesson) return;
        
        document.getElementById('customTitle').value = lesson.title;
        document.getElementById('customLang').value = lesson.lang;
        document.getElementById('customJpn').value = lesson.jpn || "";
        const formUrlInput = document.getElementById('customFormUrl');
        if (formUrlInput) formUrlInput.value = lesson.formUrl || "";
        
        // セキュリティ上、ファイルinputは空にしておきます
        document.getElementById('customAudio').value = "";
        const memoInput = document.getElementById('customMemoImage');
        if(memoInput) memoInput.value = "";
        
        // 🌟 追加：教材のタイプによってUIを切り替えてデータを流し込む
        if (lesson.type === 'dialogue') {
            if (typeof toggleMaterialType === 'function') toggleMaterialType('dialogue');
            const container = document.getElementById('dialogueLinesContainer');
            if (container) {
                container.innerHTML = ''; // 入力枠を一旦リセット
                if (lesson.dialogue && lesson.dialogue.length > 0) {
                    lesson.dialogue.forEach(d => {
                        if (typeof addDialogueLine === 'function') addDialogueLine(d.speaker, d.text);
                    });
                } else {
                    if (typeof addDialogueLine === 'function') { addDialogueLine('A', ''); addDialogueLine('B', ''); }
                }
            }
        } else {
            if (typeof toggleMaterialType === 'function') toggleMaterialType('standard');
            document.getElementById('customEng').value = lesson.eng || "";
        }
        
        // 🌟 追加：メモ画像を読み込んでプレビュー表示する
        const memoPreview = document.getElementById('memoImagePreview');
        const imageMark = document.getElementById('imageRegisteredMark');
        if (lesson.memoImage) {
            window.currentMemoImageBase64 = lesson.memoImage;
            if (memoPreview) {
                memoPreview.src = lesson.memoImage;
                memoPreview.classList.remove('hidden');
            }
            if (imageMark) imageMark.classList.remove('hidden');
        } else {
            window.currentMemoImageBase64 = null;
            if (memoPreview) {
                memoPreview.src = "";
                memoPreview.classList.add('hidden');
            }
            if (imageMark) imageMark.classList.add('hidden');
        }
        
        editingLessonId = id;
        
        // ボタンとマークの表示を更新
        const btn = document.getElementById('saveMaterialBtn');
        const cancelBtn = document.getElementById('cancelEditBtn');
        const audioMark = document.getElementById('audioRegisteredMark');
        
        if(btn) {
            btn.innerHTML = "Update Material (更新)";
            btn.classList.replace('bg-emerald-800', 'bg-blue-600');
            btn.classList.replace('hover:bg-emerald-900', 'hover:bg-blue-700');
        }
        if(cancelBtn) {
            cancelBtn.classList.remove('hidden');
        }
        if(audioMark) {
            if (lesson.audioBlob) {
                audioMark.classList.remove('hidden');
            } else {
                audioMark.classList.add('hidden');
            }
        }
        
const formContent = document.getElementById('acc-form-content');
const formIcon = document.getElementById('acc-form-icon');

if (formContent && !formContent.classList.contains('is-open')) {
    formContent.classList.add('is-open');
    if (formIcon) formIcon.textContent = '－';
}

setTimeout(() => {
    document.getElementById('customMaterialForm')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}, 350);

if (typeof showMsg === 'function') {
    showMsg("✏️ 編集する教材を開きました");
}
    };
}

function cancelEdit(isSilent = false) {
    document.getElementById("customMaterialForm").reset();
    document.getElementById('customAudio').value = ""; 
    
    // 🌟 追加：画像プレビューと保存データのクリア
    const memoInput = document.getElementById('customMemoImage');
    if(memoInput) memoInput.value = "";
    window.currentMemoImageBase64 = null;
    const memoPreview = document.getElementById('memoImagePreview');
    if (memoPreview) {
        memoPreview.src = "";
        memoPreview.classList.add('hidden');
    }
    const imageMark = document.getElementById('imageRegisteredMark');
    if (imageMark) imageMark.classList.add('hidden');

    editingLessonId = null;

    // 🌟 追加：キャンセル時は標準モードに戻す
    if (typeof toggleMaterialType === 'function') toggleMaterialType('standard');

    const btn = document.getElementById('saveMaterialBtn');
    const cancelBtn = document.getElementById('cancelEditBtn');
    const audioMark = document.getElementById('audioRegisteredMark');

    if(btn) {
        btn.innerHTML = "Save to Library";
        btn.classList.replace('bg-blue-600', 'bg-emerald-800');
        btn.classList.replace('hover:bg-blue-700', 'hover:bg-emerald-900');
    }
    if(cancelBtn) {
        cancelBtn.classList.add('hidden');
    }
    if(audioMark) {
        audioMark.classList.add('hidden');
    }

    if (!isSilent && typeof showMsg === 'function') {
        showMsg("キャンセルして新規作成モードに戻りました");
    }
}

async function saveCustomLesson() {
    const title = document.getElementById("customTitle").value.trim();
    const jpnText = document.getElementById("customJpn").value.trim();
    const formUrl = document.getElementById("customFormUrl")?.value.trim() || "";
    const audioFile = document.getElementById("customAudio").files[0];
    
    const langSelect = document.getElementById("customLang");
    const selectedLang = langSelect.value;
    const selectedLangName = langSelect.options[langSelect.selectedIndex].text;

    // 🌟 追加：モードに応じてデータを取得する
    let engText = "";
    let lessonType = window.currentMaterialType || 'standard';
    let dialogueData = [];

    if (lessonType === 'standard') {
        engText = document.getElementById("customEng").value.trim();
        if (!title || !engText) {
            if (typeof showMsg === 'function') showMsg("⚠️ タイトルとテキストは必須です");
            return;
        }
    } else {
        // 会話文モードの場合
        const speakers = document.querySelectorAll('.dialogue-speaker');
        const texts = document.querySelectorAll('.dialogue-text');
        for (let i = 0; i < speakers.length; i++) {
            const spk = speakers[i].value.trim();
            const txt = texts[i].value.trim();
            if (spk || txt) {
                dialogueData.push({ speaker: spk, text: txt });
                // リストのプレビュー表示用にテキストを結合しておく
                engText += `${spk ? spk + ': ' : ''}${txt} `; 
            }
        }
        if (!title || dialogueData.length === 0) {
            if (typeof showMsg === 'function') showMsg("⚠️ タイトルと少なくとも1つのセリフが必要です");
            return;
        }
    }

    const transaction = db.transaction([storeName], "readwrite");
    const store = transaction.objectStore(storeName);

    if (editingLessonId) {
        const getReq = store.get(editingLessonId);
        getReq.onsuccess = () => {
            const lesson = getReq.result;
            lesson.title = title;
            lesson.eng = engText; // リスト表示用
            lesson.jpn = jpnText;
            lesson.formUrl = formUrl || null;
            lesson.lang = selectedLang;
            lesson.langName = selectedLangName;
            
            // 🌟 追加：会話文データとメモ画像を保存
            lesson.type = lessonType;
            lesson.dialogue = dialogueData;
            lesson.memoImage = window.currentMemoImageBase64 || null; 
            
            if (audioFile) lesson.audioBlob = audioFile;
            
            store.put(lesson);
            finishSaveProcess(transaction, "✅ 教材を更新しました！");
        };
    } else {
        const lessonData = {
            title: title, 
            eng: engText, // リスト表示用
            jpn: jpnText,
            formUrl: formUrl || null,
            folderId: null,
            audioBlob: audioFile || null,
            lang: selectedLang, 
            langName: selectedLangName,
            type: lessonType, // 教材の種類
            dialogue: dialogueData, // 会話データ
            memoImage: window.currentMemoImageBase64 || null, // 🌟 追加：メモ画像
            history: [], 
            createdAt: new Date().getTime()
        };
        store.add(lessonData);
        finishSaveProcess(transaction, "✅ 教材を保存しました！");
    }
}

function finishSaveProcess(transaction, msg) {
    transaction.oncomplete = () => {
        if (typeof showMsg === 'function') showMsg(msg);
        cancelEdit(true); 
        loadSavedLessons();
    };
}

function savePracticeLog(lessonId, logData, onComplete) {
    const transaction = db.transaction([storeName], "readwrite");
    const store = transaction.objectStore(storeName);
    const getReq = store.get(lessonId);
    let saved = false;

    getReq.onsuccess = () => {
        const lesson = getReq.result;
        if (!lesson) return;
        window.CopeakDirectSync?.prepareResult(lesson, logData);
        if (!lesson.history) lesson.history = [];
        lesson.history.push(logData);
        lesson.lastPracticed = Date.now();
        store.put(lesson);
        if (currentCustomLesson?.id === lessonId) currentCustomLesson = lesson;
        saved = true;
    };

    transaction.oncomplete = () => {
        if (onComplete) onComplete();
        if (saved) {
            void window.CopeakDirectSync?.onHistorySaved(lessonId, logData).catch(() => {
                if (typeof showMsg === 'function') {
                    showMsg('⚠ 同期は保留中です。端末の空き容量と通信を確認してください');
                }
            });
        }
    };

    transaction.onerror = transaction.onabort = () => {
        if (typeof showMsg === 'function') {
            showMsg('⚠ 音読履歴を保存できません。端末の空き容量を確認してください');
        }
    };
}

function classroomLessonBadge(lesson) {
    if (!lesson.classroomSource || !lesson.classroomAssignmentId) return '';
    const records = (lesson.history || []).map(log => log.classroomSync).filter(Boolean);
    const pending = records.filter(
        record => record.transport === 'direct' && record.status === 'pending'
    ).length;
    const blocked = records.filter(record => record.status === 'blocked').length;
    const label = !lesson.classroomCredentialId
        ? '↗ Classroomから開き直して連携'
        : blocked ? `⚠ ${blocked} results need attention`
        : pending ? `⚠ ${pending} results waiting to sync`
        : records.some(record => record.status === 'synced')
            ? '✓ Classroom Synced' : 'Direct Sync ready';
    return `<div class="mt-2 text-[10px] font-bold text-emerald-700">📗 Classroom Assignment</div>` +
        `<div class="mt-1 text-[10px] text-stone-500" role="status">${label}</div>`;
}

function loadSavedLessons() {
    if(!db)return;
    let transaction;try{transaction=db.transaction([storeName], "readonly")}catch(e){console.warn('[Copeak] Library unavailable',e);return}
    const store = transaction.objectStore(storeName);
    const request = store.getAll();

    request.onsuccess = () => {
        const lessons = request.result;
        lessons.sort((a, b) => b.createdAt - a.createdAt);

        const homeList = document.getElementById("savedLessonsList");
        const sidebarList = document.getElementById("sidebarLessonList");

        if (homeList) {
            homeList.innerHTML = "";
            renderHomeLibrary(lessons, homeList);
        }

        if (sidebarList) {
            sidebarList.innerHTML = "";

            if (lessons.length === 0) {
                sidebarList.innerHTML =
                    `<p class="text-center text-sm text-gray-400 mt-4">空っぽです</p>`;
            } else {
                lessons.forEach(lesson => {
                    const hasAudioIcon = lesson.audioBlob ? '🎵' : '📄';
                    const hasImageIcon = lesson.memoImage
                        ? '<span class="bg-purple-50 text-purple-600 px-2 py-1 rounded-sm ml-1">🖼️</span>'
                        : '';

                    const langDisplay = lesson.langName || '🇺🇸 English (US)';
                    const playCount = lesson.history ? lesson.history.length : 0;
                    const isActive =
                        (currentCustomLesson && currentCustomLesson.id === lesson.id)
                            ? "sidebar-active"
                            : "";

                    const sideCard = document.createElement("div");

                    sideCard.className =
                        `p-3 bg-white border border-stone-200 hover:border-emerald-700 rounded-sm cursor-pointer shadow-sm transition group ${isActive}`;

                    sideCard.innerHTML = `
                        <div class="flex justify-between items-center">
                            <h4 class="font-bold text-sm text-stone-800 group-hover:text-emerald-800 truncate">
                                ${lesson.title}
                            </h4>
                        </div>

                        <div class="flex gap-2 mt-1.5 text-[10px] font-bold text-stone-400 items-center">
                            <span class="bg-[#faf8f5] px-1.5 py-0.5 rounded-sm border border-stone-200">
                                ${langDisplay.split(' ')[0]}
                            </span>
                            <span class="${lesson.audioBlob ? 'text-emerald-600' : ''}">
                                ${hasAudioIcon}
                            </span>
                            ${hasImageIcon}
                            ${playCount > 0
                                ? `<span class="text-yellow-600 ml-auto">★${playCount}</span>`
                                : ''}
                        </div>
                    `;

                    sideCard.innerHTML += classroomLessonBadge(lesson);
                    sideCard.onclick = () => startCustomLesson(lesson);
                    sidebarList.appendChild(sideCard);
                });
            }
        }
    };
}

function renderHomeLibrary(lessons, homeList) {
    const folders = getLibraryFolders();

    const title = document.getElementById('libraryViewTitle');
    const hint = document.getElementById('libraryViewHint');
    const backBtn = document.getElementById('libraryBackBtn');

    if (currentLibraryFolderId === null) {
        if (title) title.textContent = 'Library';
        if (hint) hint.textContent = 'フォルダを選んで教材を開きます';
        if (backBtn) {
            backBtn.classList.add('hidden');
            backBtn.classList.remove('flex');
        }

        folders.forEach(folder => {
            const count = lessons.filter(
                lesson => lesson.folderId === folder.id
            ).length;

            const folderCard = document.createElement('div');

            folderCard.className =
                'p-5 bg-white border border-stone-200 hover:border-emerald-700 rounded-sm cursor-pointer shadow-sm hover:shadow-md transition flex items-center justify-between gap-3';

            folderCard.innerHTML = `
                <div class="flex items-center gap-4 min-w-0">
                    <div class="text-4xl shrink-0">📁</div>

                    <div class="min-w-0">
                        <h3 class="font-extrabold text-base md:text-lg text-stone-800 truncate">
                            ${escapeLibraryHtml(folder.name)}
                        </h3>
                        <p class="text-xs text-stone-400 mt-1">
                            ${count} 教材
                        </p>
                    </div>
                </div>

                <div class="flex items-center gap-1 shrink-0">
                    <button type="button"
                        onclick="renameLibraryFolder(event, '${folder.id}')"
                        class="w-10 h-10 flex items-center justify-center text-stone-400 hover:text-blue-600 hover:bg-blue-50 rounded-sm"
                        title="フォルダ名を変更">
                        ✏️
                    </button>

                    <button type="button"
                        onclick="deleteLibraryFolder(event, '${folder.id}')"
                        class="w-10 h-10 flex items-center justify-center text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-sm"
                        title="フォルダを削除">
                        🗑
                    </button>
                </div>
            `;

            folderCard.onclick = e => {
                if (!e.target.closest('button')) {
                    openLibraryFolder(folder.id);
                }
            };

            homeList.appendChild(folderCard);
        });

        const unfiledCount = lessons.filter(
            lesson => !lesson.folderId
        ).length;

        const unfiledCard = document.createElement('div');

        unfiledCard.className =
            'p-5 bg-stone-50 border border-dashed border-stone-300 hover:border-emerald-700 rounded-sm cursor-pointer transition flex items-center justify-between';

        unfiledCard.innerHTML = `
            <div class="flex items-center gap-4">
                <div class="text-4xl">📂</div>
                <div>
                    <h3 class="font-extrabold text-base md:text-lg text-stone-700">
                        未整理
                    </h3>
                    <p class="text-xs text-stone-400 mt-1">
                        ${unfiledCount} 教材
                    </p>
                </div>
            </div>
        `;

        unfiledCard.onclick = () =>
            openLibraryFolder(UNFILED_FOLDER_ID);

        homeList.appendChild(unfiledCard);
        return;
    }

    let selectedLessons = [];
    let folderName = '未整理';

    if (currentLibraryFolderId === UNFILED_FOLDER_ID) {
        selectedLessons = lessons.filter(lesson => !lesson.folderId);
    } else {
        const folder = folders.find(
            f => f.id === currentLibraryFolderId
        );

        if (!folder) {
            currentLibraryFolderId = null;
            loadSavedLessons();
            return;
        }

        folderName = folder.name;

        selectedLessons = lessons.filter(
            lesson => lesson.folderId === currentLibraryFolderId
        );
    }

    if (title) title.textContent = folderName;
    if (hint) hint.textContent = `${selectedLessons.length} 教材`;
    if (backBtn) {
        backBtn.classList.remove('hidden');
        backBtn.classList.add('flex');
    }

    if (selectedLessons.length === 0) {
        homeList.innerHTML = `
            <div class="col-span-full text-center py-12 bg-white border border-dashed border-stone-300 rounded-sm">
                <div class="text-4xl mb-3">📭</div>
                <p class="font-bold text-stone-500">このフォルダは空です</p>
            </div>
        `;
        return;
    }

    selectedLessons.forEach(lesson => {
        createHomeLessonCard(lesson, homeList);
    });
}

function createHomeLessonCard(lesson, homeList) {

    const hasAudioIcon =
        lesson.audioBlob
            ? '🎵'
            : '📄';

    const hasImageIcon =
        lesson.memoImage
            ? '<span class="bg-purple-50 text-purple-600 px-2 py-1 rounded-sm ml-1">🖼️</span>'
            : '';

    const langDisplay =
        lesson.langName ||
        '🇺🇸 English (US)';

    const playCount =
        lesson.history
            ? lesson.history.length
            : 0;

    const badgeHtml =
        playCount > 0
            ? `
                <span class="
                    lesson-play-count
                    bg-yellow-100
                    text-yellow-700
                    px-2 py-0.5
                    rounded
                    text-[10px]
                    font-black
                    shrink-0
                ">
                    ★ ${playCount}回
                </span>
            `
            : '';

    const homeCard =
        document.createElement(
            "div"
        );

    homeCard.className =
        "home-lesson-card " +
        "relative " +
        "p-3 md:p-5 " +
        "bg-white " +
        "border border-gray-100 " +
        "hover:border-emerald-700 " +
        "rounded-sm " +
        "cursor-pointer " +
        "shadow-sm hover:shadow-md " +
        "transition group " +
        "flex justify-between " +
        "items-start md:items-center";

    homeCard.innerHTML = `

        <div class="
            flex-1
            min-w-0
            overflow-hidden
            pr-2 md:pr-3
        ">

            <div class="
                flex
                items-start
                gap-2
            ">

                <h3 class="
                    home-lesson-title
                    min-w-0
                    flex-1
                    font-extrabold
                    text-base md:text-lg
                    text-stone-800
                    group-hover:text-emerald-800
                    transition-colors
                ">
                    ${lesson.title}
                </h3>

                ${badgeHtml}

            </div>


            <div class="
                flex
                gap-2
                mt-2 md:mt-3
                text-[11px]
                font-bold
                text-stone-500
                items-center
            ">

                <span class="
                    bg-stone-100
                    px-2 py-1
                    rounded-sm
                    text-stone-600
                ">
                    ${langDisplay.split(' ')[0]}
                </span>

                <span class="
                    bg-emerald-50
                    text-emerald-600
                    px-2 py-1
                    rounded-sm
                ">
                    ${hasAudioIcon}
                </span>

                ${hasImageIcon}

            </div>

        </div>


        <!-- PC / iPad -->
        <div class="
            hidden sm:flex
            flex-col md:flex-row
            gap-1
            shrink-0
        ">

            <button
                onclick="
                    openMoveLessonModal(
                        event,
                        ${lesson.id}
                    )
                "
                class="
                    p-2 md:p-3
                    text-stone-300
                    hover:text-emerald-700
                    hover:bg-emerald-50
                    rounded-sm
                    transition
                "
                title="フォルダを移動"
            >
                📁
            </button>

            <button
                onclick="
                    editLesson(
                        event,
                        ${lesson.id}
                    )
                "
                class="
                    p-2 md:p-3
                    text-stone-300
                    hover:text-blue-600
                    hover:bg-blue-50
                    rounded-sm
                    transition
                "
                title="編集"
            >
                ✏️
            </button>

            <button
                onclick="
                    deleteLesson(
                        event,
                        ${lesson.id}
                    )
                "
                class="
                    p-2 md:p-3
                    text-stone-300
                    hover:text-red-500
                    hover:bg-red-50
                    rounded-sm
                    transition
                "
                title="削除"
            >
                🗑
            </button>

        </div>


        <!-- Smartphone -->
        <div class="
            sm:hidden
            relative
            shrink-0
        ">

            <button
                type="button"
                onclick="
                    toggleLessonActionMenu(
                        event,
                        ${lesson.id}
                    )
                "
                class="
                    w-9 h-9
                    flex
                    items-center
                    justify-center
                    text-xl
                    font-black
                    text-stone-500
                    bg-stone-50
                    border
                    border-stone-200
                    rounded-full
                "
                aria-label="教材メニュー"
            >
                ⋯
            </button>


            <div
                id="lessonActionMenu-${lesson.id}"
                class="
                    lesson-action-menu
                    hidden
                    absolute
                    right-0
                    top-10
                    z-50
                    w-40
                    bg-white
                    border
                    border-stone-200
                    rounded-sm
                    shadow-xl
                    overflow-hidden
                "
            >

                <button
                    type="button"
                    onclick="
                        openMoveLessonModal(
                            event,
                            ${lesson.id}
                        )
                    "
                    class="
                        w-full
                        px-4 py-3
                        text-left
                        text-xs
                        font-bold
                        text-stone-700
                        hover:bg-stone-50
                    "
                >
                    📁 フォルダを移動
                </button>

                <button
                    type="button"
                    onclick="
                        editLesson(
                            event,
                            ${lesson.id}
                        )
                    "
                    class="
                        w-full
                        px-4 py-3
                        text-left
                        text-xs
                        font-bold
                        text-stone-700
                        hover:bg-stone-50
                    "
                >
                    ✏️ 教材を編集
                </button>

                <button
                    type="button"
                    onclick="
                        deleteLesson(
                            event,
                            ${lesson.id}
                        )
                    "
                    class="
                        w-full
                        px-4 py-3
                        text-left
                        text-xs
                        font-bold
                        text-red-600
                        hover:bg-red-50
                    "
                >
                    🗑 教材を削除
                </button>

            </div>

        </div>
    `;


        const classroomBadge = document.createElement('div');
    classroomBadge.innerHTML = classroomLessonBadge(lesson);
    homeCard.firstElementChild.appendChild(classroomBadge);

homeCard.onclick =
        e => {

            if (
                !e.target.closest(
                    'button'
                )
            ) {

                startCustomLesson(
                    lesson
                );
            }
        };


    homeList.appendChild(
        homeCard
    );
}

function toggleLessonActionMenu(
    event,
    lessonId
) {

    event.stopPropagation();


    const targetId =
        `lessonActionMenu-${lessonId}`;


    document
        .querySelectorAll(
            '.lesson-action-menu'
        )
        .forEach(
            menu => {

                if (
                    menu.id !==
                    targetId
                ) {

                    menu.classList.add(
                        'hidden'
                    );
                }
            }
        );


    const menu =
        document.getElementById(
            targetId
        );


    if (!menu) {
        return;
    }


    menu.classList.toggle(
        'hidden'
    );
}

// ==========================================
// Home Lesson Card
// 3点メニューを外側タップで閉じる
// ==========================================

document.addEventListener(
    'click',
    event => {

        if (
            event.target.closest(
                '.lesson-action-menu'
            )
        ) {
            return;
        }

        if (
            event.target.closest(
                'button[aria-label="教材メニュー"]'
            )
        ) {
            return;
        }

        document
            .querySelectorAll(
                '.lesson-action-menu'
            )
            .forEach(
                menu => {
                    menu.classList.add(
                        'hidden'
                    );
                }
            );
    }
);

function deleteLesson(event, id) {
    event.stopPropagation(); 
    if(!confirm("本当にこの教材を削除しますか？\n（学習記録もすべて消去されます）")) return;
    const transaction = db.transaction([storeName], "readwrite");
    const store = transaction.objectStore(storeName);
    store.delete(id);
    transaction.oncomplete = () => { showMsg("🗑 削除しました"); loadSavedLessons(); };
}

function startCustomLesson(lesson) {

    currentCustomLesson = lesson;


    // ==========================================
    // Copeak Classroom Context
    // ==========================================

    if (
        lesson?.classroomSource &&
        lesson?.classroomAssignmentId
    ) {

        window.__copeakClassroomContext = {

            assignmentId:
                lesson.classroomAssignmentId,

            classroomOrigin:
                lesson.classroomOrigin || ''

        };

        console.log(
            '[Copeak Classroom] active assignment',
            window.__copeakClassroomContext
        );

    } else {

        window.__copeakClassroomContext =
            null;
    }


    loadSavedLessons();

    if (
        typeof openLearningScreen ===
        'function'
    ) {

        openLearningScreen(
            lesson
        );
    }
    void window.CopeakDirectSync?.onLessonOpened(lesson).catch(() => {
        if (typeof showMsg === 'function') {
            showMsg('⚠ Classroom同期データを確認できません');
        }
    });
}

// ==========================================
// Copeak Classroom Audio Cache
// Classroomの一時URLからMP3を取得し、
// IndexedDBへ保存できるBlobに変換する
// ==========================================

async function fetchClassroomAudioBlob(
    audioUrl
) {

    if (!audioUrl) {
        return null;
    }

    try {

        const response =
            await fetch(
                audioUrl
            );

        if (!response.ok) {

            throw new Error(
                `Audio download failed (${response.status})`
            );
        }

        const blob =
            await response.blob();

        if (
            !blob ||
            blob.size <= 0
        ) {

            throw new Error(
                'Downloaded audio is empty.'
            );
        }

        return blob;

    } catch (error) {

        console.warn(
            '[Copeak Classroom] audio cache failed:',
            error
        );

        return null;
    }
}


// ==========================================
// Copeak Classroom Image Cache
// Classroomの期限付き画像URLを取得して
// memoImage用Data URLとしてIndexedDBへ保存
// ==========================================

async function fetchClassroomImageDataUrl(
    imageUrl
) {

    if (!imageUrl) {
        return null;
    }


    try {

        const response =
            await fetch(
                imageUrl
            );


        if (!response.ok) {

            throw new Error(
                `Image download failed (${response.status})`
            );
        }


        const blob =
            await response.blob();


        if (
            !blob ||
            blob.size <= 0
        ) {

            throw new Error(
                'Downloaded image is empty.'
            );
        }


        if (
            !String(
                blob.type || ''
            ).startsWith(
                'image/'
            )
        ) {

            throw new Error(
                'Downloaded file is not an image.'
            );
        }


        return await new Promise(
            (resolve, reject) => {

                const reader =
                    new FileReader();


                reader.onload =
                    () =>
                        resolve(
                            reader.result
                        );


                reader.onerror =
                    () =>
                        reject(
                            reader.error
                        );


                reader.readAsDataURL(
                    blob
                );
            }
        );

    } catch (
        error
    ) {

        console.warn(
            '[Copeak Classroom] image cache failed:',
            error
        );


        return null;
    }
}


async function checkUrlParameters() {
    const urlParams = new URLSearchParams(window.location.search);

    // ★ Quick Share: ?l=XXXXXXXXXX
    if (urlParams.has('l')) {
        const shareId = urlParams.get('l')?.trim();
        if (!shareId) return;

        try {
            // まず端末内に同じQuick Share教材があるか確認
            const lessons = await new Promise((resolve, reject) => {
                const tx = db.transaction([storeName], "readonly");
                const req = tx.objectStore(storeName).getAll();
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });

            const existingLesson = lessons.find(lesson => lesson.sourceShareId === shareId);

            // すでに保存済みならAppwriteへアクセスしない
            if (existingLesson) {
                window.history.replaceState({}, document.title, window.location.pathname);
                if (typeof showMsg === 'function') showMsg("このQuick Share教材はすでにLibraryにあります");
                startCustomLesson(existingLesson);
                return;
            }

            if (typeof window.fetchQuickShareLesson !== 'function') {
                throw new Error("quickshare_not_ready");
            }

            // Appwriteから取得
            const result = await window.fetchQuickShareLesson(shareId);

            // quickshare.jsが { ok:false, reason:"..." } を返す場合
            if (result?.ok === false) {
                throw new Error(result.reason || "quickshare_failed");
            }

            // { ok:true, lesson:{...} } と lesson直返しの両方に対応
            const cloudLesson = result?.lesson || result;
            if (!cloudLesson) throw new Error("not_found");

            // Dialogue復元
            let dialogueData = [];
            if (cloudLesson.dialogueJson) {
                try {
                    dialogueData = JSON.parse(cloudLesson.dialogueJson);
                } catch (e) {
                    console.error("Dialogue parse error", e);
                }
            } else if (Array.isArray(cloudLesson.dialogue)) {
                dialogueData = cloudLesson.dialogue;
            }

            let classroomMemoImage =
            null;


        if (
            classroomSource &&
            imageUrl
        ) {

            classroomMemoImage =
                await fetchClassroomImageDataUrl(
                    imageUrl
                );
        }


        const newLessonData = {
                title: "🔗 " + (cloudLesson.title || "Shared Lesson"),
                eng: cloudLesson.eng || "",
                jpn: cloudLesson.jpn || "",
                audioBlob: null,
                audioUrl: null,
                lang: cloudLesson.lang || "en-US",
                langName: "🌐 Shared Material",
                formUrl: cloudLesson.formUrl || null,
                type: cloudLesson.type || "standard",
                dialogue: dialogueData,
                memoImage: null,
                sourceShareId: shareId,
                history: [],
                createdAt: Date.now()
            };

            // IndexedDBへ保存
            const newId = await new Promise((resolve, reject) => {
                const tx = db.transaction([storeName], "readwrite");
                const req = tx.objectStore(storeName).add(newLessonData);
                req.onsuccess = e => resolve(e.target.result);
                req.onerror = () => reject(req.error);
            });

            newLessonData.id = newId;

            // URLから ?l=... を消す
            window.history.replaceState({}, document.title, window.location.pathname);

            if (typeof showMsg === 'function') {
                showMsg("📥 Quick Share教材をLibraryに追加しました！");
            }

            loadSavedLessons();
            startCustomLesson(newLessonData);

        } catch (e) {
            console.error("Quick Share receive error:", e);

            const errorText = `${e?.message || ""} ${e?.reason || ""}`.toLowerCase();

            let message = "Quick Share教材を読み込めませんでした";

            if (errorText.includes("expired")) {
                message = "このQuick Shareリンクは期限切れです";
            } else if (
                errorText.includes("not_found") ||
                errorText.includes("not found")
            ) {
                message = "共有教材が見つかりません";
            }

            if (typeof showMsg === 'function') showMsg(message);
        }

        return;
    }

    // ★ Classic Share: ここから下は従来機能
    if (urlParams.has('eng')) {
        const title = urlParams.get('title') || 'Shared Lesson';
        const engText = urlParams.get('eng');
        const lang = urlParams.get('lang') || 'en-US';
        const formUrl = urlParams.get('form') || null;
        const audioUrl = urlParams.get('audioUrl') || null;
        const imageUrl = urlParams.get('image_url') || null;
        const jpnText = urlParams.get('jpn') || "先生からの共有教材です。";
        // ==========================================
// YouTube Clip
// Copeak Classroom
// ==========================================

const rawYoutubeId =
    urlParams.get(
        'youtube_id'
    );


const youtubeVideoId =
    /^[A-Za-z0-9_-]{11}$/.test(
        rawYoutubeId || ''
    )
        ? rawYoutubeId
        : null;


const youtubeStartRaw =
    urlParams.get(
        'youtube_start'
    );


const youtubeEndRaw =
    urlParams.get(
        'youtube_end'
    );


let youtubeStartSeconds =
    null;

let youtubeEndSeconds =
    null;


if (youtubeVideoId) {

    const parsedStart =
        Number(
            youtubeStartRaw
        );


    youtubeStartSeconds =
        (
            youtubeStartRaw !== null &&
            Number.isFinite(
                parsedStart
            ) &&
            parsedStart >= 0
        )
            ? parsedStart
            : 0;


    const parsedEnd =
        Number(
            youtubeEndRaw
        );


    if (
        youtubeEndRaw !== null &&
        Number.isFinite(
            parsedEnd
        ) &&
        parsedEnd >
            youtubeStartSeconds
    ) {

        youtubeEndSeconds =
            parsedEnd;
    }
}


const youtubeLoop =
    youtubeVideoId
        ? urlParams.get(
            'youtube_loop'
        ) === '1'
        : false;

                // ==========================================
        // Copeak Classroom information
        // ==========================================
        const classroomAssignmentId =
            urlParams.get('classroom_assignment');

        const classroomOrigin =
            urlParams.get('classroom_origin');
        const classroomStudentId = urlParams.get('classroom_student');
        const classroomPracticePolicy = {
            practiceMode: urlParams.get('practice_mode') || 'free',
            modeLocked: urlParams.get('mode_locked') === '1',
            pacedTargetWpm: urlParams.has('paced_target_wpm')
                ? Number(urlParams.get('paced_target_wpm')) : null,
            vanishLevel: urlParams.has('vanish_level')
                ? Number(urlParams.get('vanish_level')) : null
        };

        const classroomSource =
            urlParams.get('source') ===
            'copeak-classroom';

        const lessonType = urlParams.get('type') || 'standard';
        let dialogueData = [];

        if (urlParams.has('dialogue')) {
            try {
                dialogueData = JSON.parse(urlParams.get('dialogue'));
            } catch(e) {
                console.error("Dialogue parse error");
            }
        }

        window.history.replaceState({}, document.title, window.location.pathname);

                // ==========================================
        // Library内の教材を先に確認
        // ==========================================

        const lessons =
            await new Promise(
                (resolve, reject) => {

                    const tx =
                        db.transaction(
                            [storeName],
                            "readonly"
                        );

                    const store =
                        tx.objectStore(
                            storeName
                        );

                    const request =
                        store.getAll();


                    request.onsuccess =
                        () => {

                            resolve(
                                request.result || []
                            );
                        };


                    request.onerror =
                        () => {

                            reject(
                                request.error
                            );
                        };
                }
            );


        const sharedTitle =
            "🔗 " + title;


        // ==========================================
        // 既存教材を探す
        //
        // Classroomの場合は assignment ID を優先
        // 通常Shareの場合はタイトル＋英文
        // ==========================================

        const existingLesson =
            (
                classroomSource &&
                classroomAssignmentId
            )

                ? lessons.find(
                    lesson =>
                        lesson.classroomSource === true &&
                        lesson.classroomAssignmentId === classroomAssignmentId &&
                        (!classroomStudentId || !lesson.classroomStudentId ||
                         lesson.classroomStudentId === classroomStudentId)
                ) || (() => {
                    // Upgrade only one exact matching old material.
                    const candidates = lessons.filter(
                        lesson => !lesson.classroomAssignmentId &&
                            lesson.title === sharedTitle &&
                            lesson.eng === engText
                    );
                    return candidates.length === 1 ? candidates[0] : null;
                })()

                : lessons.find(
                    lesson =>
                        lesson.title ===
                            sharedTitle &&
                        lesson.eng ===
                            engText
                );


        // ==========================================
        // 既存教材がある場合
        // ==========================================

        if (existingLesson) {

                        existingLesson.title =
                sharedTitle;

            existingLesson.eng =
                engText;

            existingLesson.formUrl =
                formUrl;

            existingLesson.lang =
                lang;


            if (
                urlParams.has(
                    'jpn'
                )
            ) {

                existingLesson.jpn =
                    jpnText;
            }


            existingLesson.type =
                lessonType;





            existingLesson.youtubeVideoId =


                youtubeVideoId;



            existingLesson.youtubeStartSeconds =


                youtubeVideoId


                    ? youtubeStartSeconds


                    : null;



            existingLesson.youtubeEndSeconds =


                youtubeVideoId


                    ? youtubeEndSeconds


                    : null;



            existingLesson.youtubeLoop =


                youtubeVideoId


                    ? youtubeLoop


                    : false;
            if (
                dialogueData.length > 0
            ) {

                existingLesson.dialogue =
                    dialogueData;
            }


            let imageWasDownloaded =
                false;


            // ======================================
            // Classroom Support Image
            // ======================================

            if (
                classroomSource
            ) {

                if (
                    imageUrl
                ) {

                    const downloadedImage =
                        await fetchClassroomImageDataUrl(
                            imageUrl
                        );


                    if (
                        downloadedImage
                    ) {

                        existingLesson.memoImage =
                            downloadedImage;

                        imageWasDownloaded =
                            true;
                    }

                } else {

                    // Classroom側で画像が削除された場合は
                    // Copeak側にも反映
                    existingLesson.memoImage =
                        null;
                }
            }


            let audioWasDownloaded =
                false;


            // ======================================
            // Copeak Classroom
            // ======================================

            if (classroomSource) {

                existingLesson.classroomAssignmentId =
                    classroomAssignmentId;

                existingLesson.classroomOrigin =
                    classroomOrigin;

                existingLesson.classroomSource =
                    true;
                existingLesson.classroomStudentId =
                    classroomStudentId || existingLesson.classroomStudentId || null;
                existingLesson.classroomPracticePolicy = classroomPracticePolicy;


                // ==================================
                // まだBlob保存されていない場合のみ
                // R2からMP3を取得
                // ==================================

                if (
                    audioUrl &&
                    !existingLesson.audioBlob
                ) {

                    const downloadedBlob =
                        await fetchClassroomAudioBlob(
                            audioUrl
                        );


                    if (downloadedBlob) {

                        existingLesson.audioBlob =
                            downloadedBlob;

                        existingLesson.audioUrl =
                            null;

                        audioWasDownloaded =
                            true;

                    } else {

                        // Blob取得に失敗した場合だけ
                        // 今回の一時URLを残す
                        existingLesson.audioUrl =
                            audioUrl;
                    }

                } else if (
                    existingLesson.audioBlob
                ) {

                    // すでに端末保存済みなら
                    // 期限付きURLは不要
                    existingLesson.audioUrl =
                        null;
                }


            } else if (audioUrl) {

                // ==================================
                // 従来のClassic Share
                // 今まで通りURLを利用
                // ==================================

                existingLesson.audioUrl =
                    audioUrl;
            }


            // ======================================
            // IndexedDBへ更新保存
            // ======================================

            await new Promise(
                (resolve, reject) => {

                    const tx =
                        db.transaction(
                            [storeName],
                            "readwrite"
                        );

                    const store =
                        tx.objectStore(
                            storeName
                        );


                    const latest = store.get(existingLesson.id);
                    latest.onsuccess = () => {
                        if (latest.result) {
                            // Preserve history updated while media was loading.
                            existingLesson.history = latest.result.history || [];
                            existingLesson.lastPracticed = latest.result.lastPracticed;
                        }
                        store.put(existingLesson);
                    };


                    tx.oncomplete =
                        () => resolve();


                    tx.onerror =
                        () =>
                            reject(
                                tx.error
                            );


                    tx.onabort =
                        () =>
                            reject(
                                tx.error
                            );
                }
            );


            if (
                typeof showMsg ===
                'function'
            ) {

                if (
                    audioWasDownloaded
                ) {

                    showMsg(
                        "🎧 Classroom音声を端末に保存しました"
                    );

                } else {

                    showMsg(
                        "この共有教材はすでにLibraryにあります"
                    );
                }
            }


            startCustomLesson(
                existingLesson
            );


            return;
        }


        // ==========================================
        // 新規教材
        // ==========================================

        let classroomAudioBlob =
            null;


        if (
            classroomSource &&
            audioUrl
        ) {

            classroomAudioBlob =
                await fetchClassroomAudioBlob(
                    audioUrl
                );
        }


        const newLessonData = {

            title:
                sharedTitle,

            eng:
                engText,

            jpn:
                jpnText,


            // Classroomの場合は
            // ダウンロードしたBlobを保存
            audioBlob:
                classroomSource
                    ? classroomAudioBlob
                    : null,


            // Blob取得成功時は
            // 期限付きURLを保存しない
            audioUrl:
                (
                    classroomSource &&
                    classroomAudioBlob
                )
                    ? null
                    : audioUrl,


            lang:
                lang,

            langName:
                "🌐 Shared Material",

            formUrl:
                formUrl,

            type:
                lessonType,

            dialogue:
                dialogueData,


            // ======================================
            // Copeak Classroom
            // ======================================

            classroomAssignmentId:
                classroomSource
                    ? classroomAssignmentId
                    : null,

            classroomOrigin:
                classroomSource
                    ? classroomOrigin
                    : null,

            classroomSource:
                classroomSource,
            classroomStudentId: classroomSource ? classroomStudentId : null,
            classroomPracticePolicy: classroomSource ? classroomPracticePolicy : null,


            youtubeVideoId: youtubeVideoId,

            youtubeStartSeconds:
                youtubeVideoId
                    ? youtubeStartSeconds
                    : null,

            youtubeEndSeconds:
                youtubeVideoId
                    ? youtubeEndSeconds
                    : null,

            youtubeLoop:
                youtubeVideoId
                    ? youtubeLoop
                    : false,

            memoImage:
                classroomSource
                    ? classroomMemoImage
                    : null,

            history:
                [],

            createdAt:
                Date.now()
        };


        // ==========================================
        // IndexedDBへ新規保存
        // ==========================================

        const newId =
            await new Promise(
                (resolve, reject) => {

                    const tx =
                        db.transaction(
                            [storeName],
                            "readwrite"
                        );

                    const store =
                        tx.objectStore(
                            storeName
                        );

                    const request =
                        store.add(
                            newLessonData
                        );


                    let savedId =
                        null;


                    request.onsuccess =
                        event => {

                            savedId =
                                event.target.result;
                        };


                    tx.oncomplete =
                        () =>
                            resolve(
                                savedId
                            );


                    tx.onerror =
                        () =>
                            reject(
                                tx.error
                            );


                    tx.onabort =
                        () =>
                            reject(
                                tx.error
                            );
                }
            );


        newLessonData.id =
            newId;


        if (
            typeof showMsg ===
            'function'
        ) {

            if (
                classroomAudioBlob
            ) {

                showMsg(
                    "🎧 Classroom教材と音声を端末に保存しました"
                );

            } else {

                showMsg(
                    "📥 共有教材をLibraryに追加しました！"
                );
            }
        }


        loadSavedLessons();


        startCustomLesson(
            newLessonData
        );
    }
}

// アプリ起動時の処理（URLチェックを最後に追加）
window.addEventListener('DOMContentLoaded', async () => {
    try { 
        await initDB(); 
        // ==========================================
// Past Practice Bonus
// 過去の音読回数 × 10SP
// 初回のみ
// ==========================================

if (
    window.CopeakRewardsStorage
        ?.importPastPracticeBonus
) {

    const bonusResult =
        await window
            .CopeakRewardsStorage
            .importPastPracticeBonus(
                db,
                storeName
            );


    if (
        bonusResult?.imported &&
        bonusResult.bonusSP > 0
    ) {

        if (
            typeof showMsg ===
            "function"
        ) {

            showMsg(
                `🎁 Past Practice Bonus！ ${bonusResult.pastReads}回 × 10SP = +${bonusResult.bonusSP} SP`
            );
        }
    }
}
        
        injectPresetLessons(); // ★追加：ここでサンプル教材の補充スイッチをオンにします！
        
        loadSavedLessons(); 
        checkUrlParameters(); // ← URLにデータがあればここで保存処理が走ります
    } 
    catch (e) { alert("エラー: 保存機能が利用できません。"); }
});

// ==========================================
// ★変更: 常にサンプルを表示する（足りないものだけ自動補充）
// ==========================================
async function injectPresetLessons() {
    // 1. まず現在のMy Libraryのデータをすべて取得する
    const getExistingLessons = () => {
        return new Promise((resolve) => {
            const tx = db.transaction([storeName], "readonly");
            const store = tx.objectStore(storeName);
            const req = store.getAll();
            req.onsuccess = () => resolve(req.result);
        });
    };

    const existingLessons = await getExistingLessons();

    // 2. 常に表示させたいサンプル教材のリスト
    const presetDataList = [
        {
            title: "🍎 (sample) Steve Jobs - Stanford Speech",
            eng: "I am honored to be with you today at your commencement from one of the finest universities in the world. I never graduated from college. Truth be told, this is the closest I've ever gotten to a college graduation. Today I want to tell you three stories from my life. That's it. No big deal. Just three stories.",
            jpn: "本日は、世界最高峰の大学の一つである皆さんの卒業式に同席でき、大変光栄に思います。私は大学を卒業したことがありません。実を言うと、これが私にとって最も大学の卒業式に近づいた瞬間です。今日は、私の人生から3つの物語をお話ししたいと思います。それだけです。大したことではありません。ただの3つの物語です。",
            lang: "en-US",
            langName: "🇺🇸 English (US)",
            audioPath: './audio/jobs.mp3', // 後でダウンロードするファイルの場所
            history: [],
            createdAt: Date.now()
        },
        {
            title: "🕊️ (sample) Malala Yousafzai - UN Speech",
            eng: "On the 9th of October 2012, the Taliban shot me on the left side of my forehead. They shot my friends too. They thought that the bullets would silence us. But they failed.",
            jpn: "2012年10月9日、タリバンは私の額の左側を撃ちました。私の友人たちも撃たれました。彼らは銃弾で私たちを沈黙させられると考えたのです。しかし、彼らは失敗しました。",
            lang: "en-US",
            langName: "🇺🇸 English (US)",
            audioPath: './audio/malala.mp3',
            history: [],
            createdAt: Date.now() - 1000 
        },
        {
            title: "🌍 (sample) Introduction to SDGs",
            eng: "The Sustainable Development Goals are a call for action by all countries to promote prosperity while protecting the planet. They recognize that ending poverty must go hand-in-hand with strategies that build economic growth and address a range of social needs including education, health, social protection, and job opportunities, while tackling climate change and environmental protection.",
            jpn: "持続可能な開発目標（SDGs）は、地球を保護しながら繁栄を促進するための、すべての国による行動への呼びかけです。貧困を終わらせるには、気候変動や環境保護に取り組みながら、教育、健康、社会的保護、雇用の機会など、さまざまな社会的ニーズに対処し、経済成長を構築する戦略と連携しなければならないことを認識しています。",
            lang: "en-US",
            langName: "🇺🇸 English (US)",
            audioPath: './audio/sdgs.mp3',
            history: [],
            createdAt: Date.now() - 2000
        },
        {
            title: "☀️ (sample) The North Wind and the Sun",
            eng: "The North Wind and the Sun had a quarrel about which of them was the stronger. While they were disputing with much heat and bluster, a Traveler passed along the road wrapped in a cloak.",
            jpn: "北風と太陽が、どちらが強いかで言い争いをしていました。彼らが熱く激しく議論していると、マントに包まった旅人が道を通りかかりました。",
            lang: "en-US",
            langName: "🇺🇸 English (US)",
            audioPath: './audio/northwind.mp3',
            history: [],
            createdAt: Date.now() - 3000
        },
        {
            id: "arena-task-taylor-01",
            title: "🏆 (NCC課題) Taylor Swift NYU Speech 2022",
            eng: `My experience has been that my mistakes led to the best things in my life. And being embarrassed when you mess up is part of the human experience. Getting back up, dusting yourself off, and seeing who still wants to hang out with you afterwards and laugh about it, that's a gift. The times I was told no, or wasn't included, wasn't chosen, didn't win, didn't make the cut... looking back, it really feels like those moments were as important, if not more crucial, than the moments I was told yes. I'm trying to tell you that losing things doesn't just mean losing. A lot of the time when we lose things, we gain things too.\n\nSometimes the right thing to do is to throw out the old schools of thought in the name of progress and reform. Sometimes the right thing to do is to sit and listen to the wisdom of those who have come before us. How will you know what the right choice is in these crucial moments? You won't. How do I give advice to this many people about their life choices? I won't. The scary news is you're on your own now. But the cool news is you're on your own now.\n\nI leave you with this: We are led by our gut instincts, our intuition, our desires and fears, our scars and our dreams. And you will screw it up sometimes. So will I. And when I do, you will most likely read about it on the internet anyway. Hard things will happen to us. We will recover. We will learn from it. We will grow more resilient because of it. And as long as we are fortunate enough to be breathing, we will breathe in, breathe through, breathe deep, and breathe out.`,
            jpn: `私の経験上、間違いが人生の最高の物事につながりました。失敗して恥ずかしい思いをすることは、人間の経験の一部です。立ち上がり、土埃を払い落とし、その後でも誰が自分と一緒にいて笑い合ってくれるかを確認すること、それは神様からの贈り物です。私が「ノー」と言われたとき、仲間に入れてもらえなかったとき、選ばれなかったとき、勝てなかったとき、合格しなかったとき…振り返ってみると、そうした瞬間は、「イエス」と言われた瞬間と同じくらい、あるいはそれ以上に重要だったと心から感じます。私が伝えたいのは、失うことは単に失うことだけを意味しないということです。多くの場合、私たちは何かを失うとき、同時に何かを得ているのです。\n\n進歩と改革の名の下に、古い考え方を捨てるのが正しいこともあります。また、先人たちの知恵に腰を下ろして耳を傾けるのが正しいこともあります。このような重要な瞬間に、どうやって正しい選択が分かるのでしょうか？ 分かりません。こんなに多くの人たちの人生の選択について、どうやってアドバイスをすればいいのでしょうか？ しません。怖いお知らせは、皆さんはもう自分一人だということです。でも、素晴らしいお知らせは、皆さんはもう自分一人だということです。\n\n最後にこの言葉を残します。私たちは、直感や直観、欲望や恐れ、傷跡や夢に導かれています。そして、皆さんも時に失敗するでしょう。私も失敗します。そして私が失敗したときは、どうせ皆さんはインターネットでそれを読むことになるでしょう。私たちにはつらいことも起こります。しかし、私たちは立ち直ります。そこから学びます。そこからさらに強い回復力を身につけます。そして、息をする幸運に恵まれている限り、私たちは息を吸い、息を通し、深く息をし、そして息を吐きます。`,
            lang: "en-US",
            langName: "🇺🇸 English (US)",
            audioPath: "taylor.mp3", 
            history: [],
            createdAt: Date.now()
        },
        {
            title: "🗣️ (sample) Conversation: New Job",
            type: "dialogue", 
            eng: "Nick: How's the new job going, Mackenzie? Mackenzie: I'm finding it hard, actually. Nick: Are things hectic there? Mackenzie: Not really. The workload's probably lighter than in my last job. It's the overall atmosphere that's the problem. Nick: What's wrong with it? Mackenzie: Everyone's extremely competitive, and there's constant tension between teams, especially among the managers. Nick: That sounds tough.",
            jpn: "ニック: 新しい仕事の調子はどう、マッケンジー？\nマッケンジー: 実は、結構大変なんだよね。\nニック: あちこちバタバタして忙しい感じ？\nマッケンジー: いや、そうでもないかな。仕事量はたぶん前の仕事より少ないくらい。問題なのは、全体の雰囲気なんだ。\nニック: 雰囲気の何が悪いの？\nマッケンジー: みんなものすごく競争心が強くて、チーム間に常に緊張感があるんだよ。特にマネージャーたちの間でね。\nニック: それはきつそうだね。",
            lang: "en-US",
            langName: "🇺🇸 English (US)",
            audioPath: './audio/conversation.mp3', 
            dialogue: [
                { speaker: "Nick", text: "How's the new job going, Mackenzie?" },
                { speaker: "Mackenzie", text: "I'm finding it hard, actually." },
                { speaker: "Nick", text: "Are things hectic there?" },
                { speaker: "Mackenzie", text: "Not really. The workload's probably lighter than in my last job. It's the overall atmosphere that's the problem." },
                { speaker: "Nick", text: "What's wrong with it?" },
                { speaker: "Mackenzie", text: "Everyone's extremely competitive, and there's constant tension between teams, especially among the managers." },
                { speaker: "Nick", text: "That sounds tough." }
            ],
            history: [],
            createdAt: Date.now() - 5000 
        }
    ];
     // ★ (sample) 教材は最初から「サンプル教材」フォルダへ
    presetDataList.forEach(preset => {
        if (preset.title && preset.title.includes('(sample)')) {
            preset.folderId = SAMPLE_FOLDER_ID;
            preset.isPreset = true;
        }
    });

        // ★ 既存ユーザーのサンプル教材も「サンプル教材」へ自動移動
    const sampleLessonsToMove = existingLessons.filter(lesson =>
        lesson.title &&
        lesson.title.includes('(sample)') &&
        lesson.folderId !== SAMPLE_FOLDER_ID
    );

    if (sampleLessonsToMove.length > 0) {
        await new Promise((resolve, reject) => {
            const tx = db.transaction([storeName], 'readwrite');
            const store = tx.objectStore(storeName);

            sampleLessonsToMove.forEach(lesson => {
                lesson.folderId = SAMPLE_FOLDER_ID;
                lesson.isPreset = true;
                store.put(lesson);
            });

            tx.oncomplete = resolve;
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
        });
    }

    // Existing students already have sample records. Make an unavailable
    // bundled narration available via URL without replacing any user recording,
    // note, scores or past lesson progress. Do not re-fetch on every visit.
    const presetUrlByTitle = new Map(presetDataList.map(p => [p.title, p.audioPath]));
    const sampleAudioRepairs = existingLessons
      .filter(l => presetUrlByTitle.has(l.title) && !l.audioBlob && !l.audioUrl)
      .map(l => ({ ...l, audioUrl: presetUrlByTitle.get(l.title) }));
    if (sampleAudioRepairs.length) {
      await new Promise((resolve,reject)=>{
        const tx=db.transaction([storeName],'readwrite');
        const store=tx.objectStore(storeName);
        sampleAudioRepairs.forEach(l=>store.put(l));
        tx.oncomplete=resolve;
        tx.onerror=()=>reject(tx.error);
        tx.onabort=()=>reject(tx.error);
      });
    }

    // 3. 現在のLibraryに「無い」サンプルだけを絞り込む（タイトルで判定）
    const presetsToAdd = presetDataList.filter(preset => 
        !existingLessons.some(lesson => lesson.title === preset.title)
    );

    // 全てのサンプルがすでに揃っている場合は、ここで処理を終了（無駄な通信を防ぐ）
    if (presetsToAdd.length === 0) {
    if (sampleLessonsToMove.length > 0) {
        loadSavedLessons();
    }
    return;
}

    // 4. 足りないサンプルの音声だけをダウンロード（Fetch）する
    const fetchAudioBlob = async (path) => {
        try {
            const response = await fetch(path);
            if (response.ok) return await response.blob();
            return null;
        } catch (e) {
            return null;
        }
    };

    for (let preset of presetsToAdd) {
        preset.audioBlob = await fetchAudioBlob(preset.audioPath);
        delete preset.audioPath; // IndexedDBに入れる前に不要なパス情報を消す
    }

    // 5. データの準備が整ったら、データベースに一気に追加保存する
    const writeTx = db.transaction([storeName], "readwrite");
    const writeStore = writeTx.objectStore(storeName);

    presetsToAdd.forEach(preset => writeStore.add(preset));
    
    writeTx.oncomplete = () => {
        loadSavedLessons(); // 画面を更新してサンプルを表示
        if (typeof showMsg === 'function') showMsg(`📚 サンプル教材を ${presetsToAdd.length} 件追加しました！`);
    };
}

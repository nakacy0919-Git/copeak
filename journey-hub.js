(function(){
 'use strict';
 function open(){
  let dialog=document.getElementById('cj-hub');
  if(!dialog){
   dialog=document.createElement('dialog');dialog.id='cj-hub';dialog.className='cj-hub';
   dialog.innerHTML=`<div class="cj-hub-head"><div><small>READ · TRAVEL · DISCOVER</small><h2>🌍 Copeak Journey</h2></div><button type="button" data-cj="close" aria-label="閉じる">×</button></div><div class="cj-hub-sp"><span>Sky Points</span><b data-cj-sp></b></div><p>音読で貯めたSPを使って、世界を探検しよう！</p><div class="cj-hub-grid"><button class="cj-hub-travel" type="button" data-cj="journey"><span>🎲</span><strong>World Journey</strong><small>すごろくで世界の街へ。音読と英語クイズに挑戦！</small><b>100 SP / 回</b></button><button class="cj-hub-collection" type="button" data-cj="gacha"><span>🎁</span><strong>World Collection</strong><small>ガチャで国のカードを集めよう！</small><b>ガチャを引く</b></button></div><button class="cj-hub-view" type="button" data-cj="collection">🗺️ これまでのコレクションを見る</button>`;
   document.body.appendChild(dialog);
   dialog.addEventListener('click',e=>{const action=e.target.closest('[data-cj]')?.dataset.cj;if(!action)return;dialog.close();if(action==='journey')location.assign('./journey/index.html');if(action==='gacha')window.CopeakRewardsUI.showGashaponMachine();if(action==='collection')window.CopeakRewardsUI.showCollection();});
  }
  dialog.querySelector('[data-cj-sp]').textContent=(window.CopeakRewardsStorage?.load().spBalance||0)+' SP';
  if(!dialog.open)dialog.showModal();
 }
 window.CopeakJourneyHub={open};
})();

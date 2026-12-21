// Copeak RealTalk content generator. Node.js, no dependencies.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'data/realtalk');
const families = JSON.parse(fs.readFileSync(path.join(dir, 'source-v1.json'), 'utf8'));
const labels = {e:'小学生（基礎・高学年目安）',j:'中学生',h:'高校生'};
const manifest = {schemaVersion:1, packVersion:'2026-12-21-v1', totalCoreScenes:0,totalScenes:0,totalTurns:0,levels:{e:0,j:0,h:0},packs:[]};
function fail(message){throw new Error(message);}
const allIds=new Set(),allScripts=new Set(),catalog=[];
for(const family of families) {
  const scenes = [];
  for(const [ci,context] of family.contexts.entries()){
    const [title,setting,...parts]=context;
    if(parts.length!==family.fields.length)fail('Context field mismatch: '+family.id);
    const slots=Object.fromEntries(family.fields.map((key,i)=>[key,parts[i].split('~')]));
    for(const [si,script] of family.scripts.entries()){
      const [level,goal,target,body,start]=script;
      const id='rt-'+family.id+'-'+String(ci+1).padStart(2,'0')+'-'+String(si+1).padStart(2,'0');
      const substitute=(str,lang)=>str.replace(/\{(\w+)\}/g,(_,key)=>slots[key]?.[lang]||fail('Missing slot '+key+' in '+id));
      const turns=body.split('\n').map((line,i)=>{
        const pair=line.split('|');if(pair.length!==2)fail('Invalid pair '+id);
        const en=substitute(pair[0],0),ja=substitute(pair[1],1);
        if(!en||!ja||/[{}~|]/.test(en+ja))fail('Unresolved or empty text '+id);
        let pos=0,found;const targetRanges=[];
        while((found=en.toLowerCase().indexOf(target.toLowerCase(),pos))>=0){
          targetRanges.push([found,found+target.length]);pos=found+target.length;
        }
        return {speakerId:(start+i)%2===0?'A':'B',en,ja,targetRanges};
      });
      if(!turns.some(t=>t.targetRanges.length))fail('Missing target '+id);
      if(allIds.has(id))fail('Duplicate id '+id);allIds.add(id);
      const key=turns.map(t=>t.en).join('\n');
      if(allScripts.has(key))fail('Duplicate dialogue '+id);allScripts.add(key);
      const roles=[{id:'A',label:si===9&&family.id==='lost'?'拾った人':family.roles[0]},{id:'B',label:family.roles[1]}];
      scenes.push({id,coreSceneId:'rt-'+family.id+'-'+String(ci+1).padStart(2,'0'),title:title+'｜'+goal,category:family.category,setting,level,levelLabel:labels[level],goal,roles,targetExpression:target,turns});
      manifest.totalTurns+=turns.length;manifest.levels[level]++;
    }
  }
  manifest.totalCoreScenes+=family.contexts.length;manifest.totalScenes+=scenes.length;
  const file=family.id+'-v1.json';
  const pack={schemaVersion:1,packId:'realtalk-'+family.id+'-v1',category:family.category,scenes};
  // One object per line makes review and later changes convenient.
  const json=JSON.stringify({...pack,scenes:[]}).replace('"scenes":[]','"scenes":[\n'+scenes.map(s=>JSON.stringify(s)).join(',\n')+'\n]')+'\n';
  fs.writeFileSync(path.join(dir,file),json);
  catalog.push(...scenes.map(({id,coreSceneId,title,category,setting,level,targetExpression,turns})=>({id,coreSceneId,title,category,setting,level,targetExpression,turnCount:turns.length,file})));
  manifest.packs.push({file,category:family.category,coreScenes:family.contexts.length,scenes:scenes.length,levels:{e:family.contexts.length,j:3*family.contexts.length,h:6*family.contexts.length}});
}
fs.writeFileSync(path.join(dir,'catalog-v1.json'),JSON.stringify(catalog)+'\n');
manifest.catalog='catalog-v1.json';
fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify(manifest));

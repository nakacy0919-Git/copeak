const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const home=read('copeak-home.js'),pages=read('copeak-pages.js'),css=read('copeak-responsive-progress.css');
test('dashboard has exactly two named panels, and Writing Cycle remains accessible',()=>{
 const extras=home.match(/<section class="cp-home-extras"[\s\S]*?<\/section>/)[0];
 assert.equal((extras.match(/class="cp-extra /g)||[]).length,2);
 assert.match(extras,/cp-recent-panel/);assert.match(extras,/cp-activity-premium/);
 assert.doesNotMatch(extras,/学習の目標|targetsGo/);
 assert.match(read('copeak-info-menu.js'),/href="writing-cycle.html"/);
 assert.match(pages,/activityPanel=hub.querySelector/);
 assert.match(css,/minmax\(220px,1fr\)/);
 assert.match(css,/aspect-ratio:1 \/ 1/);
});
function environment(){
 const nodes=new Map(),arcs=[{style:{}},{style:{}}];let opened=null;
 const node=()=>({textContent:'',children:[],style:{setProperty(){}},setAttribute(){},replaceChildren(){this.children=[]},append(...n){this.children.push(...n)},appendChild(n){this.children.push(n)},addEventListener(t,f){this[t]=f}});
 const list=node(),ring=node();ring.querySelectorAll=()=>arcs;
 nodes.set('cpRecentList',list);nodes.set('cpProgressRing',ring);
 for(const id of ['cpProgressNum','cpStreakText','cpLearningTotal','cpLastPractice','cpAverageAccuracy','cpAverageAccuracyFill'])nodes.set(id,node());
 const start=pages.indexOf('  const dateKey='),end=pages.indexOf('  window.CopeakHomePages=');
 assert.ok(start>=0&&end>start);
 const context={document:{getElementById:id=>nodes.get(id),createElement:node},window:{},go(){},startCustomLesson(l){opened=l}};
 vm.createContext(context);vm.runInContext(pages.slice(start,end)+'\nthis.paint=paint;',context);
 return {paint:context.paint,list,nodes,arcs,get opened(){return opened}};
}
test('six recent items exclude untouched bundled models, preserve classroom and open selected lesson',()=>{
 const e=environment(),now=Date.now();
 const lessons=[{title:'untouched bundled',copeakLibrary:true,createdAt:now+1000,history:[]},{title:'practiced bundled',isPreset:true,history:[{timestamp:now,score:80}]},{title:'classroom',classroomAssignmentId:'x',createdAt:now-10,history:[]},...Array.from({length:7},(_,i)=>({title:'custom '+i,createdAt:now-100-i,history:[]}))];
 e.paint(lessons);
 assert.equal(e.list.children.length,6);
 assert.equal(e.list.children[0].children[0].textContent,'📖 practiced bundled');
 assert.equal(e.list.children[1].children[0].textContent,'📖 classroom');
 e.list.children[0].click();assert.equal(e.opened.title,'practiced bundled');
 assert.equal(e.nodes.get('cpAverageAccuracy').textContent,'80.0%');
 assert.equal(e.arcs[0].style.strokeDasharray,'14 86');
});
test('empty ring has no visible arc; seven days make a complete ring',()=>{
 const e=environment();e.paint([]);assert.equal(e.arcs[0].style.opacity,'0');
 const now=new Date(),history=Array.from({length:7},(_,i)=>({timestamp:new Date(now.getFullYear(),now.getMonth(),now.getDate()-i,12).getTime(),score:90}));
 e.paint([{title:'week',history}]);assert.equal(e.arcs[0].style.strokeDasharray,'100 0');assert.equal(e.arcs[0].style.opacity,'');assert.equal(e.nodes.get('cpProgressNum').textContent,'7/7日');
});

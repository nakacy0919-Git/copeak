'use strict';
const assert=require('node:assert/strict'),B=require('../copeak-prosody-beat.js');
const passage="When I was walking to school one morning, I noticed a small bird sitting beside the road. It could not fly, so I decided to stop and help it. I carefully picked it up and called a local animal shelter. A volunteer told me how to keep the bird safe until someone arrived. That experience taught me that even a simple action can make a meaningful difference. We often believe that changing the world requires extraordinary courage or special abilities. However, when we pay attention to the people and animals around us, small acts of kindness can create a better community.";
const words=passage.split(/\s+/);
const functionIndices=new Set([1,2,3,5,9,11,15,16,18,19,20,22,23,25,27,29,30,33,34,35,37,41,44,45,46,48,51,52,54,57,58,60,63,65,68,71,73,78,82,83,86,87,89,91,92,95,97,99]);
assert.equal(words.length,101);
const rows=[];let start=0;for(let i=0;i<words.length;i++)if(/[.!?]$/.test(words[i])||i===words.length-1){rows.push({start,end:i+1,words:words.slice(start,i+1),em:[],breaks:[]});start=i+1;}
const plan=B.plan({words,rows},{imported:true}).flatMap(r=>r.items);
for(let i=0;i<words.length;i++){assert.equal(plan[i].role,functionIndices.has(i+1)?'function':'content', 'word '+(i+1)+' '+words[i]);assert.equal(plan[i].segments.map(s=>s.text).join(''),words[i]);}
for(const i of [20,34,52])assert.ok(plan[i-1].accent,'accented function token '+words[i-1]);
for(const i of [1,2,3,5,15,19,45,51,82,86,89,91]){assert.equal(plan[i-1].accent,false,words[i-1]);assert.ok(plan[i-1].segments.every(s=>s.height<=.12));}
const verify=(text,index,role,accent)=>{const ws=text.split(' ');const g=B.classify(ws,index);assert.equal(g.role,role,text);if(accent!=null)assert.equal(g.accent,accent,text);};
verify('I do my homework',1,'content',true);
verify('Do you enjoy music?',0,'function',false);
verify('I do not know',1,'function',false);
verify('I do not know',2,'function',true);
verify('We have already finished',1,'function',false);
verify('We have breakfast',1,'content',true);
verify('Can you open the can?',0,'function',false);
verify('Can you open the can?',4,'content',true);
verify('I really like music',2,'content',true);
verify('It looks like rain',2,'function',false);
verify('She picked it up.',3,'function',true);
verify('We walked around us',2,'function',false);
verify('There are books',0,'function',false);
verify('They live there',2,'content',true);
verify('How did you find it?',0,'function',true);
console.log('V25: all 101 manually labelled roles match; '+(words.length-functionIndices.size)+' content, '+functionIndices.size+' function; contextual ambiguity and accented function words passed.');

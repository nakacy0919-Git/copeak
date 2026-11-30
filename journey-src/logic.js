export const ROLL_COST=100, READ_SP=70, QUIZ_SP=30;
export function journeyState(data,count){
 const j=data.journeyV1||{};
 const pos=Number.isInteger(j.position)&&j.position>=0&&j.position<count?j.position:0;
 return {position:pos,rolls:Number.isSafeInteger(j.rolls)&&j.rolls>=0?j.rolls:0,visited:Array.isArray(j.visited)?j.visited.filter(n=>Number.isInteger(n)&&n>=0&&n<count):[],pending:j.pending?.position===pos?{position:pos,read:!!j.pending.read}:null};
}
export function rollJourney(data,value,count){
 const j=journeyState(data,count);
 if(j.pending||data.spBalance<ROLL_COST||!Number.isInteger(value)||value<1||value>6)return false;
 j.position=(j.position+value)%count;j.rolls++;j.pending={position:j.position,read:false};
 data.spBalance-=ROLL_COST;data.journeyV1=j;return true;
}
export function rewardReading(data,count,position,accuracy){
 const j=journeyState(data,count);
 if(!j.pending||j.position!==position||j.pending.read||!(accuracy>=.7))return false;
 j.pending.read=true;data.spBalance+=READ_SP;data.lifetimeSP+=READ_SP;data.totalReads++;data.journeyV1=j;return true;
}
export function finishQuiz(data,count,position,correct){
 const j=journeyState(data,count);
 if(!j.pending||j.position!==position||!j.pending.read||!correct)return false;
 if(!j.visited.includes(position))j.visited.push(position);
 data.spBalance+=QUIZ_SP;data.lifetimeSP+=QUIZ_SP;j.pending=null;data.journeyV1=j;return true;
}
export function readingAccuracy(expected,actual){
 const words=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').match(/[a-z0-9]+/g)||[];
 const a=words(expected),b=words(actual);if(!a.length)return 0;
 let row=Array(b.length+1).fill(0);
 for(const w of a){let prev=0;for(let k=1;k<=b.length;k++){const old=row[k];row[k]=w===b[k-1]?prev+1:Math.max(row[k],row[k-1]);prev=old;}}
 return row[b.length]/Math.max(a.length,b.length);
}

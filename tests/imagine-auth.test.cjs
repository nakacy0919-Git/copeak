'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),unlock=require('../api/imagine-unlock.js');
function run(method,body){const result={};const res={setHeader(k,v){result[k]=v;},status(s){result.status=s;return this},json(j){result.body=j;return this}};unlock({method,body},res);return result;}
test('fail closed, POST only, wrong PIN, correct PIN, no caching',()=>{
  const old=process.env.COPEAK_IMAGINE_DEV_PIN;
  try{
    delete process.env.COPEAK_IMAGINE_DEV_PIN;assert.equal(run('POST',{pin:'1234'}).status,503);
    process.env.COPEAK_IMAGINE_DEV_PIN='1234';
    assert.equal(run('GET',{}).status,405);
    assert.equal(run('POST',{pin:'abcd'}).status,401);
    assert.equal(run('POST',{pin:'1111'}).status,401);
    assert.equal(run('POST',{pin:1234}).status,401);
    assert.equal(run('POST','bad json').status,401);
    const ok=run('POST','{"pin":"1234"}');assert.equal(ok.status,200);assert.equal(ok.body.ok,true);assert.match(ok['Cache-Control'],/no-store/);
  } finally {if(old===undefined)delete process.env.COPEAK_IMAGINE_DEV_PIN;else process.env.COPEAK_IMAGINE_DEV_PIN=old;}
});

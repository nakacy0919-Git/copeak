const assert=require('node:assert/strict');
const {classify,handoff}=require('../js/browser-compat-guide.js');
for(const ua of ['Mozilla/5.0 LINE/14','Mozilla/5.0 LINE 14','Mozilla/5.0 MSTeams/1','Mozilla/5.0 GoogleClassroom/1','Mozilla/5.0 Loilo','Mozilla/5.0 Android; wv) Chrome/120','Mozilla/5.0 (iPad) AppleWebKit/605.1'])assert.equal(classify({ua}).embedded,true,ua);
assert.equal(classify({ua:'Mozilla/5.0 (iPhone) AppleWebKit/605.1 Safari/605.1'}).embedded,false);
assert.equal(classify({ua:'unknown',speech:false}).reason,'unsupported');
assert.equal(handoff('https://copeak.pic-speak-story.com/?l=s_12345678901&token=secret#secret').url,'https://copeak.pic-speak-story.com/?l=s_12345678901');
assert.equal(handoff('https://copeak.pic-speak-story.com/?source=copeak-classroom&classroom_launch=secret').url,'https://cc.pic-speak-story.com/student');
assert.equal(handoff('https://copeak.pic-speak-story.com/?pkg=123').url,'https://copeak.pic-speak-story.com/?pkg=123');
assert.equal(handoff('https://copeak.pic-speak-story.com/?audioUrl=https%3A%2F%2Fexample.com%2Fa%3Ftoken%3Dsecret').url,'https://copeak.pic-speak-story.com/');
console.log('Browser guide checks passed');

const {appSource}=require('../js/browser-compat-guide.js');
assert.equal(appSource('Mozilla LINE/14'),'line');
assert.equal(appSource('Mozilla MSTeams/1'),'teams');
assert.equal(appSource('Mozilla GoogleClassroom/1'),'classroom');
assert.equal(appSource('Mozilla Loilo'),'loilo');
assert.equal(appSource('Safari/605'),'other');
const code=require('node:fs').readFileSync(require('node:path').join(__dirname,'../js/browser-compat-guide.js'),'utf8');
assert.match(code,/\/logo\.png/);
assert.match(code,/min-width:740px/);
assert.match(code,/bcg-window-bar/);
console.log('Responsive browser guide checks passed');

const safariUa='Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
for(const [source,referrer] of [
 ['teams','https://teams.microsoft.com/'],
 ['teams','https://teams.cloud.microsoft/'],
 ['teams','android-app://com.microsoft.teams/'],
 ['classroom','https://classroom.google.com/'],
 ['classroom','android-app://com.google.android.apps.classroom/']
]){
 const result=classify({ua:safariUa,referrer});
 assert.equal(result.source,source,referrer);
 assert.equal(result.reason,'app-link',referrer);
 assert.equal(result.embedded,false,referrer);
}
assert.equal(classify({ua:safariUa+' Microsoft Teams/7.1'}).reason,'embedded');
assert.equal(classify({ua:safariUa+' Google Classroom/3.2'}).reason,'embedded');
assert.equal(classify({ua:safariUa,ancestorOrigins:['https://teams.cloud.microsoft']}).source,'teams');
assert.equal(classify({ua:safariUa,href:'https://example.com/?open_from=google-classroom'}).reason,'app-link');
assert.equal(classify({ua:safariUa,href:'https://example.com/?open_from=teams'}).source,'teams');
assert.equal(classify({ua:safariUa,referrer:'https://teams.microsoft.com.example.org/'}).reason,'ios-check');
assert.equal(classify({ua:safariUa,referrer:'https://outlook.office.com/'}).reason,'ios-check');
assert.equal(classify({ua:safariUa,referrer:'https://nam12.safelinks.protection.outlook.com/'}).source,'other');
assert.equal(classify({ua:safariUa,standalone:true,referrer:'https://teams.microsoft.com/'}).reason,null);
assert.equal(classify({ua:safariUa}).reason,'ios-check');
assert.equal(classify({ua:safariUa+' LINE/14',referrer:'https://teams.microsoft.com/'}).source,'line');
assert.equal(classify({ua:safariUa+' Loilo',href:'https://example.com/?open_from=teams'}).source,'loilo');
assert.equal(new URL(handoff('https://example.com/?open_from=teams').url).searchParams.has('open_from'),false);

// Safari-like iPad app view: neutral fallback rather than false embedded classification.
{
 const ua='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
 const env={ua,platform:'MacIntel',touch:5,speech:true};
 assert.equal(classify(env).reason,'ios-check');
 assert.equal(classify(env).embedded,false);
 assert.equal(classify({...env,standalone:true}).reason,null);
 assert.equal(classify({...env,touch:0}).reason,null);
 assert.equal(classify({...env,ua:ua+' CriOS/120'}).reason,null);
}

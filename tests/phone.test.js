import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {defaults} from '../extension/rules.js';
import {dayKey} from '../extension/feed.js';
const directory=fileURLToPath(new URL('../',import.meta.url));
execFileSync('python3',['tools/android.py','--assets-only'],{cwd:directory});
const asset=file=>readFileSync(directory+'build/android/web/'+file,'utf8');

test('phone package uses the desktop rule engine and bundled local assets',()=>{
 for(const file of ['rules.js','preferences.js','render.js','players.json'])
  assert.equal(asset(file),readFileSync(directory+'extension/'+file,'utf8'));
 assert.ok(asset('feed.js').includes("fetch('/data/'+url.slice(8)"));
 assert.doesNotMatch(asset('worker.js'),/api\.alarms|api\.notifications|api\.offscreen/);
 assert.match(asset('app.js'),/PulseDevice\.backup/);
});
test('foreground monitor tracks favourites, catches wickets, suppresses duplicates and honours mute and pause',async t=>{
 const db={prefs:structuredClone(defaults),calendar:{at:Date.now(),date:dayKey(),items:[]}};
 const notices=[],scores=[];
 globalThis.PulseDevice={keys:()=>JSON.stringify(Object.keys(db)),read:k=>JSON.stringify(db[k]),
  write(k,v){db[k]=JSON.parse(v);return true},remove(k){delete db[k]},
  score:(...args)=>scores.push(args),alert:(...args)=>notices.push(args)};
 let wickets=1;
 t.mock.method(globalThis,'fetch',async url=>{
  assert.match(url,/^\/data\/site\.(web\.)?api\.espn\.com\//);
  const competitors=[
   {id:'1',team:{displayName:'India',abbreviation:'IND'},score:'90/'+wickets+' (10 ov)',linescores:[{period:1,isBatting:true,runs:90,wickets,overs:10}]},
   {id:'2',team:{displayName:'Australia',abbreviation:'AUS'}}];
  const c={status:{type:{description:'Live',state:'in'},period:1},class:{eventType:'T20',internationalClassId:3},competitors};
  if(url.includes('summary'))return Response.json({header:{id:'123',competitions:[c]}});
  return Response.json({scores:[{leagues:[{id:'3'}],events:[{id:'123',date:new Date().toISOString(),competitions:[c]}]}]});
 });
 db.prefs.rules=[defaults.rules[1]];
 await import('../build/android/web/worker.js');
 await globalThis.phoneTick();
 const tick=async()=>{db.board.checked=0;await globalThis.phoneTick()};
 assert.equal(scores.at(-1)[2],'123');
 assert.equal(notices.length,0);
 wickets++;await tick();await tick();
 assert.equal(notices.length,1);assert.match(notices[0][0],/Wicket/);assert.equal(notices[0][2],'123');
 assert.match(scores.at(-1)[0],/90\/2/);
 db.prefs.muted=['123'];wickets++;await tick();
 assert.equal(notices.length,1);assert.equal(scores.at(-1)[2],'');
 db.prefs.muted=[];db.prefs.teams=[];await tick();assert.equal(scores.at(-1)[2],'');
 db.prefs.pins=['123'];await tick();assert.equal(scores.at(-1)[2],'123');
 const count=scores.length;db.prefs.on=false;await tick();assert.equal(scores.length,count);
});

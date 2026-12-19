import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaults} from '../extension/rules.js';
test('service worker dispatch, deduplication, restart state, failure handling, quiet mode and fallback',async()=>{
 const db={prefs:structuredClone(defaults)}, notices=[], badges=[],tones=[],overlays=[];
 const noop={addListener(){}};
 let trigger, tick=0, broken=false,allDown=false;
 const realNow=Date.now, time=realNow(),realTimeout=global.setTimeout;
 Date.now=()=>time+tick*30000;
 const mockMatch=()=>{
  let w=tick<1?0:tick<4?1:2;
  const competitors=[{id:'1',team:{displayName:'India',abbreviation:'IND'},score:'57/'+w+' (10 ov)',linescores:[{period:1,isBatting:true,runs:57,wickets:w,overs:10}]},{id:'2',team:{displayName:'England',abbreviation:'ENG'}}];
  return {id:'123',date:new Date(time).toISOString(),competitions:[{competitors,status:{period:1,type:{state:'in',description:'Live'}},class:{eventType:'T20',internationalClassId:3}}]};
 };
 global.fetch=async url=>{
  if(allDown||broken&&url.includes('scorepanel'))throw Error('offline');
  let event=mockMatch(),body=url.includes('header?')?{sports:[{id:'200',leagues:[{id:6,events:[event]}]}]}:url.includes('summary')?{header:{id:'123',competitions:[{}]}}:{scores:[{leagues:[{id:'6'}],events:[event]}]};
  return Response.json(body);
 };
 const store={get:async keys=>structuredClone(db),set:async values=>Object.assign(db,structuredClone(values))};
 global.chrome={storage:{local:store,onChanged:noop},alarms:{get:async()=>true,clear:async()=>{},onAlarm:noop},action:{setBadgeText:o=>badges.push(o.text),setBadgeBackgroundColor(){}},
 runtime:{id:'test',onInstalled:noop,onStartup:noop,onMessage:{addListener(fn){trigger=fn}},getURL:x=>'chrome-extension://test/'+x,getContexts:async()=>[],sendMessage:async a=>{if(a.tone)tones.push(a)}},
 notifications:{create:async(id,a)=>notices.push(a),onClicked:noop,onButtonClicked:noop},offscreen:{createDocument:async()=>{}},
 tabs:{query:async()=>[{id:1,url:'https://example.org/'}]},scripting:{executeScript:async o=>overlays.push(o.args[0])}};
 global.setTimeout=(f,n,...args)=>realTimeout(f,n,...args).unref();
 const check=()=>new Promise(resolve=>trigger({action:'refresh'},{id:'test'},resolve));
 await import('../extension/worker.js');await check();
 assert.equal(db.board.matches.length,1);assert.equal(notices.length,0);
 tick=1;db.prefs.overlay=true;await check();assert.equal(db.history.length,1);assert.equal(notices.length,1);assert.match(notices[0].title,/Wicket/);assert.equal(tones.length,1);assert.equal(overlays.length,0);
 tick=2;await import('../extension/worker.js?restart');await check();assert.equal(notices.length,1);
 tick=3;broken=true;await check();assert.equal(db.board.source,'ESPN alternate');
 tick=4;db.prefs.quiet=true;db.prefs.from='00:00';db.prefs.to='00:00';await check();
 assert.equal(db.history.length,2);assert.equal(notices.length,1);assert.equal(db.history[0].quiet,true);
 tick=5;allDown=true;await check();assert.match(db.board.error,/unavailable/);assert.equal(badges.at(-1),'!');
 db.prefs.on=false;await check();assert.equal(badges.at(-1),'Ⅱ');
 const windows=[],session={};
 chrome.windows={getLastFocused:async()=>({top:0,left:0,width:1400}),create:async o=>windows.push(o)};
 chrome.storage.session={get:async()=>session,set:async obj=>Object.assign(session,obj)};
 chrome.notifications.getPermissionLevel=async()=>'denied';
 db.prefs.overlay=false;
 const result=await new Promise(resolve=>trigger({action:'test'},{id:'test'},resolve));
 assert.match(result,/Top-right alert opened/);assert.match(result,/Desktop alert blocked/);
 assert.equal(windows[0].type,'popup');assert.equal(windows[0].focused,false);
 assert.ok(windows[0].url.startsWith('chrome-extension://test/alert.html#'));
 assert.match(Object.values(session)[0].title,/Bumrah/);
 Date.now=realNow;global.setTimeout=realTimeout;
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dayKey} from '../extension/feed.js';
import {defaults} from '../extension/rules.js';
test('a scorecard remains available across successive stumps checks and a worker restart',async t=>{
 let dispatch,phase='Live',requests=0;
 const now=Date.now();
 const db={prefs:structuredClone(defaults),calendar:{date:dayKey(),at:now}};
 const noop={addListener(){}};
 const storage={get:async()=>structuredClone(db),set:async values=>Object.assign(db,structuredClone(values))};
 globalThis.chrome={storage:{local:storage,onChanged:noop},alarms:{get:async()=>true,onAlarm:noop},
  action:{setBadgeText(){},setBadgeBackgroundColor(){}},
  runtime:{id:'test',onInstalled:noop,onStartup:noop,onMessage:{addListener(fn){dispatch=fn}}},
  notifications:{onClicked:noop,onButtonClicked:noop}};
 t.after(()=>delete globalThis.chrome);
 const timeout=globalThis.setTimeout;
 t.mock.method(globalThis,'setTimeout',(...args)=>timeout(...args).unref());
 const competitors=[{id:'1',team:{displayName:'England',abbreviation:'ENG'},score:'372 & 88/2 (20 ov)',
  linescores:[{period:3,isBatting:true,runs:88,wickets:2,overs:20}]},
  {id:'3',team:{displayName:'South Africa',abbreviation:'SA'},score:'150'}];
 const stats=[{name:'batted',value:1},{name:'runs',value:35}];
 const batter={athlete:{name:'Batter'},linescores:[{period:3,statistics:{categories:[{stats}]}}]};
 t.mock.method(globalThis,'fetch',async url=>{
  if(url.includes('/summary')){
   requests++;
   if(phase!=='Live')throw Error('connection failed');
   const commentaries=[{period:3,sequence:301906,over:{overs:19.6},shortText:'One run'}];
   return Response.json({header:{id:'456',competitions:[{competitors,commentaries}]},rosters:[{roster:[batter]}]});
  }
  const status={type:{state:'in',description:phase},period:3};
  const competition={competitors,status,class:{eventType:'Test',internationalClassId:1}};
  return Response.json({scores:[{leagues:[{id:'6'}],events:[{id:'456',date:new Date(now).toISOString(),competitions:[competition]}]}]});
 });
 const check=()=>new Promise(resolve=>dispatch({action:'refresh'},{id:'test'},resolve));
 await import('../extension/worker.js');await check();
 assert.equal(db.board.matches[0].card.innings[0].batting[0][1],35);
 phase='Stumps';await check();
 const count=requests;
 await check();
 await import('../extension/worker.js?newsession');await check();
 assert.equal(requests,count);
 assert.equal(db.board.matches[0].card.comments[0].heading,'One run');
 assert.equal(db.board.matches[0].card.innings[0].batting[0][1],35);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getMatch,latestComments,hasRows} from '../extension/feed.js';
import {readCard,storeCard} from '../extension/detail-store.js';

const m={id:'123',lid:'6',teams:[{id:'1',code:'ENG'}],phase:'Stumps',state:'in',period:3,balls:120};
const ball={period:3,sequence:301906,over:{overs:19.6},shortText:'A to B, 1 run',text:'<b>Single</b>'};
function summary(){
 const line={period:3,isBatting:true,runs:88,wickets:2,overs:20};
 const competitor={team:{abbreviation:'ENG'},linescores:[line]};
 const commentaries={a:ball,b:null};
 const stats=[{name:'batted',value:1},{name:'runs',value:35}];
 const player={athlete:{name:'Example'},linescores:[{period:3,statistics:{categories:[{stats}]}}]};
 return {header:{id:m.id,competitions:[{competitors:[competitor],commentaries}]},rosters:[null,{roster:[null,player]}]};
}
test('stumps accepts a dated scorecard from the second host after a failure',async t=>{
 const hosts=[];
 t.mock.method(globalThis,'fetch',async url=>{
  hosts.push(new URL(url).hostname);
  return hosts.length===1?new Response(null,{status:503}):Response.json(summary(),{headers:{date:new Date(0).toUTCString()}});
 });
 const {card}=await getMatch(m,{interactive:true});
 assert.deepEqual(hosts,['site.api.espn.com','site.web.api.espn.com']);
 assert.ok(hasRows(card));
 assert.equal(card.innings[0].batting[0][1],35);
 assert.equal(card.comments[0].body,'Single');
});
test('an unrelated or incomplete first response cannot hide a full scorecard',async t=>{
 t.mock.method(globalThis,'fetch',async url=>{
  const s=summary();
  if(!url.includes('site.web.'))s.rosters=[];
  return Response.json(s);
 });
 assert.ok(hasRows((await getMatch(m)).card));
 await assert.rejects(getMatch({...m,id:'999'}),/did not match/);
});
test('the separate commentary request finds the newest page after both summaries fail',async t=>{
 t.mock.method(globalThis,'fetch',async url=>{
  if(url.includes('summary'))throw new TypeError('offline');
  const q=new URL(url).searchParams;
  assert.equal(q.get('event'),m.id);
  assert.equal(q.get('period'),'3');
  const items=+q.get('page')===4?[ball,{...ball,period:2}]:[{...ball,sequence:301905}];
  return Response.json({commentary:{items,pageCount:4}});
 });
 await assert.rejects(getMatch(m),/connect to ESPN/);
 assert.deepEqual((await latestComments(m)).map(c=>c.seq),[301906,301905]);
});
test('saved tables survive failed refreshes, partial results and cache pruning',async t=>{
 const saved={prefs:{on:true}};
 globalThis.chrome={storage:{local:{get:async()=>structuredClone(saved),
  set:async x=>Object.assign(saved,structuredClone(x)),remove:async keys=>keys.forEach(k=>delete saved[k])}}};
 t.after(()=>delete globalThis.chrome);
 for(let at=0;at<14;at++)await storeCard({id:String(at),at,innings:[{batting:[['Batter',at]]}]});
 assert.equal(await readCard(1),undefined);
 assert.ok(await readCard(2));
 await storeCard({id:'13',at:14,innings:[]});
 await storeCard({id:'13',at:12,innings:[{batting:[['Other']]}]});
 assert.equal((await readCard('13')).innings[0].batting[0][1],13);
 assert.equal(saved.prefs.on,true);
});

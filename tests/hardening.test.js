import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preferences} from '../extension/preferences.js';
import {defaults,evaluate} from '../extension/rules.js';
import {dayFixtures,parse,getMatch,schedule} from '../extension/feed.js';

const backup=()=>structuredClone(defaults);
test('migrate v2 all-format rules, preserve settings and retire website access',()=>{
 const p=preferences({...backup(),overlay:true,banner:false,volume:32},{expand:true,backup:true});
 assert.equal(p.volume,32);assert.equal(p.banner,true);assert.equal('overlay' in p,false);
 assert.equal(p.rules.length,12);assert.deepEqual(preferences(p,{expand:true}),p);
});
test('reject corrupt, excessively nested and out-of-range backups',()=>{
 for (const change of [
  p=>p.rules[0].groups=[[]],p=>p.rules[0].groups=Array(40).fill([p.rules[1]]),
  p=>p.rules[0].groups=[[{type:'rate',value:'7'}]],p=>p.rules[0].id='__proto__',
  p=>p.rules[0].format='other',p=>p.rules[0].id=p.rules[1].id,
  p=>p.rules[3].window=1,p=>p.lastVolume=400,p=>p.volume=Infinity,
  p=>p.high.Test=-1,p=>p.records={foo:5},p=>p.rules[3].match='1/2',
  p=>p.rules[0].ids=[{}],p=>p.players=['\u0000'],p=>p.from='25:00',
  p=>p.rules[0].type='toString',p=>p.rules[1].cool=-1,p=>p.teams=[42],
  p=>p.testOvers=9999,p=>p.formats=[]]){
  const p=backup();change(p);assert.throws(()=>preferences(p,{backup:true}));
 }
 assert.throws(()=>preferences({},{backup:true}));
 assert.equal(preferences({...backup(),secret:'unused'}).secret,undefined);
});
test('every external request is cookie-free, rejects redirects and suppresses referrers',async t=>{
 const seen=[];
 t.mock.method(globalThis,'fetch',async (url,opts)=>{seen.push({url,opts});return Response.json({scores:[],sports:[]})});
 await dayFixtures('20261219').catch(()=>{});
 assert.equal(seen.length,2);
 for(const {url,opts} of seen){
  assert.match(url,/^https:\/\/site\.(web\.)?api\.espn\.com\//);
  assert.equal(opts.redirect,'error');assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');
 }
 await assert.rejects(getMatch({id:'123#q',lid:'1'}));await assert.rejects(dayFixtures('a?x'));
 assert.equal(seen.length,2);
});
test('large feed responses are rejected before parsing',async t=>{
 t.mock.method(globalThis,'fetch',async()=>new Response('[]',{headers:{'Content-Length':'100000000'}}));
 await assert.rejects(getMatch({id:'123',lid:'4'}),/oversized/);
});
test('one invalid fixture does not hide the entire scoreboard',()=>{
 const good={id:'1',class:{eventType:'T20'},status:{type:{state:'in'}},competitors:[{team:{displayName:'India'}},{team:{displayName:'England'}}]};
 const result=parse({scores:[null,{id:'6',events:[null,{...good,id:'3',competitors:[null,null]},good]}]});
 assert.equal(result.length,1);assert.equal(result[0].teams[0].code,'India');
});
test('a withdrawn fixture disappears on success but survives a failed calendar update',async t=>{
 const upcoming={id:'98',start:Date.now()+86400000};
 let down=true,items;
 t.mock.method(globalThis,'fetch',async url=>{
  if(down)throw Error('offline');
  return Response.json(url.includes('header?')?{sports:[{id:'200',leagues:[]}]}:{scores:[]});
 });
 await schedule([upcoming],data=>items=data.items);assert.equal(items.length,1);
 down=false;await schedule([upcoming],data=>items=data.items);assert.equal(items.length,0);
});
const match={id:'18',lid:'6',bat:0,format:'T20',category:'International',teams:[{name:'India',code:'IND'},{name:'England',code:'ENG'}],period:1,balls:1,runs:1,wk:0,state:'in'};
const delivery={seq:1,balls:1,batter:'A',partner:'B',bowler:'C',extra:4,charged:0,over:1};
test('byes count towards an over but not a bowler’s figures',()=>{
 const p={...defaults,rules:['over','spell'].map(type=>({type,id:type,on:true,value:4}))};
 const first=evaluate({...match,balls:0,runs:0},p);
 const next=evaluate({...match,log:[delivery]},p,first.s);
 assert.equal(next.alerts.length,1);assert.match(next.alerts[0].title,/Runs in one over/);
});
test('non-striker run out does not mark the dismissed batter as at the crease',()=>{
 const p={...defaults,rules:['A','B'].map(player=>({type:'batNow',id:player,on:true,player}))};
 const next=evaluate({...match,log:[{...delivery,out:true,dismissed:'B'}]},p);
 assert.equal(next.alerts.length,1);assert.match(next.alerts[0].title,/^A /);
});
test('outdated delivery details cannot trigger current-bowler rules',()=>{
 const p={...defaults,rules:[{id:'current',on:true,type:'bowlNow',player:'C'}]};
 assert.equal(evaluate({...match,balls:12,log:[delivery]},p).alerts.length,0);
});

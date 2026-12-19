import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaults,evaluate,quiet,crr,rrr,special} from '../extension/rules.js';
import {parse,category,deliveries,scope,balls,overs,isActive} from '../extension/feed.js';
const now=1800000000000;
const base={id:'1',lid:'7',format:'T20',category:'International',int:3,state:'in',phase:'Live',period:1,bat:0,balls:12,wk:1,runs:11,limit:120,teams:[{name:'India',code:'IND'},{name:'Australia',code:'AUS'}]};
const check=(m,p=defaults,prev,at=now)=>evaluate({...base,...m},p,prev,at);
const names=(a,b)=>[{name:a},{name:b}];
const cat=(a,b,more={})=>category({...base,teams:names(a,b),...more});
const ball=(seq,hit=0,opts={})=>({seq,balls:seq,over:Math.ceil(seq/6),ball:(seq-1)%6+1,batter:'Rohit Sharma',bowler:'Mitchell Starc',total:hit,faced:seq,hit,four:hit===4,six:hit===6,...opts});
const personal=(type,extra={})=>({...defaults,rules:[{id:'me',type,on:true,cool:0,...extra}]});
test('overs use six balls, even at 10.5',()=>{
 assert.equal(balls(10.5),65);assert.equal(overs(66),'11.0');assert.equal(crr({runs:130,balls:65}),12);
 assert.equal(rrr({target:140,runs:130,limit:120,balls:115}),12);
});
test('men, associate and India-only filters',()=>{
 assert.equal(cat('India','Australia'),'International');
 assert.equal(cat('Nepal','India'),'Exceptional');
 assert.equal(cat('India Women','England Women',{int:9}),'India Women');
 assert.equal(cat('Pakistan Women','England Women',{int:9}),'');
 assert.equal(cat('India Under-19s','England Under-19s',{int:0}),'India U19');
 assert.equal(cat('India Women Under-19s','England Women Under-19s',{int:0}),'');
 assert.equal(cat('England Under-19s','Australia Under-19s'),'');
 assert.equal(cat('India','England',{format:'T10'}),'');
});
test('franchise exceptions and favourite domestic sides',()=>{
 assert.equal(cat('MI','CSK',{league:'Indian Premier League',int:0}),'IPL');
 assert.equal(cat('MI','DC',{league:"Women's Premier League",int:0}),'WPL');
 const m={...base,teams:names('Mumbai','Punjab'),category:'Domestic'};
 assert.equal(scope(m,defaults),'');assert.equal(scope(m,{...defaults,teams:['Mumbai']}),'Domestic');
 assert.equal(scope(m,{...defaults,teams:['Mumbai'],formats:['ODI']}),'');
});
test('run rate requires 3 full overs, strict threshold and one notification',()=>{
 assert.equal(check({runs:25,balls:17}).alerts.length,0);
 const a=check({runs:21,balls:18});assert.equal(a.alerts.length,0);
 const b=check({runs:25,balls:19},defaults,a.s);assert.equal(b.alerts.length,1);
 assert.equal(check({runs:26,balls:20},defaults,b.s).alerts.length,0);
});
test('wicket baseline, changes, correction and innings reset',()=>{
 const a=check({wk:3});assert.equal(a.alerts.length,0);
 const b=check({wk:4},defaults,a.s);assert.equal(b.alerts.length,1);
 const c=check({wk:3},defaults,b.s);
 assert.equal(check({wk:4},defaults,c.s).alerts.length,0);
 assert.equal(check({period:2,wk:0,balls:1},defaults,c.s).alerts.length,0);
});
test('first ball of new over, repeated deliveries and initial innings',()=>{
 const d=ball(13,0,{bowler:'Jasprit Bumrah',batter:'Travis Head'});
 const a=check({bat:1,log:[ball(12)]});
 const b=check({bat:1,balls:13,log:[ball(12),d]},defaults,a.s);
 assert.match(b.alerts[0].title,/Bumrah/);
 assert.equal(check({bat:1,balls:13,log:[d]},defaults,b.s).alerts.length,0);
 assert.equal(check({bat:1,wk:0,runs:0,balls:1,log:[{...d,seq:1,balls:1,over:1}]},defaults,{at:now-5000,period:0}).alerts.length,1);
});
test('two Rohit boundaries in six deliveries, exclude other players and extras',()=>{
 const a=check({log:[ball(12,4)]});
 const b=check({balls:14,log:[ball(12,4),ball(13,0),ball(14,6)]},defaults,a.s);
 assert.equal(b.alerts.length,1);assert.match(b.alerts[0].title,/Rohit/);
 for(const opts of [{batter:'Virat Kohli'},{four:false}]){
  assert.equal(check({balls:13,log:[ball(12,4),ball(13,4,opts)]},defaults,a.s).alerts.length,0);
 }
 assert.equal(check({balls:18,log:[ball(12,4),...Array.from({length:5},(_,i)=>ball(13+i)),ball(18,4)]},defaults,a.s).alerts.length,0);
});
test('associate games skip ordinary rules and surface at 250 only once',()=>{
 const m={category:'Exceptional',teams:names('Nepal','Oman'),balls:115,runs:249};
 const a=check(m);assert.equal(a.alerts.length,0);
 const b=check({...m,runs:250,wk:2},defaults,a.s);assert.equal(b.alerts.length,1);
 assert.equal(check({...m,runs:251},defaults,b.s).alerts.length,0);
 assert.equal(scope(m,{...defaults,formats:[]}), '');
});
test('big chase, historical target and completion',()=>{
 const m={...base,period:2,runs:180,target:240};
 assert.equal(special(m,defaults)[0][0],'chase');
 assert.equal(special({...m,target:270},defaults)[0][0],'benchmark');
 assert.equal(special({...m,runs:240},defaults)[0][0],'win');
});
test('quiet hours across midnight, mute and long gap',()=>{
 const q={...defaults,quiet:true};assert.ok(quiet(q,new Date(2026,1,1,1)));assert.ok(!quiet(q,new Date(2026,1,1,12)));
 const a=check({});assert.equal(check({wk:2},{...defaults,muted:['1']},a.s).alerts.length,0);
 assert.equal(check({wk:2},defaults,a.s,now+125000).alerts.length,0);
});
test('player milestone, favourite player, strike rate and sixes',()=>{
 for(const [type,value] of [['milestone',50],['strike',180],['six',2],['over',10]]){
  const p=personal(type,{value,window:6,player:'@'});
  const a=check({balls:13,log:[ball(13,6,{extra:6})]},p);
  const b=check({balls:14,log:[ball(13,6,{extra:6}),ball(14,6,{total:53,extra:6})]},p,a.s);
  assert.equal(b.alerts.length,1,type);
 }
});
test('scheduled, completed and suspended teams never appear as active',()=>{
 for(const [state,phase] of [['pre','Scheduled'],['post','Result'],['in','Stumps'],['in','Rain delay']])assert.equal(isActive({state,phase}),false);
});
test('parse score panel, reject non-cricket links and normalise innings',()=>{
 const event={id:'4',date:'2026-12-17T18:00Z',links:[{href:'javascript:bad()'}],competitions:[{class:{eventType:'T20',internationalClassId:3},status:{period:2,type:{state:'in',description:'Live'}},competitors:[{id:1,score:'178/6',team:{displayName:'Australia'}},{id:2,score:'156/4 (18.2/20 ov, target 179)',team:{displayName:'India'},linescores:[{period:2,isBatting:true,overs:18.1}]}]}]};
 const [m]=parse({scores:[{leagues:[{id:'12'}],events:[event,event]}]});
 assert.equal(m.target,179);assert.equal(m.wk,4);assert.equal(m.balls,110);assert.ok(m.url.startsWith('https://www.espn.com/'));
 assert.throws(()=>parse({error:true}));
});
test('only extract deliveries from this match and innings',()=>{
 const d={period:1,sequence:12,innings:{runs:30,balls:15},over:{number:3,ball:3},bowler:{athlete:{name:'Jasprit Bumrah'}},batsman:{athlete:{name:'Travis Head'},runs:4},boundary:true};
 const a=deliveries({header:{id:1,competitions:[{commentaries:{a:d,b:{...d,period:2}}}]}},base);
 assert.equal(a.length,1);assert.equal(a[0].four,true);assert.equal(a[0].bowler,'Jasprit Bumrah');
});
test('wicket on the first delivery triggers both rules when applicable',()=>{
 const a=check({bat:1,balls:1,runs:0,wk:1,log:[ball(1,0,{out:true,bowler:'Jasprit Bumrah',batter:'Travis Head'})]},defaults,{period:0,at:now-6000});
 assert.equal(a.alerts.length,2);
});

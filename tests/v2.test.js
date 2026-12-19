import {test} from 'node:test';
import assert from 'node:assert/strict';
import {special,evaluate,defaults,kinds,projection,recordKey} from '../extension/rules.js';
import {dayFixtures,dayKey,scorecard,scope} from '../extension/feed.js';
const base={id:'18',lid:'7',state:'in',phase:'Live',category:'International',bat:0,teams:[{name:'India',code:'IND'},{name:'Australia',code:'AUS'}],runs:20,wk:0,balls:18,period:1,format:'T20',limit:120};
const d=(seq,overrides={})=>({seq,over:4,ball:seq-18,balls:seq,batter:'Rohit Sharma',bowler:'Mitchell Starc',runs:25,wk:0,hit:4,four:true,six:false,extra:4,total:24,faced:12,bowlerWickets:0,...overrides});
function run(groups,balls,m={},r={}){
 const p={...defaults,projection:false,rules:[{id:'rule',on:true,format:'T20',match:'18',groups,...r}]};
 const a=evaluate({...base,log:[d(18,{over:3,ball:6})]},p);
 return evaluate({...base,balls:balls.at(-1).balls,runs:balls.at(-1).runs,log:balls,...m},p,a.s);
}
test('AND groups and OR alternatives, match selection and format isolation',()=>{
 const rule=[[{type:'rate',value:7},{type:'four',player:'Shreyas Iyer, Rohit Sharma'}],[{type:'maximum',player:'Abhishek Sharma'}]];
 assert.equal(run(rule,[d(19)]).alerts.length,1);
 assert.equal(run(rule,[d(19,{runs:21})]).alerts.length,0);
 assert.equal(run(rule,[d(19,{runs:21,batter:'Abhishek Sharma',hit:6,four:false,six:true})]).alerts.length,1);
 assert.equal(run(rule,[d(19)],{format:'ODI'}).alerts.length,0);
 assert.equal(run(rule,[d(19)],{id:'20'}).alerts.length,0);
});
test('two player milestones within one innings, ID and alias matching',()=>{
 const result=run([[{type:'milestone',player:'Shreyas Iyer',ids:['12'],value:50},{type:'milestone',player:'Rohit Sharma',value:50}]],
 [d(19,{batterId:'12',batter:'SS Iyer',total:52,runs:111}),d(20,{total:51,runs:115})]);
 assert.equal(result.alerts.length,1);
 assert.equal(run([[{type:'four',player:'Vaibhav Sooryavanshi'}]],[d(19,{batter:'Vaibhav Suryavanshi'})]).alerts.length,1);
});
test('no record prediction until 12 legal balls, then any refresh, no repeats',()=>{
 const m={...base,teams:[{name:'Nepal'},{name:'Oman'}],category:'Exceptional',runs:35,balls:11};
 assert.equal(projection(m,defaults),0);
 assert.equal(evaluate(m,defaults).alerts.length,0);
 m.balls=12;
 const a=evaluate(m,defaults);
 assert.equal(a.alerts.length,1);assert.match(a.alerts[0].title,/350/);assert.ok(a.s.exception);
 assert.equal(evaluate(m,defaults,a.s).alerts.length,0);
 assert.equal(projection({...m,limit:60},defaults),175);
 assert.equal(projection({...m,format:'Test'},{...defaults,testOvers:100}),1750);
 assert.equal(special({...m,target:200},defaults).length,0);
 assert.equal(special({...m,wk:10},defaults).length,0);
 assert.equal(special({...m,state:'post'},defaults).length,0);
 assert.equal(recordKey({...m,category:'India Women'}),'WomenT20');
 assert.equal(recordKey({...m,category:'WPL'}),'WPL');
 assert.ok(special({...m,balls:15,runs:46},defaults).some(x=>x[0]==='projection'));
});
test('16 additional conditions are available in each format and actually fire',()=>{
 assert.equal(Object.keys(kinds).length,29);
 const rules={four:{},maximum:{six:true,four:false},fours:{},dots:{extra:0,four:false},dismissed:{out:true},haul:{bowlerWickets:1,out:true},facedBalls:{faced:1},streak:{},dry:{four:false},lowRate:{runs:1},lost:{wk:1},projected:{},spell:{},oversDone:{},batNow:{},bowlNow:{}};
 for(const format of ['Test','T20','ODI'])for(const [type,o] of Object.entries(rules)){
  const g=[[{type,value:1,window:6}]];
  const p={...defaults,projection:false,rules:[{id:'rule',on:true,format,groups:g}]};
  const first=evaluate({...base,format,balls:0,runs:0,log:[]},p);
  const x=d(19,o);
  const second=evaluate({...base,format,balls:19,runs:x.runs,wk:x.wk,log:[x]},p,first.s);
  assert.equal(second.alerts.length,1,format+' '+type);
 }
});
test('tomorrow uses alternate scoreboard if primary is missing',async()=>{
 const original=global.fetch;
 try{
  const e={id:'123',class:{eventType:'ODI',internationalClassId:'2'},date:'2026-12-19T08:30Z',fullStatus:{type:{state:'pre',description:'Scheduled'}},competitors:[{name:'IND',displayName:'India'},{name:'SL',displayName:'Sri Lanka'}]};
  global.fetch=async url=>url.includes('scorepanel')?Response.json({scores:[]}):Response.json({sports:[{id:'200',leagues:[{id:'7',events:[e]}]}]});
  const [m]=await dayFixtures('20261219');
  assert.equal(m.state,'pre');assert.equal(scope(m,defaults),'International');
  assert.equal(dayKey(1,new Date(2026,11,31,23,25).getTime()),'20270101');
 }finally{global.fetch=original}
});
test('scorecard parser ignores unplayed batters and strips HTML from delivery text',()=>{
 const v=scorecard({header:{id:'18',competitions:[{competitors:[{team:{abbreviation:'IND'},linescores:[{isBatting:true,period:1,runs:50,wickets:0}]}],commentaries:{a:{sequence:1,shortText:'Lyon to Gill',text:'<b>FOUR</b>',over:{overs:3.2}}}}]}},base);
 assert.equal(v.innings[0].score,'50/0');assert.equal(v.comments[0].body,'FOUR');
});

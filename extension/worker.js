import {storeCard,readCard} from './detail-store.js';
import {scores,dayKey,schedule,getMatch,scope,isActive,hasRows} from './feed.js';
import {api,firefox,internal} from './platform.js';
import {preferences} from './preferences.js';
import {ping} from './ping.js';
import {defaults,evaluate,quiet} from './rules.js';
const db=api.storage.local;
db.setAccessLevel?.({accessLevel:'TRUSTED_CONTEXTS'}).catch(()=>{});
const prefs=async()=>{
 try{return preferences((await db.get('prefs')).prefs)}
 catch{return {...defaults,on:false}}
};
let loadingCalendar;
async function updateCalendar(force=false){
 const {calendar={},next=[]}=await db.get(['calendar','next']);
 if(loadingCalendar)return loadingCalendar;
 const age=Date.now()-(calendar.at||0);
 if(!force&&!calendar.loading&&calendar.date===dayKey()&&age<(calendar.failed?300000:1800000))return;
 if(force&&age<15000&&!calendar.loading)return;
 loadingCalendar=schedule(calendar.items||next,calendar=>db.set({calendar})).finally(()=>loadingCalendar=null);
 return loadingCalendar;
}
async function showMatch(id){
 if(!/^\d+$/.test(id))return;
 await api.storage.session.set({focusMatch:{id,at:Date.now()}});
 try{
  const w=await api.windows.getLastFocused({windowTypes:['normal']});
  if(!w.focused)await api.windows.update(w.id,{focused:true});
  if(firefox)await api.action.openPopup();else await api.action.openPopup({windowId:w.id});
 }catch{badge('1','#147954')}
}
async function banner(a){
 const w=await api.windows.getLastFocused({windowTypes:['normal']});
 const id=crypto.randomUUID();
 const prior=await api.storage.session.get(null);
 const stale=Object.keys(prior).filter(k=>k.startsWith('toast')&&(!prior[k]?.at||Date.now()-prior[k].at>60000));
 if(stale.length)await api.storage.session.remove(stale);
 await api.storage.session.set({['toast'+id]:{title:a.title,body:a.body,match:a.match||'',at:Date.now()}});
 try{
  await api.windows.create({url:api.runtime.getURL('alert.html#'+id),type:'popup',...(firefox?{allowScriptsToClose:true}:{focused:false}),width:375,height:191,
   top:Math.round((w.top||0)+84),left:Math.round((w.left||0)+w.width-395)});
 }catch(err){await api.storage.session.remove('toast'+id);throw err}
}
function badge(text,color){
 api.action.setBadgeBackgroundColor({color});
 api.action.setBadgeText({text});
}
async function notify(a,p){
 const report=[];
 a={...a,title:String(a.title).slice(0,160),body:String(a.body).slice(0,240)};
 if(a.match)api.runtime.sendMessage({preview:a}).catch(()=>{});
 if(p.banner){
  try{await banner(a);report.push('Top-right alert opened')}catch{report.push('Top-right window unavailable')}
 }
 if(p.desktop){
  try{
   const id='cp_'+(a.match||'test')+'_'+crypto.randomUUID();
   if(api.notifications.getPermissionLevel&&await api.notifications.getPermissionLevel()!=='granted')throw Error('Chrome notification permission disabled');
   await api.notifications.create(id,{type:'basic',iconUrl:api.runtime.getURL('128.png'),title:a.title,message:a.body,...(firefox?{}:{priority:1,silent:true,buttons:a.match?[{title:'View match'},{title:'Mute match'}]:[]})});
   const registered=await api.notifications.getAll?.();
   report.push(registered?.[id]?'Desktop alert registered in browser':'Desktop delivery unconfirmed');
  }catch{report.push('Desktop alert blocked')}
 }
 if(p.sound&&p.volume>0&&a.sound)try{const result=await ping(p.volume);report.push(result?'Chime played':'Chime unavailable')}catch{report.push('Sound unavailable')}
 else report.push('Sound muted');
 return report.join(' · ')||'History only';
}
// Paused games do not need continuous polling. Preserve the last complete
// scorecard and warm it once on a cold start without delaying live alerts.
const pausedRequests=new Map();
async function warmPaused(m){
 const last=pausedRequests.get(m.id);
 if(last&&Date.now()-last<300000)return;
 pausedRequests.set(m.id,Date.now());
 const saved=await readCard(m.id);
 if(hasRows(saved)&&saved.comments?.length&&Date.now()-saved.at<300000)return;
 const {card}=await getMatch(m,{interactive:true});
 await storeCard(card);
}
async function refresh(){
 const {board={},memory={}}=await db.get(['board','memory']);
 let p=await prefs();
 if(!p.on){badge('Ⅱ','#64748b');return}
 updateCalendar().catch(()=>{});
 const now=Date.now();
 if(board.checked&&now-board.checked<9000){
  const n=board.matches?.filter(isActive).length;
  badge(board.error?'!':n?String(n):'',board.error?'#bc483f':'#147954');return;
 }
 let result;
 try{result=await scores()}catch(err){
  await db.set({board:{...board,error:err.message,checked:now}});badge('!','#bc483f');return;
 }
 const all=result.matches, memo={},alerts=[];
 for(const [id,at] of pausedRequests)if(now-at>300000)pausedRequests.delete(id);
 const previous=new Map((board.matches||[]).map(m=>[m.id,m]));
 const finishing=m=>isActive(previous.get(m.id)||{})&&!isActive(m)&&m.state!=='pre';
 for(const m of all){
  if(!scope(m,p)||m.category==='Exceptional'||m.state==='pre')continue;
  const old=previous.get(m.id);
  if(old?.period===m.period&&old.card){
   m.card=old.card;
   if(!isActive(m)&&old.log)m.log=old.log;
  }
  if(m.state==='in'&&!isActive(m)&&!finishing(m)&&m.period){
   const current=m.card?.innings?.find(x=>x.period===m.period);
   if(!current||current.score!==m.runs+'/'+m.wk||!m.card?.comments?.length)
    warmPaused(m).catch(()=>{});
  }
 }
 const todo=all.filter(m=>scope(m,p)&&m.category!=='Exceptional'&&m.bat>=0&&m.period&&(isActive(m)||finishing(m)));
 for(let i=0;i<todo.length;i+=4)await Promise.all(todo.slice(i,i+4).map(async m=>{
  const prior=previous.get(m.id),same=prior&&prior.period===m.period;
  if(same&&!m.target&&prior.target)m.target=prior.target;
  const log=same?prior.log||[]:[];
  if(same)m.card=prior.card;
  if(same&&!finishing(m)&&prior.runs===m.runs&&prior.wk===m.wk&&prior.balls===m.balls&&prior.detailsAt&&now-prior.detailsAt<60000&&log.at(-1)?.balls===m.balls){
   m.log=log;m.detailsAt=prior.detailsAt;return;
  }
  try{
   const {log:incoming,card}=await getMatch(m);
   if(hasRows(card)||!hasRows(m.card))m.card=card;
   if(finishing(m))storeCard(m.card).catch(()=>{});
   m.detailsAt=now;
   m.log=[...new Map([...log,...incoming].map(d=>[d.seq,d])).values()].sort((a,b)=>a.seq-b.seq).slice(-36);
   const last=m.log.at(-1);
   if(last&&last.balls===m.balls&&last.runs===m.runs&&last.target)m.target=last.target;
  }catch{m.log=log;m.detailError=true}
 }));
 p=await prefs();if(!p.on)return;
 for(const m of all){
  if(!scope(m,p)||(m.state==='post'&&!memory[m.id]))continue;
  if(m.state==='pre'){memo[m.id]={period:0,at:now};continue}
  if(m.state==='post'&&memory[m.id]?.final){memo[m.id]=memory[m.id];m.exception=memo[m.id].exception;continue}
  if(!isActive(m)&&m.state==='in'&&!finishing(m)){
   memo[m.id]=memory[m.id]?{...memory[m.id],at:now}:{period:m.period,at:now,balls:m.balls,wk:m.wk,seq:0};
   m.exception=memo[m.id].exception;continue
  }
  const out=evaluate(m,p,memory[m.id],now);
  out.s.final=m.state==='post';memo[m.id]=out.s;m.exception=out.s.exception;
  alerts.push(...out.alerts);
 }
 const matches=all.filter(m=>scope(m,p)&&(m.category!=='Exceptional'||m.exception));
 const count=matches.filter(isActive).length;
 const boardNew={matches,fast:all.some(m=>isActive(m)&&scope(m,p)),source:result.source,checked:now,success:Date.now(),total:all.length,
  domestic:[...new Set(all.filter(m=>m.category==='Domestic').flatMap(m=>m.teams.map(t=>t.name)))]};
 await db.set({memory:memo,board:boardNew});
 badge(count?String(count):'','#147954');
 if(alerts.length){
  const silent=quiet(p);
  for(const a of alerts)a.quiet=silent;
  const history=(await db.get('history')).history||[];
  await db.set({history:[...alerts.reverse(),...history].slice(0,100)});
  if(!silent){
   const groups=new Map();
   for(const a of alerts){
    const g=groups.get(a.match);
    if(g){g.title+=' • '+a.title;g.sound||=a.sound}else groups.set(a.match,{...a});
   }
   let sounded=false;
   for(const a of groups.values()){await notify(a,{...p,sound:p.sound&&!sounded});sounded||=a.sound}
  }
 }
}
let pending,timer;
function tick(){
 if(!pending)pending=refresh().catch(async e=>{
  const {board={}}=await db.get('board');await db.set({board:{...board,error:e.message,checked:Date.now()}});badge('!','#bc483f');
 }).finally(async()=>{
  pending=null;clearTimeout(timer);
  const {board}=await db.get('board');
  if((await prefs()).on&&!board?.error&&board?.fast)timer=setTimeout(tick,14500);
 });
 return pending;
}
async function arm(){
 if((await prefs()).on){
  if(!await api.alarms.get('monitor'))await api.alarms.create('monitor',{periodInMinutes:.5});
  return tick();
 }
 await api.alarms.clear('monitor');clearTimeout(timer);badge('Ⅱ','#64748b');
}
api.runtime.onInstalled.addListener(()=>arm());
api.runtime.onStartup.addListener(arm);
api.alarms.onAlarm.addListener(a=>{if(a.name==='monitor')tick()});
api.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.prefs)arm()});
api.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(!internal(sender)||!msg)return;
 if(!['refresh','test','match','calendar'].includes(msg.action))return;
 (async()=>{
  if(msg.action==='match')return showMatch(msg.id);
  if(msg.action==='calendar'){updateCalendar(true).catch(()=>{});return 'Refreshing schedule'}
  if(msg.action==='refresh'){await arm();return 'Checked'}
  const p=await prefs();
  return notify({title:'CricPulse test • Bumrah is bowling',body:'Example only • This is a test of your alert settings.',sound:true},p);
 })().then(reply,e=>reply(e.message));return true;
});
async function click(id,index){
 if(!/^cp_(test|[0-9]{1,20})_/.test(id))return;
 const match=id.split('_')[1];
 if(index===1){
  const p=await prefs();if(!p.muted.includes(match))p.muted=[...p.muted,match].slice(-500);await db.set({prefs:p});
 }else{
  if(match==='test')await api.action.openPopup().catch(()=>{});else await showMatch(match);
 }
 api.notifications.clear(id);
}
api.notifications.onClicked.addListener(id=>click(id,0));
api.notifications.onButtonClicked?.addListener(click);
arm();

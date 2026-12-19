// Read JSON only. No remotely hosted scripts or page access.
const base='https://site.api.espn.com/apis/site/v2/sports/cricket/';
const header='https://site.web.api.espn.com/apis/v2/scoreboard/header?sport=cricket';
export const norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export const same=(a,b)=>!!norm(a)&&norm(a)===norm(b);
export const balls=o=>Math.floor(+o)*6+Math.round((+o%1)*10);
export const overs=b=>Math.floor(b/6)+'.'+b%6;
const full=['India','Australia','England','New Zealand','South Africa','Pakistan','West Indies','Zimbabwe','Ireland','Afghanistan','Bangladesh','Sri Lanka'];
export const franchises=['Chennai Super Kings','Delhi Capitals','Gujarat Titans','Kolkata Knight Riders','Lucknow Super Giants','Mumbai Indians','Punjab Kings','Rajasthan Royals','Royal Challengers Bengaluru','Sunrisers Hyderabad','Delhi Capitals Women','Gujarat Giants Women','Mumbai Indians Women','Royal Challengers Bengaluru Women','UP Warriorz Women'];
export const teams=[...full,'India Women','India Under-19s',...franchises,'Mumbai','Karnataka','Punjab','Tamil Nadu','Delhi','Bengal','Kerala','Gujarat','Haryana','Hyderabad (India)','Baroda','Saurashtra','Rajasthan'];
export const isFav=(t,favs)=>favs.some(f=>same(t.name,f)||same(t.code,f));
export function category(m){
 const names=m.teams.map(t=>t.name), label=[m.league,m.desc,...names].join(' ');
 if(!['Test','ODI','T20'].includes(m.format)||/\b(T10|The Hundred|100-ball|street premier|T20 Blast Junior)\b/i.test(label))return '';
 if(/women'?s? premier league|\bWPL\b/i.test(m.league))return 'WPL';
 if(/indian premier league|\bIPL\b/i.test(m.league)||m.lid==='8048')return 'IPL';
 const women=/women|girls|\bW-?19\b/i.test(label)||[8,9,10].includes(m.int);
 if(/under[ -]?19|\bu-?19/i.test(label))return !women&&names.some(n=>/^India (Under[ -]?19|U-?19)/i.test(n))?'India U19':'';
 if(women&&names.some(n=>/^India Women$/i.test(n)))return 'India Women';
 if(women&&names.some(n=>/^(India|England|Australia|South Africa|New Zealand|Pakistan|Bangladesh|West Indies|Sri Lanka|Ireland|Zimbabwe|Afghanistan) (A )?Women$/i.test(n)))return '';
 if(m.int>0||names.every(n=>full.includes(n))){
  if(women)return '';
  return names.every(n=>full.includes(n))?'International':'Exceptional';
 }
 return 'Domestic';
}
export function scope(m,p){
 const c=m.category;
 if(!c||!p.formats.includes(m.format))return '';
 if(c==='Domestic'&&!m.teams.some(t=>isFav(t,p.teams)))return '';
 if(c==='Exceptional'&&!p.special)return '';
 return c;
}
export const isActive=m=>m.state==='in'&&!/stumps|lunch|tea break|^tea$|rain|delay|break|suspend|wet outfield|drinks|bad light|dinner/i.test(m.phase);
function event(e,l){
 const c=e.competitions?.[0]||e,s=c.fullStatus||c.status,cl=c.class||{};
 if(!s?.type||c.competitors?.length!==2||!/^\d+$/.test(e.id)||!/^\d+$/.test(l.id))return;
 const desc=c.title||c.description||'',league=l.name||'',period=+s.period||0,phase=s.type.description||'';
 const state=/^(result|no result|cancelled|abandoned|match drawn|tied|postponed)$/i.test(phase)?'post':s.type.state;
 if(!['in','post','pre'].includes(state))return;
 const teams=c.competitors.map(x=>({id:String(x.id),name:String((x.team||x).displayName||x.name||'').slice(0,150),code:String((x.team||x).abbreviation||x.name||x.team?.displayName||'').slice(0,30),score:String(x.score||'').slice(0,220)}));
 if(teams.some(t=>!t.name)||![league,desc,phase,cl.eventType].every(v=>typeof v==='string')||!Number.isInteger(period)||period<0)return;
 const m={id:String(e.id),lid:String(l.id),teams,league,desc,start:Date.parse(e.date),phase,period,state,session:String(s.session||'').slice(0,80),summary:String(s.summary||'').slice(0,500),format:cl.eventType,int:+cl.internationalClassId||0};
 m.category=category(m);
 // The fixture feed can provide an innings summary before player data arrives.
 m.totals=c.competitors.flatMap((x,i)=>(x.linescores||[]).filter(y=>y?.isBatting).map(y=>({
  period:+y.period,team:teams[i].code,score:y.runs+'/'+y.wickets,overs:y.overs
 }))).sort((a,b)=>a.period-b.period);
 m.url='https://www.espn.com/cricket/series/'+m.lid+'/game/'+m.id;
 const link=e.links?.find(x=>x.rel?.includes('summary'))?.href||e.link||e.links?.[0]?.href;
 if(/^https:\/\/www\.espn\.(in|com|co\.uk|com\.au)\/cricket\//.test(link))m.url=link;
 let line;
 for(const [i,x] of c.competitors.entries()){
  const r=rows(x.linescores).find(y=>y.isBatting&&+y.period===period);
  if(r||String(x.id)===String(s.battingTeamId)){line=r;m.bat=i;break}
 }
 if(m.bat===undefined)m.bat=teams.findIndex(t=>/\d(?:\.\d)?(?:\/[\d.]+)? ov/.test(t.score));
 if(m.bat>=0){
  const score=teams[m.bat].score.split('&').at(-1).trim(),v=score.match(/^(\d+)(?:\/(\d+))?/),o=score.match(/\(([\d.]+)(?:\/([\d.]+))? ov/);
  m.runs=+(v?.[1]??line?.runs??0);
  m.wk=+(v?.[2]??line?.wickets??0);
  m.balls=balls(o?.[1]??line?.overs??0);
  m.target=+(score.match(/target (\d+)/i)?.[1]||0);
  const needed=m.summary.match(/(?:require|need)s? (\d+) (?:more )?runs?/i)?.[1];
  if(needed&&(period===4||period===2&&m.format!=='Test'))m.target=m.runs+Number(needed);
  m.limit=o?.[2]?balls(o[2]):m.format==='T20'?120:m.format==='ODI'?300:0;
  if(period===2&&m.limit&&!m.target&&!/DLS|D\/L|revised/i.test(m.summary)){
   const first=parseInt(teams[1-m.bat].score);
   if(Number.isFinite(first))m.target=first+1;
  }
 }
 return m;
}
export function parse(data){
 const groups=data.scores||data.sports?.find(x=>x.name==='Cricket'||x.id=='200'||x.slug==='cricket')?.leagues;
 if(!Array.isArray(groups))throw Error('Unrecognised scoreboard response');
 const found=new Map();
 for(const g of rows(groups))for(const e of rows(g.events)){
  let m;
  try{m=event(e,g.leagues?.[0]||g)}catch{continue}
  if(m?.category&&!found.has(m.id))found.set(m.id,m);
  if(found.size>500)throw Error('Too many fixtures');
 }
 if(!found.size&&groups.length)throw Error('No readable fixtures');
 return [...found.values()];
}
export function deliveries(data,m){
 const h=data.header;
 if(String(h?.id)!==m.id)throw Error('Match ID mismatch');
 const c=h.competitions?.[0];
 return Object.values(c?.commentaries||{}).filter(d=>d&&+d.period===m.period&&d.batsman?.athlete?.name&&d.bowler?.athlete?.name&&d.innings&&d.over&&+d.sequence).map(d=>({
  seq:+d.sequence,over:+d.over.number,ball:+d.over.ball,balls:+d.innings.balls,at:+d.bbbTimestamp||0,
  bowlerWickets:+d.bowler.wickets,bowlerRuns:+d.bowler.conceded,wide:+d.over.wide,noBall:+d.over.noBall,
  batterId:String(d.batsman.athlete.id||''),bowlerId:String(d.bowler.athlete.id||''),partnerId:String(d.otherBatsman?.athlete?.id||''),batter:d.batsman.athlete.displayName||d.batsman.athlete.name,bowler:d.bowler.athlete.displayName||d.bowler.athlete.name,
  partner:d.otherBatsman?.athlete?.displayName||'',partnerRuns:+d.otherBatsman?.totalRuns||0,
  total:+d.batsman.totalRuns,faced:+d.batsman.faced,hit:+d.batsman.runs,extra:+d.scoreValue,charged:Math.max(0,+d.scoreValue-(+d.over.byes||0)-(+d.over.legByes||0)),
  four:!!d.boundary&&+d.batsman.runs===4,six:!!d.boundary&&+d.batsman.runs===6,out:!!d.dismissal?.dismissal,dismissed:d.dismissal?.batsman?.athlete?.displayName,dismissedId:String(d.dismissal?.batsman?.athlete?.id||""),
  runs:+d.innings.runs,wk:+d.innings.wickets,target:+d.innings.target,limit:+d.innings.ballLimit
 })).sort((a,b)=>a.seq-b.seq);
}
async function json(url,{signal,allowCached=false}={}){
 const res=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:signal||AbortSignal.timeout(9000)});
 if(!res.ok)throw Error('HTTP '+res.status);
 const date=Date.parse(res.headers.get('date'));
 if(!allowCached&&date&&Date.now()-date>150000&&!url.includes('?dates='))throw Error('Outdated feed response');
 // Limit decoded bytes as well as the declared size (which may be compressed).
 const limit=8*1024*1024;
 if(!res.body||Number(res.headers.get('content-length'))>limit){
  await res.body?.cancel();throw Error('Empty or oversized feed');
 }
 const reader=res.body.getReader(),decoder=new TextDecoder();
 let text='',size=0;
 while(true){
  const {done,value}=await reader.read();
  if(done)break;
  size+=value.byteLength;
  if(size>limit){await reader.cancel();throw Error('Feed exceeds size limit')}
  text+=decoder.decode(value,{stream:true});
 }
 return JSON.parse(text+decoder.decode());
}
export async function scores(){
 try{return {matches:parse(await json(base+'scorepanel')),source:'ESPN'}}
 catch(err){
  try{return {matches:parse(await json(header)),source:'ESPN alternate'}}
  catch(other){throw Error('ESPN unavailable ('+err.message+' / '+other.message+')')}
 }
}

export function dayKey(offset=0,now=Date.now()){
 const d=new Date(now);d.setDate(d.getDate()+offset);
 return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('');
}
export async function dayFixtures(day){
 if(!/^\d{8}$/.test(day))throw Error('Invalid date');
 const sources=[base+'scorepanel?dates='+day,header+'&dates='+day];
 for(const url of sources){
  try{
   const group=parse(await json(url));
   const rows=group.filter(m=>m.state==='pre'&&Number.isFinite(m.start));
   if(rows.length)return rows;
   if(url===sources[1])return [];
  }catch{}
 }
 throw Error('Day unavailable');
}
export async function schedule(previous=[],update=()=>{}){
 const now=Date.now(),map=new Map(previous.filter(m=>m.start>now&&m.start<now+9*86400000).map(m=>[m.id,m])),seen=new Set();
 let failed=0;
 // Keep tomorrow independent of later days. Cache valid prior results on partial errors.
 for(const offsets of [[1,0],[2,3,4],[5,6,7]]){
  const batches=await Promise.all(offsets.map(i=>dayFixtures(dayKey(i,now)).catch(()=>{failed++;return null})));
  for(const [i,batch] of batches.entries()){
   if(!batch)continue;
   const day=dayKey(offsets[i],now);
   for(const [id,m] of map)if(dayKey(0,m.start)===day&&!seen.has(id))map.delete(id);
   for(const m of batch)if(m.start>now&&m.start<now+9*86400000){map.set(m.id,m);seen.add(m.id)}
  }
  await update({items:[...map.values()],failed,loading:offsets.at(-1)!==7,at:now,date:dayKey(0,now)});
 }
}
const rows=x=>Array.isArray(x)?x.filter(Boolean):[];
const stats=line=>Object.fromEntries(rows(line?.statistics?.categories).flatMap(c=>rows(c.stats).map(x=>[x.name,x.displayValue??x.value])));
const name=x=>String(x?.displayName||x?.name||'').slice(0,150);
const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
export function scorecard(data,m){
 if(String(data?.header?.id)!==String(m.id))throw Error('Scorecard did not match');
 const comp=data.header.competitions?.[0]||{},innings=[],squads=[];
 for(const r of rows(data.squads))squads.push({team:name(r.team),names:rows(r.athletes).map(name).filter(Boolean)});
 if(!squads.length)for(const r of rows(data.rosters))squads.push({team:name(r.team),names:rows(r.roster).map(x=>name(x.athlete)).filter(Boolean)});
 for(const t of rows(comp.competitors))for(const l of rows(t.linescores)){
  if(!l.isBatting||!Number.isInteger(+l.period))continue;
  const batting=[],bowling=[],a=stats(l);
  for(const r of rows(data.rosters))for(const x of rows(r.roster)){
   const line=rows(x.linescores).find(z=>+z.period===+l.period);
   if(!line)continue;
   const v=stats(line),player=name(x.athlete);
   if(+v.batted||+v.ballsFaced)batting.push({order:+v.battingPosition,values:[player+(+v.notouts?' *':v.dismissalCard?' · '+v.dismissalCard:''),v.runs,v.ballsFaced,v.fours,v.sixes,v.strikeRate]});
   if(+v.bowlingPosition||+v.balls)bowling.push({order:+v.bowlingPosition,values:[player,v.overs,v.maidens,v.conceded,v.wickets,v.economyRate]});
  }
  const sorted=rows=>rows.sort((x,y)=>x.order-y.order).map(x=>x.values);
  innings.push({period:+l.period,team:t.team?.abbreviation||m.teams?.find(x=>x.id===String(t.id))?.code||"Innings",score:l.runs+'/'+l.wickets,overs:l.overs,extras:a.extras,rr:a.runRate,batting:sorted(batting),bowling:sorted(bowling),fall:rows(l.fow).map(x=>x.runs+'–'+x.wicketNumber+' '+name(x.athlete)+' ('+x.wicketOver+')')});
 }
 const comments=commentRows(comp.commentaries).slice(0,36);
 return {id:m.id,venue:data.gameInfo?.venue?.fullName||'',squads,innings:innings.sort((a,b)=>a.period-b.period),comments,at:Date.now()};
}
function commentRows(source){
 return Object.values(source||{}).filter(x=>x?.over&&x.shortText).sort((a,b)=>b.sequence-a.sequence).map(d=>({
  seq:+d.sequence,period:d.period,over:d.over.overs??d.over.actual,heading:clean(d.shortText).slice(0,300),body:clean(d.text).slice(0,2500),out:!!d.dismissal?.dismissal,dismissed:d.dismissal?.batsman?.athlete?.displayName,dismissedId:String(d.dismissal?.batsman?.athlete?.id||""),hit:!!d.boundary
 }));
}

// Both ESPN hosts are covered by the existing permissions. A slow primary
// can still finish even if the alternate request fails immediately.
const alternate=base.replace('site.api.','site.web.api.');
function fixture(m){
 if(!/^\d+$/.test(m.id)||!/^\d+$/.test(m.lid))throw Error('Invalid fixture');
}
export function reason(e){
 if(e?.name==='TimeoutError'||e?.name==='AbortError')return 'ESPN took too long to respond';
 if(e instanceof TypeError)return 'Could not connect to ESPN';
 if(e instanceof SyntaxError)return 'ESPN returned an unreadable response';
 return e?.message||'ESPN did not respond';
}
async function fromEither(path,m,read,interactive){
 const stop=new AbortController();
 const timeout=AbortSignal.timeout(interactive?22000:11500);
 const abort=()=>stop.abort(timeout.reason);
 timeout.addEventListener('abort',abort,{once:true});
 let timer,start;
 const gate=new Promise(resolve=>{start=resolve;timer=setTimeout(resolve,interactive?2800:4000)});
 async function load(host){
  const body=await json(host+m.lid+'/'+path,{signal:stop.signal,allowCached:interactive||!isActive(m)});
  return read(body);
 }
 const primary=load(base).catch(err=>{start();throw err});
 const secondary=gate.then(()=>load(alternate));
 try{return await Promise.any([primary,secondary])}
 catch(e){
  const errors=e.errors||[e];
  throw Error([...new Set(errors.map(reason))].join(' / '));
 }finally{
  clearTimeout(timer);timeout.removeEventListener('abort',abort);stop.abort();
 }
}
export function hasRows(c){
 return !!c?.innings?.some(x=>x.batting?.length||x.bowling?.length);
}
export async function getMatch(m,{interactive=false}={}){
 fixture(m);
 let partial;
 try{
  return await fromEither('summary?event='+m.id,m,data=>{
   const card=scorecard(data,m);
   let log=[];
   try{log=deliveries(data,m)}catch{} // A bad delivery must not discard valid tables.
   const result={log,card};
   if(hasRows(card)||m.state==='pre'&&card.squads.some(s=>s.names.length))return result;
   if(card.comments.length||card.innings.length||card.squads.some(s=>s.names.length)){
    if(!partial||card.comments.length>partial.card.comments.length)partial=result;
   }
   throw Error('No player figures published for this match');
  },interactive);
 }catch(err){if(partial)return partial;throw err}
}
export async function latestComments(m){
 fixture(m);
 if(!Number.isInteger(+m.period)||!(m.period>0))return [];
 // The play-by-play endpoint lists the oldest balls first. Request the
 // page containing the current over, including room for wides and no-balls.
 const size=40;
 const page=async n=>fromEither('playbyplay?event='+m.id+'&period='+Number(m.period)+'&page='+n+'&limit='+size,m,data=>{
  const c=data?.commentary;
  if(data.header?.id&&String(data.header.id)!==m.id)throw Error('Commentary did not match');
  if(!Array.isArray(c?.items))throw Error('No commentary available');
  return {last:Math.min(500,Number(c.pageCount)||1),items:c.items.filter(x=>+x?.period===+m.period&&(!x.team?.id||m.teams.some(t=>String(t.id)===String(x.team.id))))};
 },true);
 const guess=Math.min(500,Math.max(1,Math.ceil((m.balls||1)/size)));
 let batch=await page(guess);
 if(batch.last!==guess)batch=await page(batch.last);
 if(batch.last>1&&batch.items.length<12){
  const before=await page(batch.last-1).catch(()=>null);
  if(before)batch.items=[...before.items,...batch.items];
 }
 return [...new Map(commentRows(batch.items).map(c=>[c.seq,c])).values()].slice(0,24);
}
export const detail=async m=>(await getMatch(m)).log;

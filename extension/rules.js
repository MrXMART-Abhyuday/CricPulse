import {same,norm,isFav,scope,overs} from './feed.js';
export const kinds={rate:'Run rate above',wicket:'Wicket falls',bowling:'Starts bowling an over',boundaries:'Boundaries in a window',batting:'First ball faced',milestone:'Batter reaches',strike:'Strike rate above',six:'Sixes in a window',score:'Team reaches',required:'Required rate above',finish:'Close chase',over:'Runs in one over',collapse:'Wickets in a window'};
export const playerKinds=['bowling','boundaries','batting','milestone','strike','six'];
export const windowKinds=['boundaries','six','collapse','finish'];
Object.assign(kinds,{four:'Batter hits a four',maximum:'Batter hits a six',fours:'Fours in a window',dots:'Consecutive dots by bowler',dismissed:'Batter dismissed',haul:'Bowler reaches wickets',facedBalls:'Batter faces balls',streak:'Consecutive boundaries',dry:'Deliveries without a boundary',lowRate:'Run rate below',lost:'Team loses wickets',projected:'Projected score reaches',spell:'Bowler concedes in this over',oversDone:'Overs completed',batNow:'Batter at crease',bowlNow:'Current bowler'});
playerKinds.push('four','maximum','fours','dots','dismissed','haul','facedBalls','streak','spell','batNow','bowlNow');
windowKinds.push('fours');
export const noNumber=['batting','bowling','wicket','maximum','four','dismissed','batNow','bowlNow'];
export const bowlingTypes=['bowling','dots','haul','spell','bowlNow'];
export const defaults={
 banner:true,projection:true,testOvers:180,
 records:{Test:952,ODI:498,T20:344,IPL:287,WPL:225,WomenTest:603,WomenODI:491,WomenT20:427,YouthODI:480},
 on:true,sound:true,volume:55,desktop:true,quiet:false,from:'23:00',to:'07:00',
 formats:['Test','ODI','T20'],teams:['India','India Women','India Under-19s'],players:['Jasprit Bumrah','Rohit Sharma'],pins:[],muted:[],
 special:true,high:{T20:250,ODI:400,Test:650},chase:{T20:225,ODI:350,Test:400},
 rules:[
  {id:'rate',type:'rate',value:7,min:3,team:'India',cool:300},
  {id:'w',type:'wicket',team:'@',cool:0},
  {id:'j',type:'bowling',player:'Jasprit Bumrah'},
  {id:'r',type:'boundaries',value:2,window:6,player:'Rohit Sharma',cool:60},
 ].map(x=>({on:true,format:'',min:0,team:'',player:'',sound:true,cool:0,...x}))
};
export const crr=m=>m.balls?m.runs*6/m.balls:0;
export const rrr=m=>m.target&&m.limit>m.balls?Math.max(0,(m.target-m.runs)*6/(m.limit-m.balls)):0;
export const title=m=>m.teams.map(x=>x.code).join(' v ');
export const score=m=>m.bat>=0?m.teams[m.bat].code+' '+m.runs+'/'+m.wk+' ('+overs(m.balls)+')':title(m);
export const pinned=(m,p)=>p.pins.includes(m.id)||m.teams.some(t=>isFav(t,p.teams));
export function label(r){
 if(r.groups)return r.groups.map(group=>group.map(c=>label(c)).join(' AND ')).join(' OR ');
 let t=kinds[r.type];
 if(r.type==='boundaries'||r.type==='six')t=r.value+(r.type==='six'?' sixes':' boundaries')+' in '+r.window+' balls';
 else if(r.type==='finish')t='Need ≤ '+r.value+' in ≤ '+r.window+' balls';
 else if(r.type==='collapse')t=r.value+' wickets in '+r.window+' balls';
 else if(!noNumber.includes(r.type))t+=' '+r.value;
 if(r.type==='fours')t=r.value+' fours in '+r.window+' balls';
 if(r.type==='strike')t+=' after '+(r.faced||1)+' balls';
 return (r.player?(r.player==='@'?'Favourite players':r.player)+' · ':'')+t;
}
export function quiet(p,date=new Date()){
 const t=String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0');
 return p.quiet&&(p.from<p.to?t>=p.from&&t<p.to:t>=p.from||t<p.to);
}
export function recordKey(m){
 if(['IPL','WPL'].includes(m.category))return m.category;
 if(m.category==='India Women')return 'Women'+m.format;
 if(m.category==='India U19'&&m.format==='ODI')return 'YouthODI';
 return m.format;
}
export function projection(m,p){
 const length=m.format==='Test'?6*(p.testOvers||180):m.limit||(m.format==='T20'?120:300);
 if(m.balls<12||m.balls>=length||m.wk>=10||m.state!=='in')return 0;
 return Math.floor(m.runs*length/m.balls);
}
export function special(m,p){
 const a=[];
 if(!p.special||!(m.bat>=0)||!m.balls)return a;
 if(m.runs>=p.high[m.format])a.push(['high',m.teams[m.bat].name+' reached '+p.high[m.format]+' in a '+m.format]);
 const benchmark={T20:259,ODI:435,Test:418}[m.format];
 const history=['Exceptional','International'].includes(m.category)&&m.target>benchmark&&m.period===(m.format==='Test'?4:2);
 if(history&&m.state==='in'&&m.wk<10&&m.runs>=m.target*.50&&m.runs<m.target)
  a.push(['benchmark','Chasing '+m.target+' · above the historic '+benchmark+' target']);
 if(!history&&m.target>=p.chase[m.format]&&m.runs>=m.target*.75&&m.wk<10&&m.runs<m.target&&m.state==='in')
  a.push(['chase','Big chase · '+(m.target-m.runs)+' needed for '+m.target+(m.limit?' off '+Math.max(0,m.limit-m.balls):'')]);
 if((history||m.target>=p.chase[m.format])&&m.runs>=m.target)a.push(['win','Huge chase completed · target '+m.target]);
 const record=(p.records||defaults.records)[recordKey(m)],estimate=projection(m,p);
 if(p.projection!==false&&estimate>record&&m.runs<=record&&(!m.target||m.target>record))
  a.push(['projection',m.teams[m.bat].name+' on pace for '+estimate+' · above '+record+' at '+crr(m).toFixed(2)+'/over'+(m.format==='Test'?' over '+p.testOvers+' overs':'')]);
 return a;
}
function player(name,r,p,id){
 if(id&&(r.ids?.includes(id)||(r.player==='@'&&p.playerIds?.includes(id))))return true;
 const alias=x=>norm(x).replace(/s(?:oo|u)ryava(?:n|m)sh[iy]/g,'suryavanshi').replace('shreays','shreyas');
 const match=q=>alias(name)===alias(q)||(alias(q).length>2&&alias(name).split(' ').includes(alias(q)));
 return !r.player||(r.player==='@'?p.players.some(match):r.player.split(',').some(match));
}
function team(m,r,p){
 if(!r.team)return true;
 if(r.team==='@')return pinned(m,p);
 const t=bowlingTypes.includes(r.type)?1-m.bat:m.bat;
 return isFav(m.teams[t],[r.team]);
}
// Each entry in memory belongs to a single match innings. A first observation
// establishes a baseline for events. Conditions already true can fire once.
export function evaluate(m,p,old,now=Date.now()){
 const alerts=[],seq=m.log?.at(-1)?.seq||0;
 const first=old&&now-old.at<120000&&m.period>old.period&&m.balls<=6;
 const prev=old?.period===m.period?old:first?{period:m.period,seq:0,balls:0,wk:0,at:old.at}:null;
 const recent=prev&&now-prev.at<120000;
 const s={period:m.period,at:now,wk:m.wk,runs:m.runs,balls:m.balls,seq:Math.max(prev?.seq||0,seq),seen:{...prev?.seen},last:{...prev?.last},active:{},exception:prev?.exception||false};
 if(!scope(m,p)||!(m.bat>=0)||!m.period||m.state==='pre')return {s,alerts};
 if(prev&&m.balls<prev.balls&&m.state!=='post')return {s:prev,alerts};
 const send=(key,text,r={})=>{
  if(s.seen[key])return;
  s.seen[key]=1;
  if(p.muted.includes(m.id)||(!recent&&m.state==='post'))return;
  if(r.id&&s.last[r.id]&&now-s.last[r.id]<r.cool*1000)return;
  if(r.id)s.last[r.id]=now;
  alerts.push({title:String(text).slice(0,500),body:title(m)+' • '+score(m),fixture:{id:m.id,lid:m.lid,teams:m.teams,league:m.league,format:m.format,desc:m.desc,state:m.state,period:m.period,start:m.start,category:m.category,bat:m.bat,balls:m.balls,runs:m.runs,wk:m.wk,limit:m.limit,target:m.target,summary:m.summary,phase:m.phase},match:m.id,at:now,sound:r.sound!==false});
 };
 for(const [key,text] of special(m,p)){s.exception=true;send(key,text)}
 if(m.category==='Exceptional')return {s,alerts};
 const log=m.log||[],fresh=log.filter(d=>recent&&(prev.seq||prev.balls===0)&&d.seq>prev.seq&&(!d.at||now-d.at<120000));
 // AND inside a group, OR between groups. Replay new deliveries in order
 // so a later ball in the same refresh cannot hide an earlier event.
 const players=Object.assign(Object.create(null),prev?.players);
 s.players=players;
 const remember=d=>{
  if(!d)return;
  const bat=norm(d.batter),bowl=norm(d.bowler);
  players[bat]={...players[bat],name:d.batter,id:d.batterId,runs:d.total,faced:d.faced};
  players[bowl]={...players[bowl],name:d.bowler,id:d.bowlerId,wickets:d.bowlerWickets};
  if(d.partner)players[norm(d.partner)]={...players[norm(d.partner)],name:d.partner,id:d.partnerId,runs:d.partnerRuns};
 };
 for(const d of log)if(!fresh.includes(d))remember(d);
 const frames=fresh.map(d=>({d,match:{...m,balls:d.balls,runs:d.runs??m.runs,wk:d.wk??m.wk}}));
 if(!frames.length||fresh.at(-1)?.balls!==m.balls||frames.at(-1)?.match.runs!==m.runs)frames.push({d:null,match:m});
 let lastWk=prev?.wk;
 const active={...prev?.active};
 for(const {d,match:q} of frames){
  remember(d);
  const last=d||log.at(-1);
  const chunk=d?log.filter(x=>x.seq<=d.seq):log;
  const thisOver=chunk.filter(x=>x.over===last?.over);
  const fell=recent&&q.wk>lastWk;
  function check(c,multi){
   if(!team(q,c,p))return;
   const t=c.type,v=c.value,who=bowlingTypes.includes(t)?last?.bowler:last?.batter;
   const ok=condition=>condition?{text:label(c)}:null;
   const event=(condition,key,text)=>condition?{key:t+key,text:text||label(c)}:null;
   if(t==='rate')return ok(crr(q)>v);
   if(t==='lowRate')return ok(q.balls>0&&crr(q)<v);
   if(t==='required')return ok(rrr(q)>v);
   if(t==='score')return ok(q.runs>=v);
   if(t==='oversDone')return ok(q.balls>=v*6);
   if(t==='lost')return ok(q.wk>=v);
   if(t==='projected')return ok(projection(q,p)>=v);
   if(t==='finish')return ok(q.limit>q.balls&&q.target>q.runs&&q.wk<10&&q.target-q.runs<=v&&q.limit-q.balls<=c.window);
   if(t==='wicket')return event(fell,q.wk,'Wicket! '+q.teams[q.bat].code+' lose wicket '+q.wk);
   if(multi&&['milestone','haul','facedBalls','strike'].includes(t)){
    return ok(Object.values(players).some(x=>player(x.name,c,p,x.id)&&(t==='milestone'?x.runs>=v:t==='haul'?x.wickets>=v:t==='facedBalls'?x.faced>=v:x.faced>=(c.faced||1)&&100*x.runs/x.faced>v)));
   }
   if(!last||(!d&&last.balls!==q.balls))return;
   if(t==='batNow'){
    const partnerOut=last.out&&last.dismissed&&same(last.dismissed,last.partner);
    return ok(((!last.out||partnerOut)&&player(last.batter,c,p,last.batterId))||
     (last.partner&&!partnerOut&&player(last.partner,c,p,last.partnerId)));
   }
   if(t==='bowlNow')return ok(player(last.bowler,c,p,last.bowlerId));
   if(!d)return;
   if(t==='dismissed')return event(d.out&&player(d.dismissed||who,c,p,d.dismissedId||d.batterId),d.seq,(d.dismissed||who)+' dismissed');
   if(!player(who,c,p,bowlingTypes.includes(t)?d.bowlerId:d.batterId))return;
   const desc=who+' · '+label({...c,player:''});
   if(t==='bowling')return event(d.ball===1||chunk.at(-2)?.over===d.over-1,who+d.over,who+' bowling · over '+d.over);
   if(t==='batting')return event(d.faced===1,who,who+' is batting');
   if(t==='milestone')return event(d.total>=v&&d.total-d.hit<v,who,desc);
   if(t==='strike')return event(d.faced>=(c.faced||1)&&100*d.total/d.faced>v,who,desc);
   if(t==='haul')return event(d.bowlerWickets>=v&&d.out,who,desc);
   if(t==='facedBalls')return event(d.faced===v,who,desc);
   if(t==='four'||t==='maximum')return event(t==='four'?d.four:d.six,d.seq,desc);

   const hits=chunk.slice(-c.window);
   if(['boundaries','fours','six'].includes(t)){
    const hit=x=>same(x.batter,d.batter)&&((x.six&&t!=='fours')||(x.four&&t!=='six'));
    return event(hit(d)&&hits.filter(hit).length>=v,d.seq,desc);
   }
   if(t==='collapse')return event(d.out&&hits.filter(x=>x.out).length>=v,d.seq);
   if(t==='over'||t==='spell'){
    const runs=thisOver.reduce((n,x)=>n+(t==='spell'?(same(x.bowler,d.bowler)?x.charged??x.extra:0):x.extra),0);
    return event(runs>=v,d.over,t==='spell'?desc:label(c));
   }
   const streak=chunk.slice(-v);
   if(t==='streak')return event(streak.length===v&&streak.every(x=>same(x.batter,d.batter)&&(x.four||x.six)),d.seq,desc);
   if(t==='dots')return event(streak.length===v&&streak.every(x=>same(x.bowler,d.bowler)&&x.extra===0&&!x.out),d.seq,desc);
   if(t==='dry')return event(streak.length===v&&streak.every(x=>!x.four&&!x.six),d.seq);
  }
  for(const r of p.rules){
   if(!r.on||(r.format&&q.format!==r.format)||(r.match&&r.match!==m.id)||q.balls<6*(r.min||0))continue;
   const groups=r.groups||[[r]],messages=[],keys=[];
   for(const [i,group] of groups.entries()){
    const id=r.id+'-'+i, parts=group.map(c=>check(c,group.length>1));
    const met=parts.length&&parts.every(Boolean);
    const keysHere=parts.filter(x=>x?.key).map(x=>x.key);
    if(met&&(keysHere.length||!active[id])){
     messages.push(parts.map(x=>x.text).join(' AND '));
     keys.push(id+':'+(keysHere.join(',')||q.balls));
    }
    active[id]=!!met;
   }
   if(keys.length)send(keys.join('|'),messages.join(' • '),r);
  }
  lastWk=q.wk;
 }
 // Keep de-duplication state bounded during long Tests and rule edits.
 const ids=new Set(p.rules.map(r=>r.id));
 s.active=Object.fromEntries(Object.entries(active).filter(([k])=>ids.has(k.slice(0,k.lastIndexOf('-')))));
 s.last=Object.fromEntries(Object.entries(s.last).filter(([k])=>ids.has(k)));
 const keys=Object.keys(s.seen);
 for(const k of keys.slice(0,-1200))if(k.includes(':'))delete s.seen[k];
 return {s,alerts};
}

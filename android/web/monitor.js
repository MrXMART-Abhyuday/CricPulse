// Native handler keeps this event page on a short cadence during matches.
let pending;
async function display(){
 const {board={}}=await db.get('board');
 const p=await prefs();
 if(!p.on)return;
 const live=(board.matches||[]).filter(m=>m.state==='in'&&scope(m,p)&&!p.muted.includes(m.id));
 const favourites=live.filter(m=>pinned(m,p)).sort((a,b)=>Number(isActive(b))-Number(isActive(a)));
 const next=(board.matches||[]).concat((await db.get('calendar')).calendar?.items||[])
  .filter(m=>m.state==='pre'&&m.start>Date.now()&&pinned(m,p)&&scope(m,p)&&m.category!=='Exceptional')
  .sort((a,b)=>a.start-b.start)[0];
 const time=t=>new Date(t).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
 const date=t=>new Date(t).toLocaleString('en-IN',{weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
 const stamp=board.success?' • '+time(board.success):'';
 const lines=favourites.map(m=>m.teams.map(t=>t.code+' '+t.score).join('  ·  ')+'\n'+(m.summary||m.phase));
 const headline=lines.length?lines[0].split('\n')[0]:next?'Next • '+title(next):'CricPulse • Monitoring';
 const body=lines.length?[lines[0].split('\n').slice(1).join(' '),...lines.slice(1)].join('\n'):next?date(next.start):live.length?live.length+' other matches in progress':'Waiting for favourite teams';
 PulseDevice.score((board.error?'Saved • ':'')+headline,body+(board.error?'\nFeed unavailable. Retrying':'')+stamp,
  favourites[0]?.id||next?.id||'',!!board.fast&&!board.error);
}
globalThis.phoneTick=async (calendar=false)=>{
 if(calendar)updateCalendar(true).catch(()=>{});
 if(!pending)pending=refresh().then(display).catch(async err=>{
   const {board={}}=await db.get('board');
   await db.set({board:{...board,error:'Could not refresh scores',checked:Date.now()}});
   await display();
 }).finally(()=>{pending=null});
 return pending;
};
globalThis.phoneTick();

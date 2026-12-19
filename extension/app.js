import {api,firefox,internal} from './platform.js';
import {preferences} from './preferences.js';
import {renderInto} from './render.js';
import {readCard,storeCard} from './detail-store.js';
import {scope,teams,isActive,same,overs,balls,norm,dayKey,getMatch,hasRows,latestComments,reason} from './feed.js';
import {defaults,kinds,playerKinds,windowKinds,label,crr,rrr,pinned,title,noNumber,bowlingTypes,projection} from './rules.js';
const $=s=>document.querySelector(s),db=api.storage.local,mini=document.body.classList.contains('popup');
let p,b,historyList,page=location.hash.slice(1)||'Matches',view='Live',loaded=false,tipTimer;
const html=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clock=t=>new Date(t).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const when=t=>new Date(t).toLocaleString('en-IN',{weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
let cal={},format='T20',chosenDay='',detailId='',detailTab='Scorecard',period=0,fromPage='Matches',editAt,editing,noticeTimer;
let expanding=false,volumeTimer,volumeClick,sliding=false,playerIndex=[];
const cache=new Map(),requests=new Set(),failures=new Map(),ballRequests=new Set(),ballErrors=new Map(),extraComments=new Map();
const known='Vaibhav Sooryavanshi|Shreyas Iyer|Abhishek Sharma|Rohit Sharma|Virat Kohli|Jasprit Bumrah|Hardik Pandya|Shubman Gill|Suryakumar Yadav|Yashasvi Jaiswal|Sanju Samson|KL Rahul|Rishabh Pant|Ishan Kishan|Smriti Mandhana|Harmanpreet Kaur|Jemimah Rodrigues|Shafali Verma|Deepti Sharma|Rinku Singh|Tilak Varma|MS Dhoni|Ravindra Jadeja|Kuldeep Yadav|Mohammed Siraj|Arshdeep Singh|Babar Azam|Glenn Maxwell|Ben Stokes|Joe Root|Steve Smith|Travis Head|Rashid Khan|Pat Cummins|Josh Hazlewood|Kane Williamson|Mitchell Starc|Suryansh Shedge|Prabhsimran Singh|Priyansh Arya|Sai Sudharsan|Riyan Parag|Yuzvendra Chahal|Ruturaj Gaikwad|Shivam Dube|Ajinkya Rahane|Nitish Kumar Reddy|Mohammed Shami|Rajat Patidar|Prasidh Krishna|Harshit Rana|Axar Patel|Washington Sundar|Ravi Bishnoi|Bhuvneshwar Kumar|Shashank Singh|Tim David|Phil Salt|David Miller|Jos Buttler|Nicholas Pooran|Sunil Narine|Andre Russell'.split('|');
const namesMap=new Map();
fetch('players.json').then(r=>r.json()).then(rows=>{
 for(const [primary,id,...others] of rows){
  for(const n of [primary,...others])if(!namesMap.has(norm(n)))namesMap.set(norm(n),id);
 }
 playerIndex=[...new Set(rows.flatMap(([n,id,...alt])=>[n,...alt]))].map(n=>[n,norm(n)]);
}).catch(()=>{});
const iconVolume=()=>icon(p.sound&&p.volume?'speaker':'mute');
function audioControl(){
 if(!expanding)return btn('volume',iconVolume(),'volume','Click to mute or restore · Double-click for volume');
 return '<div class="level">'+input('quickVolume',p.sound?p.volume:0,'range','min="0" max="100" aria-label="Alert volume"')+'<output>'+(p.sound?p.volume:0)+'</output>'+btn('done',icon('close'),'','Close volume')+'</div>';
}
const icons={
 Matches:'M3 5h18v13H3z M8 22h8 M7 14l4-5 3 3 3-4',
 Rules:'M6 17h12l-2-3V9a4 4 0 0 0-8 0v5z M10 20q2 2 4 0 M12 3V2',
 Favourites:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
 History:'M4 6v5h5 M4 11a8.5 8.5 0 1 1 1.5 6 M12 7v5l4 2',
 Settings:'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11 M8 4h4v4H8zM13 10h4v4h-4zM6 16h4v4H6z',
 refresh:'M20 4v6h-6M20 10A8 8 0 1 0 19 16',
 speaker:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 expand:'M14 4h6v6M20 4l-9 9M10 5H4v15h15v-6',
 mute:'M4 4l16 16M9 5l3-2v5m0 5v7l-6-5H3V9h3m11-2q4 4 1 8',
 plus:'M12 5v14M5 12h14',right:'M9 6l6 6-6 6',close:'M5 5l14 14M19 5L5 19'
};
const icon=(n,fill=false)=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[n]}"/></svg>`;
const btn=(cmd,txt,cls='',hint='')=>`<button type="${cmd==='add'?'submit':'button'}" class="${cls}" data-do="${html(cmd)}" ${hint?'title="'+html(hint)+'" aria-label="'+html(hint)+'"':''}>${txt}</button>`;
const change=(cmd,on,hint)=>`<button role="switch" aria-label="${html(hint)}" aria-checked="${!!on}" class="switch ${on?'yes':''}" data-do="${html(cmd)}"></button>`;
const row=(text,control,sub='')=>`<div class="row"><div><b>${text}</b>${sub?'<small>'+sub+'</small>':''}</div>${control}</div>`;
const section=(txt,body,action='')=>`<section><header><h2>${txt}</h2>${action}</header>${body}</section>`;
const empty=(heading,note)=>`<div class="empty"><b>${heading}</b><small>${note}</small></div>`;
function allMatches(){
 const byId=new Map((cal.items||[]).filter(m=>m.start>Date.now()).map(m=>[m.id,m]));
 for(const m of b.matches||[])if(m.state!=='pre'||m.start>Date.now())byId.set(m.id,m);
 return [...byId.values()];
}
const matchlist=()=>allMatches().filter(m=>scope(m,p)&&(m.category!=='Exceptional'||m.exception));
const club=(t,i)=>`<span class="club c${i}">${html(String(t.code||t.name).slice(0,3))}</span>`;
function card(m,hero=false,inside=false){
 const d=m.log?.at(-1),pre=m.state==='pre',live=m.state==='in',pin=p.pins.includes(m.id),muted=p.muted.includes(m.id);
 const detail=live&&d&&!m.detailError&&Math.abs(d.balls-m.balls)<=3;
 const aligned=detail&&d.balls===m.balls&&m.runs===d.runs&&m.wk===d.wk;
 const current=p.on&&!b.error&&Date.now()-b.success<90000;
 const head=`<header><div class="inline"><span class="state ${isActive(m)&&current?'live':''}">${html(pre?'Upcoming':live?(current?m.phase:'Saved'):'Result')}</span><span>${html(m.desc?.toLowerCase().includes(m.format.toLowerCase())?m.desc:[m.format,m.desc].filter(Boolean).join(' · '))}${m.session?' · '+html(m.session):''}</span></div>
 <div class="inline">${live?btn('mute:'+m.id,icon('mute'),muted?'gold':'',muted?'Unmute match':'Mute match'):''}${btn('pin:'+m.id,icon('Favourites',pin),pin?'gold':'',pin?'Unpin match':'Pin match')}</div></header>`;
 const lines=m.teams.map((t,i)=>`<div class="side">${club(t,i)}<strong>${html(t.name)}</strong>${pre?'':'<strong class="score">'+html(t.score.split(' (')[0]||'—')+'</strong>'}${t.score.includes(' (')?'<span>'+html(t.score.slice(t.score.indexOf(' (')+1))+'</span>':''}</div>`).join('');
 const numbers=live&&m.balls?`<span>CRR <b>${crr(m).toFixed(2)}</b></span>${rrr(m)?'<span>RRR <b>'+rrr(m).toFixed(2)+'</b></span>':''}`:'';
 const pace=projection(m,p);
 const log=detail?m.log.slice(-6).map(x=>`<i class="${x.out?'out':x.four||x.six?'hit':''}">${x.out?'W':html(x.extra||'•')}</i>`).join(''):'';
 return `<article class="${hero?'hero':''}"><div class="field">${head}<div class="sides">${lines}</div><div class="summary">${html(pre?when(m.start):m.summary||m.phase)}</div>
 <div class="stats">${numbers}${pace&&!m.target?'<span>Projected <b>'+pace+'</b>'+(m.format==='Test'?' at '+html(p.testOvers)+' ov':'')+'</span>':''}${isActive(m)&&!detail?'<span>Scores only</span>':detail&&!aligned?'<span>Through '+overs(d.balls)+' ov</span>':''}${log?'<div class="balls">'+log+'</div>':''}</div></div>
 ${detail?`<div class="duo"><span>${aligned?'Last ball':'At '+overs(d.balls)+' ov'} · ${html(d.bowler)} to ${html(d.batter)}${d.out?' · OUT':' · '+d.total+' ('+d.faced+')'}</span>${d.partner&&!mini?'<span>'+html(d.partner)+' '+d.partnerRuns+'</span>':''}</div>`:''}
 <footer><span>${html(m.league)}</span>${inside?(m.category==='Exceptional'||m.state==='post'?'':btn('matchRule:'+m.id,'+ Alert','link')):btn('detail:'+m.id,(pre?'Preview':'Scorecard')+icon('right'),'link')}</footer></article>`;
}
function ruleList(short=false){
 return p.rules.map((r,i)=>r.format!==format?'':row(btn('edit:'+i,html(label(r)),'text'),change('rule:'+i,r.on,'Toggle '+label(r)),html([r.groups?.flat().length>1?'Combined rule':r.team==='@'?'Favourite matches':r.team||'Any team',r.match?fixtureName(r.match):r.format,r.min?'After '+r.min+' overs':''].filter(Boolean).join(' · ')))).join('')||empty('No rules yet','Create an alert for a player or match situation.');
}
function history(short=false){
 return historyList.slice(0,short?3:100).map(a=>row(html(a.title),btn('detail:'+a.match,icon('right'),'link','View scorecard'),html(a.body)+'<br>'+when(a.at)+(a.quiet?' · Quiet hours':''))).join('')||empty('No alerts yet','Your next matching event will appear here.');
}
function matches(){
 const all=matchlist(),rank=m=>(isActive(m)?10:0)+(pinned(m,p)?5:0)+(m.category==='Domestic'?0:1);
 const tabs={Live:all.filter(m=>m.state==='in').sort((a,b)=>rank(b)-rank(a)),Upcoming:all.filter(m=>m.state==='pre').sort((a,b)=>a.start-b.start),Results:all.filter(m=>m.state==='post').sort((a,b)=>b.start-a.start)};
 const list=view==='Upcoming'&&chosenDay?tabs.Upcoming.filter(m=>dayKey(0,m.start)===chosenDay):tabs[view];
 let out=`<div class="tabs">${Object.keys(tabs).map(k=>btn('tab:'+k,k+' <span>'+tabs[k].length+'</span>',view===k?'selected':'')).join('')}</div>`;
 if(view==='Upcoming'){
  const days=[...new Set(tabs.Upcoming.map(m=>dayKey(0,m.start)))];
  out+='<div class="days">'+btn('day:','All',!chosenDay?'selected':'')+days.map(k=>btn('day:'+k,k===dayKey(0)?'Today':k===dayKey(1)?'Tomorrow':new Date(tabs.Upcoming.find(m=>dayKey(0,m.start)===k).start).toLocaleDateString('en-IN',{weekday:'short',day:'numeric'}),chosenDay===k?'selected':'')).join('')+'</div>';
  out+='<div class="schedule">'+(cal.loading?'Refreshing fixtures…':cal.failed?'Some dates unavailable · cached fixtures shown':'Next 7 days · local time')+btn('schedule','Refresh','link')+'</div>';
 }
 if(view==='Live'&&tabs.Upcoming.length){
  const next=tabs.Upcoming.find(m=>m.teams.some(t=>t.name==='India'))||tabs.Upcoming[0];
  out+=btn('detail:'+next.id,'<span>'+(next.teams.some(t=>t.name==='India')?'Next for India':'Up next')+'<strong>'+html(title(next))+' · '+html(next.format)+'</strong></span><span>'+html(when(next.start))+'</span>'+icon('right'),'next');
 }
 if(!list.length)out+=empty(!loaded||view==='Upcoming'&&cal.loading?'Checking fixtures…':b.error&&!b.success?'Feed unavailable':view==='Live'?'No matching games in progress':'No matching games here',!p.on?'Monitoring is paused.':b.error?'Try refreshing or check your connection.':view==='Live'?'Upcoming fixtures are listed separately. Your alert rules stay active.':'Fixtures depend on ESPN coverage and your selections.');
 else out+=list.map((m,i)=>card(m,!i&&view==='Live')).join('');
 return out;
}
const input=(name,value,type='text',attr='')=>`<input type="${type}" name="${name}" value="${html(value)}" ${attr}>`;
const field=(name,body,cls='')=>`<label class="${cls}">${name}${body}</label>`;
const select=(name,value,options)=>`<select name="${name}">${Object.entries(options).map(([k,v])=>`<option value="${html(k)}" ${String(value)===k?'selected':''}>${html(v)}</option>`).join('')}</select>`;
const opts=a=>Object.fromEntries(a.map(x=>[x,x]));
const suggestions=(key,list)=>`<datalist id="${key}">${[...new Set(list)].map(x=>'<option value="'+html(x)+'"></option>').join('')}</datalist>`;
const available=()=>[...allMatches().flatMap(m=>m.teams.map(t=>t.name)),...teams,...p.teams,...(b.domestic||[]),...matchlist().flatMap(m=>m.teams.map(t=>t.name))];
function favs(){
 return '<div class="grid">'+['teams','players'].map((key,i)=>section(i?'Players':'Teams',`<p>${i?'Use a full name, then select Favourite players in a rule.':'Add a domestic team by its scoreboard name to start following it.'}</p><form data-fav="${key}" class="inline">${input(key,'','text','autocomplete="off" data-search="'+key+'" placeholder="'+(i?'Player name':'Team name')+'" required maxlength="80"')}${btn('add','Add','primary')}</form>
 <div class="suggestions" id="suggest-${key}"></div>
 ${i?'<small>Local search · Cricsheet Register by Stephen Rushe (ODC-By 1.0) and available squads</small>':''}
  ${p[key].map((x,j)=>row(html(x),btn('remove:'+key+':'+j,icon('close'),'','Remove '+x))).join('')}`)).join('')+'</div>'+section('Pinned matches',matchlist().filter(m=>p.pins.includes(m.id)).map(m=>row(html(title(m)),btn('pin:'+m.id,'Unpin','link'),html(m.league))).join('')||empty('No pins','Press the star on a match to pin it.'));
}
function settings(){
 const toggle=(key,name,sub)=>row(name,change('toggle:'+key,p[key],name),sub);
 return '<div class="grid"><main>'+section('Delivery',toggle('banner','Top-right alert window',firefox?'An 11-second extension window. Firefox may bring it to the front.':'An 11-second extension window. Works without access to websites.')+toggle('desktop','Desktop notifications','Your system controls desktop alert placement and may play a sound.')+toggle('sound','Alert sound')+row('Volume',input('volume',p.volume,'range','min="0" max="100"'))+toggle('quiet','Quiet hours','During this time, alerts go to History only.')+row('Local time',`<div class="inline">${input('from',p.from,'time')} – ${input('to',p.to,'time')}</div>`)+btn('test','Send test notification','primary'))+
 section('Record pace',toggle('projection','Watch projected totals','Starts at 2 overs. Uses the current run rate and the innings length. Includes associate nations when exceptional alerts are on.')+row('Test projection in overs',input('testOvers',p.testOvers,'number','min="3" max="500"'))+'<p>Adjust the reference totals below. Unlisted competitions use the format baseline. These are saved benchmarks.</p>'+Object.entries(p.records).map(([k,v])=>row(html(({WomenTest:'Women · Test',WomenODI:'Women · ODI',WomenT20:'Women · T20I',YouthODI:'Under-19 · ODI'})[k]||k),input('records_'+k,v,'number','min="1" max="3000"'))).join(''))+section('Exceptional performances',toggle('special','Watch big scores and chases','Includes associate nations. These are adjustable milestones, not verified records.')+'<p>Alert on totals or when a chase reaches 75% of the target. Set the minimums below. Men’s international targets above historical benchmarks (259 T20I, 435 ODI, 418 Test) also trigger at halfway.</p><div class="limits"><b>Format</b><b>Total</b><b>Target</b>'+['Test','ODI','T20'].map(k=>'<strong>'+k+'</strong>'+['high','chase'].map(x=>input(x+'_'+k,p[x][k],'number','min="1" max="2000" aria-label="'+k+' '+x+'"')).join('')).join('')+'</div>')+
 '</main><aside>'+section('Coverage',['Test','ODI','T20'].map(k=>row(k,change('format:'+k,p.formats.includes(k),k))).join('')+'<p>Men’s internationals, India Women, India men’s U19, IPL, WPL and favourite domestic teams. Associate fixtures are exceptional-only.</p>')+
 section('Feed status','<p>'+html(b.source||'ESPN')+' · '+html(b.total||0)+' fixtures before filtering</p><p>Last successful check<br>'+ (b.success?when(b.success):'Waiting for scores')+'</p><p>Checks approximately every 15–30 seconds during play. Feed delays and browser sleep can extend this.</p>')+
 section('Local settings','<p>Preferences stay in this browser profile. Scores, schedules and match IDs use ESPN feeds. No analytics.</p>'+btn('export','Export','outline')+' '+btn('import','Import','outline')+'<input id="upload" type="file" accept=".json" hidden>')+'</aside></div>';
}
function render(){
 if(!p)return;
 if(sliding)return;
 const scroll=$('.body')?.scrollTop||0;
 const top=btn('go:Matches','<img src="48.png" alt="">Cric<span>Pulse</span>','brand');
 const nav=Object.keys(icons).slice(0,5).map(k=>btn('go:'+k,icon(k)+k,k===page?'active':'')).join('');
 const status=!p.on?'Paused':b.error?'Feed offline':!b.success?'Connecting…':Date.now()-b.success>90000?'Last known scores':'Monitoring';
 const body=detailId?details():page==='Matches'?matches():page==='Favourites'?favs():page==='Settings'?settings():page==='History'?section('Alert history',history()):rulesPage();
 renderInto($('#app'),`<div class="bar"><div class="wrap">${top}<div class="inline">${audioControl()}${expanding?'':btn('go:Settings',icon('Settings'),'','Settings')+change('toggle:on',p.on,'Monitoring')}</div></div></div>
 <div class="wrap body"><header class="heading"><div class="inline meta"><em class="${status==='Monitoring'?'lit':''}"></em>${status} · ${b.success?clock(b.success):'Waiting'}${btn('refresh',icon('refresh'),'','Refresh scores')}</div>
 ${page==='Rules'&&!detailId?btn('edit:new',icon('plus')+' Alert','primary'):page==='History'&&!detailId?btn('clear','Clear','outline'):btn('test',icon('Rules')+' Test','outline')}</header>
 ${b.error||!p.on||status==='Last known scores'?'<div class="warn">'+html(!p.on?'Monitoring paused. Scores are frozen.':b.error||'Waiting for a score update.')+'</div>':''}
 ${body}</div><nav class="bottom">${nav}</nav>`);
 if(mini) $('.body').scrollTop=scroll;
}
function upgrade(data){
 try{return preferences(data,{expand:true})}
 catch{tip('Stored settings need repair. Showing defaults until you import a backup or save.');return {...preferences(defaults,{expand:true}),on:false}}
}
async function load(){
 const x=await db.get(['board','prefs','history','calendar','next']);p=upgrade(x.prefs);b=x.board||{};cal=x.calendar||{items:x.next||[],loading:true};loaded=!!x.board;historyList=x.history||[];
 if(!['INPUT','SELECT'].includes(document.activeElement.tagName)&&!$('#editor').open&&!expanding)render();
}
function tip(t){
 if($('#editor').open){const note=$('#editor p');note.textContent=t;note.className='warn';return}
 const box=$('#notice');box.textContent=t;box.hidden=false;clearTimeout(tipTimer);tipTimer=setTimeout(()=>box.hidden=true,2000);
}
const save=async()=>{if(namesMap.size)p.playerIds=p.players.map(n=>namesMap.get(norm(n))).filter(Boolean);try{p=preferences(p);await db.set({prefs:p});render();return true}catch{await load();tip('Could not save. Check your limits or storage space.');return false}};
const findMatch=id=>allMatches().find(x=>x.id===id)||historyList.find(a=>a.match===id&&a.fixture)?.fixture;
const fixtureName=id=>findMatch(id)?title(findMatch(id)):'Saved match';
const buttons=(keys,val,action)=>'<div class="tabs">'+keys.map(k=>btn(action+':'+k,html(k),k===val?'selected':'')).join('')+'</div>';
function rulesPage(){
 return buttons(['Test','ODI','T20'],format,'formatView')+section(format+' alerts',ruleList(),btn('edit:new',icon('plus'),'square','Add rule'))+
 '<p>Choose a rule to edit it. Each format has its own settings. A rule can follow a single match or all eligible games.</p>';
}
function table(head,rows){
 if(!rows?.length)return '<p>Figures not available yet.</p>';
 return '<table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+html(x??'–')+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function bestCard(m){
 const cards=[cache.get(m.id),m.card].filter(Boolean).sort((a,b)=>b.at-a.at);
 return cards.find(hasRows)||cards[0];
}
function notes(m){
 const choices=[extraComments.get(m.id),cache.get(m.id),m.card].filter(c=>c?.comments?.length);
 return choices.sort((a,b)=>b.comments[0].seq-a.comments[0].seq||b.at-a.at)[0];
}
function totals(m){
 const items=m.totals||[];
 return section('Innings summary',items.length?
  items.map(x=>row(html(x.team)+' · Innings '+html(x.period),html(x.score)+' ('+html(x.overs)+' ov)')).join(''):
  m.teams.map(x=>row(html(x.name),html(x.score||'—'))).join(''));
}
function details(){
 const m=findMatch(detailId);
 const back=btn('back','‹ Back','link');
 if(!m)return back+empty('No longer in the feed','This fixture is unavailable.');
 const c=bestCard(m)||{squads:[],innings:[],comments:[]};
 const busy=requests.has(m.id), loadingBalls=ballRequests.has(m.id);
 const head='<header>'+back+btn('fetch',busy||loadingBalls?'Checking…':'Refresh details','link')+'</header>'+card(m,false,true);
 const tabs=m.state==='pre'?['Squads']:['Scorecard','Commentary','Squads'];
 if(!tabs.includes(detailTab))detailTab=tabs[0];
 let out=head+buttons(tabs,detailTab,'detailsView');
 const source=detailTab==='Commentary'?notes(m):c;
 if(source?.at)out+='<small>'+[html(c.venue),clock(source.at)].filter(Boolean).join(' · ')+'</small>';
 const problem=failures.get(m.id);
 if(detailTab==='Commentary'){
  const comments=source?.comments||[];
  const why=ballErrors.get(m.id);
  out+='<p>ESPNcricinfo · Latest deliveries first</p>';
  if(why&&comments.length)out+='<small>Showing saved deliveries · '+html(why)+'</small>';
  return out+(comments.length?comments.map(d=>'<div class="comment"><span class="'+(d.out?'red':d.hit?'link':'')+'">'+html(d.over)+'</span><div><b>'+html(d.heading)+'</b><small>'+html(d.body)+'</small></div></div>').join(''):loadingBalls||busy?empty('Loading commentary…','Checking the latest deliveries.'):empty('No deliveries available',html(why||'ESPN has not supplied commentary yet.'))+btn('fetch','Retry commentary','outline'));
 }
 if(problem)out+='<p class="feedError">'+(hasRows(c)?'Showing saved figures. ':'')+html(problem)+'. '+btn('fetch','Retry','link')+'</p>';
 if(detailTab==='Squads'&&!c.squads.length&&busy)return out+empty('Loading squads…','Checking ESPN.');
 if(detailTab==='Squads')return out+(c.squads.filter(s=>s.names.length).map(s=>section(html(s.team),s.names.map(n=>row(html(n),btn('fave:'+encodeURIComponent(n),icon('Favourites',p.players.includes(n)),p.players.includes(n)?'gold':'','Favourite '+n))).join(''))).join('')||empty('Squads unavailable','The provider has not supplied a squad.'));
 const inn=c.innings.find(x=>x.period===period)||c.innings.at(-1);
 if(!inn||!hasRows(c))return out+totals(m)+(busy?empty('Loading player figures…','You can open Commentary while this loads.'):!problem?empty('No player figures yet','Innings totals come from the scoreboard.'):'');

 out+='<div class="days">'+c.innings.map(x=>btn('innings:'+x.period,html(x.team)+' · '+x.period,x===inn?'selected':'')).join('')+'</div>';
 return out+section(html(inn.team)+' '+html(inn.score)+' · '+html(inn.overs)+' ov',table(['Batter','R','B','4s','6s','SR'],inn.batting)+'<small>* Not out · Extras '+html(inn.extras??'–')+' · Rate '+html(inn.rr??'–')+'</small>')+section('Bowling',table(['Bowler','O','M','R','W','Econ'],inn.bowling))+(inn.fall.length?section('Fall of wickets',inn.fall.map(x=>'<small>'+html(x)+'</small>').join('')):'');
}
function updateDetails(id){
 if(id===detailId&&!$('#editor').open)render();
}
async function fetchComments(m,force=false){
 if(!m||m.state==='pre'||!m.period||ballRequests.has(m.id))return;
 const existing=notes(m);
 if(!force&&Date.now()-existing?.at<(isActive(m)?20000:300000)&&existing?.comments[0]?.period==m.period&&!failures.has(m.id))return;
 ballRequests.add(m.id);ballErrors.delete(m.id);updateDetails(m.id);
 try{
  const comments=await latestComments(m);
  if(!comments.length)throw Error('No ball-by-ball coverage for this innings');
  const pulls={comments,at:Date.now()};
  extraComments.set(m.id,pulls);
  const c=bestCard(m);
  if(c&&c.id===m.id&&(!c.comments.length||comments[0].seq>c.comments[0].seq))
   storeCard({...c,comments}).catch(()=>{});
 }catch(err){ballErrors.set(m.id,reason(err))}
 finally{ballRequests.delete(m.id);updateDetails(m.id)}
}
async function fetchCard(force=false){
 const m=findMatch(detailId);
 if(!m||requests.has(m.id))return;
 requests.add(m.id);failures.delete(m.id);updateDetails(m.id);
 try{
  const saved=await readCard(m.id).catch(()=>null);
  if(saved&&saved.at>(cache.get(m.id)?.at||0))cache.set(m.id,saved);
  const c=bestCard(m);
  updateDetails(m.id);
  const latest=c?.innings?.find(x=>x.period===m.period);
  const current=hasRows(c)&&latest&&latest.score===m.runs+'/'+m.wk&&balls(latest.overs)===m.balls;
  if(!force&&c&&Date.now()-c.at<(isActive(m)?20000:300000)&&(current||m.state==='pre'&&c.squads.length))return;
  const result=await getMatch(m,{interactive:true});
  if(!hasRows(result.card)&&hasRows(c)){
   if(result.card.comments.length)extraComments.set(m.id,result.card);
   throw Error('ESPN did not return updated player figures');
  }
  cache.set(m.id,result.card);storeCard(result.card).catch(()=>{});
 }catch(err){
  if(!bestCard(m)||!hasRows(bestCard(m)))failures.set(m.id,reason(err));
  else failures.set(m.id,'Refresh failed · '+reason(err));
 }finally{
  requests.delete(m.id);updateDetails(m.id);
  if(detailId===m.id&&detailTab==='Commentary'&&!notes(m)&&!ballErrors.has(m.id))fetchComments(m);
 }
}
function startDetail(id){
 fromPage=page;detailId=id;detailTab='Scorecard';period=0;render();$('.body').scrollTop=0;fetchCard();
}
function playerChoices(){
 const squads=[...cache.values(),...matchlist().map(m=>m.card)].flatMap(c=>c?.squads?.flatMap(s=>s.names)||[]);
 return [...new Set([...known,...p.players,...squads,...matchlist().flatMap(m=>m.log?.flatMap(d=>[d.batter,d.bowler])||[])])];
}
function suggest(el){
 const k=el.dataset.search, target=$('#suggest-'+k);
 if(!target)return;
 const part=el.value.split(',').at(-1),q=norm(part).replace('shreays','shreyas').replace('suryavanshi','sooryavanshi');
 const list=k==='teams'?available():playerChoices();
 const chosen=el.value.split(',').slice(0,-1).map(norm);
 if(k!=='teams'&&k!=='players')list.unshift('Favourite players');
 const local=[...new Set(list)].filter(n=>!chosen.includes(norm(n))&&norm(n).includes(q));
 const byName=local.filter(n=>norm(n).startsWith(q));
 if(k!=='teams'&&q.length>=2)for(const [n,s] of playerIndex)if(s.startsWith(q)&&!chosen.includes(s))byName.push(n);
 const values=[...new Set([...byName,...local])];
 if(k!=='teams'&&q.length>=2&&values.length<10)for(const [n,s] of playerIndex){
  if(s.includes(q)&&!values.includes(n)&&!chosen.includes(s))values.push(n);
  if(values.length>=10)break;
 }
 renderInto(target,values.slice(0,10).map(n=>btn('pick:'+k+':'+encodeURIComponent(n),html(n),'pick')).join(''));
}
function condition(c,g,i){
 const t=c.type,k=g+'-'+i;
 const numeric=(name,value,min=1,max=2000,step=1)=>input(name,value,'number','min="'+min+'" max="'+max+'" step="'+step+'" required');
 const needsCount=!noNumber.includes(t);
 const labels={finish:'Maximum runs needed',rate:'Runs per over',lowRate:'Runs per over',required:'Runs per over',strike:'Strike rate',milestone:'Runs',score:'Runs',over:'Runs',spell:'Runs',projected:'Runs',oversDone:'Overs',haul:'Wickets',facedBalls:'Balls',lost:'Wickets',dots:'Balls',dry:'Balls'};
 const who=bowlingTypes.includes(t)?'Bowling team':'Batting team';
 const teamsList=Object.fromEntries([['','Any team'],['@','Favourite matches'],...[...new Set([...(c.team&&c.team!=='@'?[c.team]:[]),...available()])].sort().map(x=>[x,x])]);
 return (i?'<div class="join">AND</div>':'')+'<div class="cond" data-cond="'+k+'"><header><b>Condition '+(i+1)+'</b>'+((editing.groups.length>1||i||editing.groups[g].length>1)?btn('drop:'+g+':'+i,icon('close'),'','Remove condition'):'')+'</header>'+
 field('When',select('type',t,kinds))+field(who,select('team',c.team,teamsList))+
 (playerKinds.includes(t)?field('Players · any of these names',input('player',c.player==='@'?'Favourite players':c.player,'text','placeholder="Type names, separated by commas" autocomplete="off" data-search="p'+k+'" maxlength="350"'))+'<div class="suggestions" id="suggest-p'+k+'"></div>':'')+
 '<div class="fields">'+(needsCount?field(labels[t]||'Count',numeric('value',c.value??1,1,['dots','streak','dry','boundaries','six','fours','collapse'].includes(t)?18:2000,['rate','required','lowRate','strike'].includes(t)?.1:1)):'')+
 (windowKinds.includes(t)?field(t==='finish'?'Balls left at most':'Last deliveries',numeric('window',c.window||6,1,t==='finish'?300:18)):'')+
 (t==='strike'?field('Balls faced',numeric('faced',c.faced||10)):'')+'</div></div>';
}
function edit(index,m){
 editAt=index;
 const r=p.rules[index]||{format:m?.format||format,match:m?.id||'',type:'rate',value:7,min:0,cool:0,on:true,sound:true,player:'',team:''};
 editing=structuredClone(r);
 if(!editing.groups)editing.groups=[[{type:r.type,value:r.value,player:r.player,team:r.team,window:r.window,faced:r.faced}]];
 drawEditor();$('#editor').showModal();$('#editor').scrollTop=0;
}
function drawEditor(){
 const r=editing;
 const matches=matchlist().filter(m=>m.format===r.format&&m.state!=='post'&&m.category!=='Exceptional');
 const options={'':'Every eligible match'};
 for(const m of matches)options['m'+m.id]=title(m)+' · '+when(m.start);
 if(r.match&&!options['m'+r.match])options['m'+r.match]=fixtureName(r.match);
 renderInto($('#editor'),'<form id="ruleform"><header><h2>'+(editAt==='new'?'New':'Edit')+' alert</h2>'+btn('close',icon('close'),'','Cancel')+'</header><div class="fields">'+field('Format',select('format',r.format,opts(['Test','ODI','T20'])))+field('After overs',input('min',r.min,'number','min="0" max="500" required'))+'</div>'+field('Match',select('match',r.match?'m'+r.match:'',options))+
 r.groups.map((group,g)=>(g?'<div class="join or">OR</div>':'')+group.map((c,i)=>condition(c,g,i)).join('')+btn('and:'+g,'+ AND condition','outline')).join('')+
 btn('or','+ OR group','outline')+
 '<p>All conditions in one group must match. Any group can trigger the alert. Use separate conditions for two players who must both reach a milestone.</p>'+
 '<div class="fields">'+field('Repeat delay',select('cool',r.cool||0,{0:'No delay',30:'30 seconds',60:'1 minute',300:'5 minutes',900:'15 minutes'}))+field('Alert sound',select('sound',r.sound===false?'off':'on',{on:'Use volume',off:'Silent'}))+'</div><small>Repeat delay limits this alert within one innings. Other rules can still fire.</small><div class="validation"></div><footer>'+(editAt!=='new'?btn('delete:'+editAt,'Delete','danger'):'<span></span>')+'<button class="primary" type="submit">Save alert</button></footer></form>');
}
function capture(){
 const form=$('#ruleform'),els=form.elements;
 const old=editing.format;
 Object.assign(editing,{min:+els.min.value,format:els.format.value,match:old===els.format.value?els.match.value.slice(1):'',cool:+els.cool.value,sound:els.sound.value==='on'});
 for(const block of form.querySelectorAll('[data-cond]')){
  const [g,i]=block.dataset.cond.split('-'),c=editing.groups[g][i];
  const values=Object.fromEntries([...block.querySelectorAll('input,select')].map(el=>[el.name,el.type==='number'?+el.value:el.value.trim()]));
  if(values.type!==c.type){
   values.value=({rate:7,required:10,lowRate:4,score:200,projected:250,finish:20,milestone:50,over:20,strike:150,spell:20})[values.type]||2;
   values.window=6;
  }
  if(!playerKinds.includes(values.type))values.player='';
  if(values.player==='Favourite players')values.player='@';
  values.player=values.player||'';
  editing.groups[g][i]=values;
 }
}
function invalid(msg){
 const zone=$('#editor .validation');zone.textContent=msg;zone.className='validation warn';zone.scrollIntoView({block:'nearest'});
}
async function submitRule(){
 capture();
 for(const group of editing.groups)for(const c of group){
  if(windowKinds.includes(c.type)&&c.type!=='finish'&&c.value>c.window)return invalid('The count must fit inside the delivery window.');
  if(c.player&&c.player.includes('Favourite players')&&c.player!=='@')return invalid('Use Favourite players on its own or enter individual names.');
  c.ids=c.player.split(',').map(n=>namesMap.get(norm(n))).filter(Boolean);
 }
 const r={...editing,type:editing.groups[0][0].type,player:'',team:editing.groups[0][0].team,id:crypto.randomUUID()};
 if(editAt==='new')p.rules.push(r);else p.rules[editAt]=r;
 format=r.format;$('#editor').close();if(await save())tip('Saved for '+r.format);
}

function setVolume(value){
 if(p.volume>0)p.lastVolume=p.volume;
 p.volume=Number(value);p.sound=p.volume>0;
 if(p.sound)p.lastVolume=p.volume;
}
function finishVolume(){
 clearTimeout(volumeTimer);sliding=false;expanding=false;render();
}
function resetVolumeTimer(){
 clearTimeout(volumeTimer);volumeTimer=setTimeout(()=>{if(!sliding)finishVolume()},4200);
}
function volumeClickHandler(event){
 clearTimeout(volumeClick);
 if(event.detail>=2){expanding=true;render();resetVolumeTimer();return}
 volumeClick=setTimeout(async()=>{
  setVolume(p.sound&&p.volume>0?0:p.lastVolume||p.volume||55);
  await save();tip(p.volume?'Volume '+p.volume+'%':'Muted');
 },330);
}
function testNotice(result){
 const el=$('#notice');
 clearTimeout(tipTimer);el.hidden=false;
 renderInto(el,'<header><b>CricPulse · Test alert</b>'+btn('dismiss','×','','Dismiss')+'</header><strong>Bumrah is bowling</strong><small>Example only · '+html(result)+'</small>'+(p.desktop?'<small>No banner? Check system notifications and Do not disturb.</small>':''));
 tipTimer=setTimeout(()=>el.hidden=true,11000);
}
function jump(){if($('.body'))$('.body').scrollTop=0}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-do]');
 if(!e.target.closest('.suggestions')&&!e.target.dataset.search)document.querySelectorAll('.suggestions').forEach(n=>n.replaceChildren());
 if(!button)return;
 const [cmd,key,j]=button.dataset.do.split(':');
 if(cmd==='add')return;
 e.preventDefault();
 if(cmd==='dismiss'){$('#notice').hidden=true;return}
 if(cmd==='volume')return volumeClickHandler(e);
 if(cmd==='done')return finishVolume();
 if(cmd==='pick'){
  const el=document.querySelector('[data-search="'+key+'"]');
  const arr=el.value.split(',').slice(0,-1).map(s=>s.trim()).filter(Boolean);
  el.value=[...arr,decodeURIComponent(j)].join(', ');el.focus();
  $('#suggest-'+key).replaceChildren();return;
 }
 if(cmd==='test'){
  testNotice('Checking delivery…');
  const status=await api.runtime.sendMessage({action:'test'}).catch(()=>'Background service unavailable. Reload CricPulse.');
  testNotice(status);return;
 }
 if(cmd==='refresh'||cmd==='schedule'){
  button.disabled=true;
  try{
   if(cmd==='schedule'||view==='Upcoming')await api.runtime.sendMessage({action:'calendar'});
   if(cmd==='refresh')await api.runtime.sendMessage({action:'refresh'});
   await load();if(detailId)fetchCard(true);
  }catch{tip('Reload the extension to reconnect.')}
  finally{button.disabled=false}return;
 }
 if(cmd==='go'){
  $('#notice').hidden=true;detailId='';page=key;render();jump();return;
 }
 if(cmd==='tab'){view=key;chosenDay='';render();jump();if(view==='Upcoming'&&(!cal.items?.length||cal.failed))api.runtime.sendMessage({action:'calendar'});return}
 if(cmd==='day'){chosenDay=key;render();return}
 if(cmd==='detail')return startDetail(key);
 if(cmd==='back'){detailId='';page=fromPage;render();jump();return}
 if(cmd==='fetch')return detailTab==='Commentary'?fetchComments(findMatch(detailId),true):fetchCard(true);
 if(cmd==='innings'){period=+key;render();return}
 if(cmd==='detailsView'){detailTab=key;render();if(key==='Commentary')fetchComments(findMatch(detailId));return}
 if(cmd==='formatView'){format=key;render();return}
 if(cmd==='matchRule')return edit('new',findMatch(key));
 if(cmd==='close'){$('#editor').close();render();return}
 if(cmd==='edit')return edit(key);
 if(['and','or','drop'].includes(cmd)){
  capture();
  const c={type:'rate',value:7,player:'',team:''};
  if(cmd!=='drop'&&(editing.groups.flat().length>=64||(cmd==='or'?editing.groups.length:editing.groups[key].length)>=32))return invalid('Limit reached. Use another rule.');
  if(cmd==='and')editing.groups[key].push(c);
  else if(cmd==='or')editing.groups.push([c]);
  else{editing.groups[key].splice(+j,1);if(!editing.groups[key].length)editing.groups.splice(+key,1)}
  drawEditor();
  if(cmd!=='drop'){
   const g=cmd==='or'?editing.groups.length-1:+key;
   document.querySelector('[data-cond="'+g+'-'+(editing.groups[g].length-1)+'"]').scrollIntoView({block:'center'});
  }
  return;
 }
 if(cmd==='fave'){
  const n=decodeURIComponent(key);p.players=p.players.includes(n)?p.players.filter(x=>x!==n):[...p.players,n];
 }

 if(cmd==='delete'){p.rules.splice(+key,1);$('#editor').close()}
 if(cmd==='rule')p.rules[key].on=!p.rules[key].on;
 if(cmd==='remove')p[key].splice(+j,1);
 if(cmd==='toggle'){
  if(key==='sound')setVolume(p.sound&&p.volume>0?0:p.lastVolume||p.volume||55);
  else p[key]=!p[key];
 }
 if(['pin','format','mute'].includes(cmd)){
  const list=p[({pin:'pins',mute:'muted',format:'formats'})[cmd]];
  if(list.includes(key)){
   if(cmd==='format'&&list.length===1)return tip('Keep at least one format enabled.');
   list.splice(list.indexOf(key),1);
  }else list.push(key);
 }
 if(cmd==='clear'){await db.set({history:[]});return load()}
 if(cmd==='export'){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));a.download='CricPulse-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return;
 }
 if(cmd==='import')return $('#upload').click();
 await save();
});
document.addEventListener('submit',async e=>{
 if(e.target.id==='ruleform'){e.preventDefault();return submitRule()}
 const k=e.target.dataset.fav;if(!k)return;
 e.preventDefault();const value=e.target.elements[k].value.trim();
 if(value&&!p[k].some(v=>same(v,value)))p[k].push(value);
 await save();
});
document.addEventListener('change',async e=>{
 const el=e.target;
 if(el.name==='quickVolume'){
  setVolume(el.value);sliding=false;resetVolumeTimer();await db.set({prefs:p});return;
 }
 if(el.closest('#ruleform')){
  if(el.name==='type'||el.name==='format'){capture();drawEditor()}
  return;
 }
 if(el.id==='upload'){
  try{
   if(!el.files[0]||el.files[0].size>1000000)throw Error();
   const q=preferences(JSON.parse(await el.files[0].text()),{expand:true,backup:true});
   await db.set({prefs:q});p=q;render();tip('Settings imported');
  }catch{tip('Select a valid CricPulse settings file.')}
  return;
 }
 const [k,f]=el.name.split('_');
 if(!['from','to','volume','high','chase','records','testOvers'].includes(k))return;
 if(!el.value||!el.validity.valid){render();return}
 if(k==='volume')setVolume(el.value);else if(f)p[k][f]=+el.value;else p[k]=k==='testOvers'?+el.value:el.value;
 await save();
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.dataset.search)suggest(el);
 if(el.name==='quickVolume'){
  sliding=true;clearTimeout(volumeTimer);
  $('.level output').textContent=el.value;
 }
});
document.addEventListener('focusin',e=>{if(e.target.dataset.search)suggest(e.target)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanding)finishVolume()});
api.runtime.onMessage.addListener((m,sender,reply)=>{if(internal(sender)&&m?.preview){tip(m.preview.title+' · '+m.preview.body);reply(true)}});
api.storage.onChanged.addListener((c,area)=>{
 const saved=c['savedCard_'+detailId]?.newValue;
 if(area==='local'&&saved&&saved.id===detailId&&saved.at>(cache.get(detailId)?.at||0)){
  cache.set(detailId,saved);failures.delete(detailId);updateDetails(detailId);
 }
 if(area==='local'&&(c.board||c.history||c.prefs||c.calendar))load()});
await load();
if(api.storage.session){
 const {focusMatch}=await api.storage.session.get('focusMatch');
 if(focusMatch){await api.storage.session.remove('focusMatch');if(Date.now()-focusMatch.at<300000)startDetail(focusMatch.id)}
}
api.runtime.sendMessage({action:'refresh'}).catch(()=>tip('Reload the extension to reconnect.'));

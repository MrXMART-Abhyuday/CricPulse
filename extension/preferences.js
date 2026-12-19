// Only persist known fields. Never merge arbitrary JSON into a settings object.
import {defaults,kinds,windowKinds,noNumber} from './rules.js';

function check(valid){if(!valid)throw Error('Invalid CricPulse preferences')}
function record(x){check(x!==null&&typeof x==='object'&&!Array.isArray(x));return x}
function text(x,max=100){check(typeof x==='string'&&x.length<=max&&!/[\u0000-\u001f\u007f]/.test(x));return x}
function count(x,min,max,decimal=false){
 check((decimal?Number.isFinite(x):Number.isInteger(x))&&x>=min&&x<=max);return x
}
function list(x,max){check(Array.isArray(x)&&x.length<=max);return x}
function id(x){check(/^\d{1,20}$/.test(text(x,20)));return x}
function condition(x){
 record(x);
 const type=text(x.type,32);
 check(Object.hasOwn(kinds,type));
 const c={type,team:text(x.team??'',150),player:text(x.player??'',350)};
 if(!noNumber.includes(type)){
  const tiny=['streak','dots','dry','boundaries','collapse','fours','six'].includes(type);
  c.value=count(x.value,1,tiny?18:2000,['rate','lowRate','strike','required'].includes(type));
 }
 if(windowKinds.includes(type)){
  c.window=count(x.window,1,type==='finish'?300:18);
  check(type==='finish'||c.value<=c.window);
 }
 if(type==='strike')c.faced=count(x.faced??1,1,2000);
 if(x.ids)c.ids=list(x.ids,180).map(id);
 return c;
}
function rule(x){
 record(x);
 const key=text(x.id,100);
 check(/^[a-zA-Z0-9_-]+$/.test(key)&&!Object.hasOwn(Object.prototype,key));
 check(typeof x.on==='boolean'&&(x.sound===undefined||typeof x.sound==='boolean'));
 check([0,30,60,300,900].includes(x.cool??0));
 const format=x.format??'';
 check(format===''||defaults.formats.includes(format));
 const r={id:key,on:x.on,format,sound:x.sound!==false,cool:x.cool??0,min:count(x.min??0,0,500),match:x.match?id(x.match):''};
 if(x.groups!==undefined){
  r.groups=list(x.groups,32).map(g=>{check(list(g,32).length>0);return g.map(condition)});
  check(r.groups.length>0&&r.groups.flat().length<=64);
  return {...r,type:r.groups[0][0].type,team:r.groups[0][0].team,player:''};
 }
 return {...r,...condition(x)};
}
export function preferences(input=defaults,{expand=false,backup=false}={}){
 const x=record(input),p=structuredClone(defaults);
 if(backup)check(['teams','players','rules','formats','on'].every(k=>Object.hasOwn(x,k)));
 for(const k of Object.keys(p))if(typeof p[k]==='boolean'&&Object.hasOwn(x,k)){
  check(typeof x[k]==='boolean');p[k]=x[k];
 }
 if(x.overlay===true)p.banner=true; // migrate the former in-page alert
 for(const k of ['from','to'])if(k in x){
  check(/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(text(x[k],5)));p[k]=x[k];
 }
 for(const k of ['volume','lastVolume','testOvers'])if(k in x)
  p[k]=k==='testOvers'?count(x[k],3,500):count(x[k],0,100);
 for(const k of ['records','high','chase'])if(k in x){
  for(const [f,v] of Object.entries(record(x[k]))){
   check(Object.hasOwn(p[k],f));p[k][f]=count(v,1,k==='records'?3000:2000);
  }
 }
 for(const k of ['players','teams','pins','muted','playerIds','formats'])if(k in x)
  p[k]=[...new Set(list(x[k],500).map(n=>['players','teams','formats'].includes(k)?text(n,150):id(n)))];
 check(p.formats.length&&p.formats.every(f=>defaults.formats.includes(f)));
 const rules=list('rules' in x?x.rules:defaults.rules,500).map(rule);
 p.rules=expand?rules.flatMap(r=>r.format?[r]:defaults.formats.map(f=>({...r,format:f,id:r.id+'-'+f}))):rules;
 check(p.rules.length<=500&&new Set(p.rules.map(r=>r.id)).size===p.rules.length);
 check(p.rules.reduce((n,r)=>n+(r.groups?.flat().length||1),0)<=1200);
 return p;
}

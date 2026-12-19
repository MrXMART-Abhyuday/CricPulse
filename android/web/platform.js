// The only network route is intercepted and validated by LocalPage.
const native=globalThis.PulseDevice;
const changed=new Set(), messages=new Set();
const local={
 async getKeys(){return JSON.parse(native.keys())},
 async get(keys){
  const result={};
  for(const k of (keys==null?await this.getKeys():[].concat(keys))){
   const value=native.read(k);
   if(value!=null)result[k]=JSON.parse(value);
  }
  return result;
 },
 async set(obj){
  for(const [key,value] of Object.entries(obj))
   if(!native.write(key,JSON.stringify(value)))throw Error('Device storage unavailable');
 },
 async remove(keys){for(const key of [].concat(keys))native.remove(key)}
};
globalThis.pulseChanged=async key=>{
 const values=await local.get(key);
 for(const listener of changed)listener({[key]:{newValue:values[key]}},'local');
};
export function deliver(a,p){
 return native.alert(String(a.title).slice(0,160),String(a.body).slice(0,240),
  String(a.match||''),!!p.banner,!!p.desktop,p.sound&&a.sound?p.volume:0);
}
export const api={
 storage:{local,onChanged:{addListener(fn){changed.add(fn)}}},
 runtime:{onMessage:{addListener(fn){messages.add(fn)}},async sendMessage(msg){
  if(msg.action==='test'){
   const {preferences}=await import('./preferences.js');
   return deliver({title:'CricPulse test • Bumrah is bowling',body:'Example only • Testing your alert settings.',sound:true},preferences((await local.get('prefs')).prefs));
  }
  if(['refresh','calendar'].includes(msg.action))native.refresh(msg.action==='calendar');
  return 'Checked';
 }}
};
globalThis.browser=api;
export const firefox=false;
export const internal=()=>false;

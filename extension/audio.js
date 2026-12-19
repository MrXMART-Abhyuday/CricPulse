export async function chime(volume){
 if(!Number.isFinite(volume)||volume<=0||volume>100)return false;
 const c=new AudioContext();
 let timer;
 try{
  await Promise.race([c.resume(),new Promise((_,reject)=>{timer=setTimeout(reject,1500)})]);
  for(const [delay,f] of [[0,740],[.12,1108]]){
   const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;
   o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume*.002,t+.015);
   g.gain.exponentialRampToValueAtTime(.0001,t+.38);
   o.connect(g).connect(c.destination);o.start(t);o.stop(t+.4);
  }
  return true;
 }finally{clearTimeout(timer);setTimeout(()=>c.close().catch(()=>{}),800)}
}

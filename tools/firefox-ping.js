import {api} from './platform.js';
import {chime} from './audio.js';

export async function ping(volume){
 if(!Number.isFinite(volume)||volume<=0||volume>100)return false;
 const audio=new Audio(api.runtime.getURL('chime.wav'));
 audio.volume=volume/100;
 let timer;
 try{
  await Promise.race([audio.play(),new Promise((_,reject)=>{timer=setTimeout(reject,1600)})]);
  return true;
 }catch{
  audio.pause();
  return chime(volume);
 }finally{clearTimeout(timer)}
}

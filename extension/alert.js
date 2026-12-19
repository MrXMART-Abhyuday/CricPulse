import {api} from './platform.js';
const key='toast'+location.hash.slice(1),a=(await api.storage.session.get(key))[key];
if(!a||Date.now()-a.at>60000)window.close();
else{
 await api.storage.session.remove(key);
 document.querySelector('#title').textContent=a.title;
 document.querySelector('#message').textContent=a.body;
 document.querySelector('#close').onclick=()=>window.close();
 if(a.match){
  const el=document.querySelector('#match');el.hidden=false;
  el.onclick=async()=>{await api.runtime.sendMessage({action:'match',id:a.match});window.close()};
 }
 setTimeout(()=>window.close(),11000);
}

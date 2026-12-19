import {chime} from './audio.js';
import {api,internal} from './platform.js';
api.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(!internal(sender)||typeof msg?.tone!=='number')return;
 chime(msg.tone).then(reply,()=>reply(false));return true;
});

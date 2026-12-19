import {api} from './platform.js';
let creating;
export async function ping(volume){
 if(!(await api.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT']})).length){
  creating??=api.offscreen.createDocument({url:'sound.html',reasons:['AUDIO_PLAYBACK'],justification:'Play the selected cricket alert chime.'}).finally(()=>creating=null);
  await creating;
 }
 return api.runtime.sendMessage({tone:volume});
}

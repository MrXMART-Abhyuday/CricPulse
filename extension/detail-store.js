// Write each match separately so simultaneous requests cannot overwrite
// another match's card. Keep the newest twelve compact cards, never raw feeds.
import {hasRows} from './feed.js';
const key=id=>'savedCard_'+id;
export async function readCard(id){
 const k=key(id);
 return (await (globalThis.browser??globalThis.chrome).storage.local.get(k))[k];
}
export async function storeCard(card){
 if(!card?.id)return;
 const db=(globalThis.browser??globalThis.chrome).storage.local, k=key(card.id);
 const saved=await readCard(card.id);
 if(saved?.at>card.at)return;
 if(!hasRows(card)&&hasRows(saved))return;
 await db.set({[k]:card});
 if(!db.remove)return;
 const keys=(db.getKeys?await db.getKeys():Object.keys(await db.get(null))).filter(x=>x.startsWith('savedCard_'));
 if(keys.length>12){
  const data=await db.get(keys);
  await db.remove(keys.sort((a,b)=>(data[b]?.at||0)-(data[a]?.at||0)).slice(12));
 }
}

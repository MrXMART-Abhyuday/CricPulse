export const api=globalThis.browser??globalThis.chrome;
export const firefox=typeof api.runtime?.getBrowserInfo==='function';
export function internal(sender){
 return !!sender?.id&&sender.id===api.runtime.id&&(!sender.url||sender.url.startsWith(api.runtime.getURL('')));
}

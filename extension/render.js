// Templates escape text at the source. As a second boundary, parse into an
// inert document and transfer only the UI elements and attributes we use.
const tags=new Set('article aside b br button datalist div em footer form h2 header i img input label main nav option output p path section select small span strong svg table tbody td th thead tr'.split(' '));
const attrs=new Set('accept alt aria-checked aria-hidden aria-label autocomplete class d data-cond data-do data-fav data-search fill height hidden id max maxlength min name placeholder required role selected step stroke stroke-linecap stroke-linejoin stroke-width title type value viewBox width'.split(' '));
export function renderInto(target,markup){
 const doc=new DOMParser().parseFromString(markup,'text/html');
 for(const node of doc.body.querySelectorAll('*')){
  if(!tags.has(node.localName)){node.remove();continue}
  for(const a of [...node.attributes]){
   if(a.name==='src'&&node.localName==='img'&&a.value==='48.png')continue;
   if(!attrs.has(a.name)||(['stroke','fill'].includes(a.name)&&!['none','currentColor'].includes(a.value)))
    node.removeAttributeNode(a);
  }
 }
 target.replaceChildren(...doc.body.childNodes);
}

let catalog;
const load=()=>catalog??=window.viewer.dyes().catch(error=>{catalog=null;throw error;});

// Use the same channel callbacks as manual wheel edits, preserving preset/export behavior.
export function applyDye(dye,channels){
 for(const [i,key] of ['primary','secondary'].entries())if(dye[key])channels[i].change(dye[key]);
}

export function dyePicker(title,getChannels,changed){
 const root=document.createElement('details');root.className='dyePicker';
 const summary=document.createElement('summary');summary.textContent='Dye slot · Choose dye…';root.append(summary);
 const search=document.createElement('input');search.type='search';search.placeholder='Search in-game dye names';search.setAttribute('aria-label',title+' dye search');
 const status=document.createElement('p');status.className='muted';status.setAttribute('role','status');
 const list=document.createElement('div');list.className='dyeResults';
 const help=document.createElement('p');help.className='muted';help.textContent='Sets wheel colors for this piece. Single-color dyes leave the other channel unchanged. Swatches approximate the result; metallic finishes are not applied.';
 root.append(search,status,list,help);let items,loading=false,selected=null,selectedValues=null;
 function render(){
  const words=search.value.toLowerCase().split(/\s+/).filter(Boolean);
  const matches=items.filter(d=>words.every(w=>d.name.toLowerCase().includes(w)));
  status.textContent=matches.length+' dyes';list.replaceChildren();
  for(const dye of matches){
   const button=document.createElement('button');button.type='button';button.className='dyeOption';button.setAttribute('aria-label',dye.name);
   for(const key of ['primary','secondary']){
    const swatch=document.createElement('span');swatch.className='dyeSwatch';swatch.style.background=dye[key]||'transparent';swatch.textContent=dye[key]?'':'—';swatch.title=key+': '+(dye[key]||'unchanged');button.append(swatch);
   }
   const label=document.createElement('span');label.textContent=dye.name;button.append(label);
   button.onclick=()=>{applyDye(dye,getChannels());selected=dye;selectedValues=JSON.stringify(getChannels().map(c=>c.read?c.read():c.value));changed();root.open=false;summary.focus();};list.append(button);
  }
 }
 search.oninput=()=>{if(items)render();};
 root.addEventListener('toggle',async()=>{
  if(!root.open||items||loading)return;loading=true;status.textContent='Reading installed dye catalog…';
  try{items=(await load()).items;render();root.refresh();}catch(error){status.textContent='Dyes unavailable: '+error.message+'. Close and reopen to retry.';}finally{loading=false;}
 });
 root.refresh=()=>{
  const values=getChannels().map(c=>c.read?c.read():c.value);
  const match=selected&&selectedValues===JSON.stringify(values)?selected:items?.find(d=>d.primary&&d.secondary&&d.primary===values[0]?.toUpperCase()&&d.secondary===values[1]?.toUpperCase());
  summary.textContent='Dye slot · '+(match?.name||(values.some(Boolean)?'Custom colors':'Choose dye…'));
 };
 return root;
}

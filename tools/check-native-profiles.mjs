import {assembleDesigner,designerCatalog} from '../src/designer.mjs';
import {config} from '../src/runtime.mjs';
import {nativePart} from '../src/native-part.mjs';
const catalog=await designerCatalog();
const known=new Set(),errors=[];
for(const key of Object.keys(catalog.profiles)){
 const [species,body]=key.split(':');
 try{
  const a=await assembleDesigner(config.resources,config.fixture,{species,body,useNpcAppearance:false},{animations:false,live:true});
  const skin=a.slots.filter(s=>s.slotName==='skinMats');
  for(const s of a.slots.filter(s=>s.models?.length)){
   const files=new Map();
   if(!await nativePart([s],skin,known,files))errors.push([key,s.slotName]);
   for(const [name,b] of files){
    known.add(name);
    if(name.endsWith('.dds')&&!['DXT1','DXT3','DXT5'].includes(b.toString('ascii',84,88)))errors.push([key,name]);
   }
  }
 }catch(e){errors.push([key,e.message]);}
}
console.log(Object.keys(catalog.profiles).length,known.size,errors.length,errors.slice(0,6));
process.exit(errors.length?1:0);

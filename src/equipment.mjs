import {idleCache} from './idle-cache.mjs';
import {config,dataPath} from './runtime.mjs';
import {validateDesigner} from './designer.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {equipmentCategory,saberGroups,saberElements,elementDefaults,saberEffects} from './saber-layout.mjs';
import resources,{recoverSources} from './resource-files.mjs';
import {availableEquipmentModels,inspectEquipmentModels,equipmentModelPath,equipmentModelAlternative,equipmentBodies} from './equipment-resources.mjs';
const project=fileURLToPath(new URL('../',import.meta.url));
let pending;
const normalize=value=>value.toLowerCase().replace(/[\u2019']/g,'').replaceAll('_',' ');
const indexedText=idleCache(()=>new Map());
async function index(){
 if(!pending)pending=(async()=>{
  const file=dataPath('equipment/catalog.json');
  try{await fs.access(file);}catch{await new Promise((resolve,reject)=>{const p=spawn(config.python,['tools/build_equipment.py'],{cwd:project,windowsHide:true});let log='';p.stdout.on('data',d=>log=(log+d).slice(-2000));p.stderr.on('data',d=>log=(log+d).slice(-2000));p.on('error',reject);p.on('close',c=>c?reject(Error(log)):resolve());});}
  const data=JSON.parse(await fs.readFile(file,'utf8'));
  for(const row of data.items)row.category=equipmentCategory(row);
  // Retired raw meshes are available only to presets, never as current search results.
  const legacy=await fs.readFile(dataPath('equipment/legacy.json'),'utf8').catch(error=>{
   if(error.code!=='ENOENT')throw error;
   return '[]';
  });
  data.legacy=new Map(JSON.parse(legacy).map(row=>[row.id,{...row,category:equipmentCategory(row)}]));
  data.byId=new Map(data.items.map(row=>[row.id,row]));
  data.categories=[...new Set(data.items.map(row=>row.category))].sort();
  return data;
 })().catch(e=>{pending=null;throw e;});return pending;
}
export function validateBlade(b){
 if(!b||typeof b.enabled!=='boolean')throw Error('Invalid blade toggle');
 const effect=b.effect==='pulsing'?'standard':b.effect??'native';if(!saberEffects.some(([id])=>id===effect))throw Error('Invalid saber effect');
 const spacing=b.spacing??0;if(typeof spacing!=='number'||!Number.isFinite(spacing))throw Error('Invalid blade spacing');
 const result={enabled:b.enabled,effect,spacing};
 const motion=b.motion??'static';if(!['static','animated'].includes(motion))throw Error('Invalid saber motion');
 const frame=b.frame??0;if(!Number.isInteger(frame)||frame<0||frame>1023)throw Error('Invalid saber frame');
 result.motion=motion;result.frame=frame;
 const intensity=b.intensity??1.5;if(typeof intensity!=='number'||!Number.isFinite(intensity)||intensity<=0)throw Error('Invalid saber brightness');result.intensity=intensity;
 for(const [k,fallback] of [['core','#ffffff'],['glow','#4080ff']]){const v=b[k]??fallback;if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))throw Error('Invalid blade color');result[k]=v.toLowerCase();}
 for(const [k,fallback] of [['length',90],['width',2]]){const v=b[k]??fallback;if(typeof v!=='number'||!Number.isFinite(v)||v<=0)throw Error('Blade dimensions must be finite and greater than zero');result[k]=v;}
 if(b.layout!==undefined){
  if(!b.layout||typeof b.layout!=='object'||Array.isArray(b.layout))throw Error('Invalid saber layout');
  result.layout={};result.elements={};
  for(const [key] of saberGroups){if(typeof b.layout[key]!=='boolean')throw Error('Invalid saber layout toggle');result.layout[key]=b.layout[key];}
  result.enabled=Object.values(result.layout).some(Boolean);
  if(b.elements!==undefined&&(!b.elements||typeof b.elements!=='object'||Array.isArray(b.elements)))throw Error('Invalid saber elements');
  for(const [key] of saberElements){
   const value={...elementDefaults(result,key),...b.elements?.[key]},element={};
   for(const prop of ['position','rotation']){
    const v=value[prop];if(!Array.isArray(v)||v.length!==3||v.some(x=>typeof x!=='number'||!Number.isFinite(x)))throw Error('Invalid saber element transform');element[prop]=[...v];
   }
   for(const prop of ['length','width','intensity']){const v=value[prop];if(typeof v!=='number'||!Number.isFinite(v)||v<=0)throw Error('Invalid saber element dimension or brightness');element[prop]=v;}
   for(const prop of ['core','glow']){const v=value[prop];if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))throw Error('Invalid saber element color');element[prop]=v.toLowerCase();}
   result.elements[key]=element;
  }
 }
 return result;
}
export function validateEquipment(value=[]){
 if(!Array.isArray(value)||value.length>32)throw Error('Use at most 32 equipment layers');
 return value.map((r,i)=>{
  if(!r||typeof r.item!=='string'||!/^\w{24}$/.test(r.item)||typeof r.bone!=='string'||!r.bone.length||r.bone.length>120||/[\x00-\x1f]/.test(r.bone))throw Error('Invalid equipment selection');
  const vector=(v,fallback)=>{v=v??fallback;if(!Array.isArray(v)||v.length!==3||v.some(x=>typeof x!=='number'||!Number.isFinite(x)))throw Error('Invalid equipment transform');return [...v];};
  const scale=r.scale??1;if(typeof scale!=='number'||!Number.isFinite(scale)||scale<=0)throw Error('Equipment scale must be a finite number greater than zero');
  if(r.components!==undefined&&(!Array.isArray(r.components)||!r.components.length||r.components.length>128||r.components.some(p=>typeof p!=='string'||p.length>300)))throw Error('Choose at least one valid equipment component');
  if(r.replaceSlot!==undefined&&typeof r.replaceSlot!=='boolean')throw Error('Invalid clothing replacement option');
  return {...(r.blade?{blade:validateBlade(r.blade)}:{}),...(r.components?{components:[...new Set(r.components)]}:{}),...(r.replaceSlot!==undefined?{replaceSlot:r.replaceSlot}:{}),item:r.item,bone:r.bone,position:vector(r.position,[0,0,0]),rotation:vector(r.rotation,[0,0,0]),scale,...(r.colors?{colors:validateDesigner({colors:r.colors}).colors}:{})};
 });
}
const modelHeaders=new Map();
async function modelExists(model){
 const file=path.join(config.resources,model);
 try{
  const stat=await resources.stat(file);
  if(!stat.isFile()||stat.size<32)return false;
  const cached=modelHeaders.get(model);
  if(cached?.mtime===stat.mtimeMs&&cached.size===stat.size)return cached.valid;
  const handle=await resources.open(file,'r');
  try{
   const header=Buffer.alloc(32);
   const {bytesRead}=await handle.read(header,0,32,0);
   const valid=bytesRead===32&&header.toString('ascii',0,4)==='GAWB'&&header.readUInt16LE(24)>0;
   modelHeaders.set(model,{mtime:stat.mtimeMs,size:stat.size,valid});
   return valid;
  }finally{await handle.close();}
 }
 catch(error){if(error.code==='ENOENT')return false;throw error;}
}
const recoveryAttempts=new Set();
async function recoverEquipmentModels(entries){
 const models=entries.flatMap(e=>e.models);
 const paths=[...new Set([...models,...models.map(equipmentModelAlternative).filter(Boolean)])].filter(p=>!recoveryAttempts.has(p));
 if(!paths.length)return;
 await recoverSources(config.resources,paths);
 // A snapshot's archives stay fixed until setup/restart. Still stat each model
 // on every request so manually restored files become usable immediately.
 await Promise.all(paths.map(async p=>{if(!await modelExists(p))recoveryAttempts.add(p);}));
}
export async function equipmentSearch({query='',category='',offset=0,body='bmn'}={}){
 if(!equipmentBodies.includes(body))throw Error('Unknown equipment body type');
 if(typeof query!=='string'||query.length>160||typeof category!=='string'||!Number.isInteger(offset)||offset<0)throw Error('Invalid equipment search');
 const data=await index();
 const words=normalize(query).split(/\s+/).filter(w=>w&&!['armor','set'].includes(w));
 const includes=text=>words.every(word=>text.includes(word));
 // Catalog rows are immutable for the lifetime of a snapshot. Index text
 // lazily so loading a preset doesn't pay for full catalog search.
 const text=words.length?indexedText():null;
 const indexText=(entry,values)=>{
  let value=text.get(entry);
  if(value===undefined){value=normalize(values());text.set(entry,value);}
  return value;
 };
 const matches=[];
 let total=0;
 function collect(row,name,globalId){
  if(total>=offset&&total<offset+40)matches.push(name===undefined?row:{...row,name,globalId});
  total++;
 }
 for(const row of data.items){
  if(category&&row.category!==category)continue;
  let names;
  for(const link of row.itemLinks||[]){
   const [globalId,name]=link;
   if(names?.has(name)||(words.length&&!includes(indexText(link,()=>[name,globalId,link[2],link[3]].join(' ')))))continue;
   names??=new Set();
   names.add(name);
   collect(row,name,globalId);
  }
  if(!names&&(!words.length||includes(indexText(row,()=>[...row.aliases,...row.references,...row.models].join(' ')))))collect(row);
 }
 // Keep unresolved records visible without selecting an unverified substitute.
 for(const [globalId,name,ref,appearance,model] of data.unlinked||[]){
  if(!name||model==='none'||ref.startsWith('itm.test.')||!includes(normalize([name,globalId,ref,appearance].join(' '))))continue;
  const kind=appearance?'rigid':'armor';
  const slot=appearance?(appearance.match(/(?:^|[._])(dualsaber|saber|rifle|blaster)(?:[._]|$)/)?.[1]||'unknown'):
   ({head:'face',hands:'hand',feet:'boot',wrists:'bracer',legs:'leg',waist:'waist',chest:'chest'}[ref.split('.').pop()]||'unknown');
  if(category&&slot!==category)continue;
  collect({id:'missing-'+globalId,globalId,name,category:slot,kind,models:[],aliases:[name,ref],missing:true});
 }
 const page=matches,entries=page.map(r=>({...r,body,modelTemplates:r.models,models:r.models.map(p=>equipmentModelPath(p,body))}));
 await recoverEquipmentModels(entries);
 const availability=await Promise.all(entries.map(e=>e.missing?{status:'unavailable',message:'No verified appearance or material in this game installation.'}:inspectEquipmentModels(e,modelExists)));
 return {items:page.map(({id,name,category,kind,aliases,models,globalId},i)=>({id,globalId,name,category,kind,aliases:aliases.slice(0,12),aliasCount:aliases.length,model:models[0],models,availability:availability[i]})),total,summary:data.summary,categories:data.categories.slice()};
}
export async function resolveEquipment(value,body='bmn'){
 const selections=validateEquipment(value);if(!selections.length)return [];
 const data=await index();
 const entries=selections.map((s,i)=>{const r=data.byId.get(s.item)??data.legacy.get(s.item);if(!r)throw Error('Equipment appearance no longer exists in catalog');
 const substitute=p=>equipmentModelPath(p,body);
 if(s.components?.some(p=>!r.models.includes(p)))throw Error('Equipment component is not part of this appearance');
 const {itemLinks,...appearance}=r;
 return {...appearance,...s,...(s.colors?{colors:Object.fromEntries(Object.entries(s.colors).map(([k,v])=>[substitute(k),v]))}:{}),modelTemplates:r.models,materialInfo:r.materialByGender?.[body.startsWith('bf')?'f':'m']||r.materialInfo,layer:i,models:(s.components||r.models).map(substitute)};});
 await recoverEquipmentModels(entries);
 return Promise.all(entries.map(async entry=>{
  const result=await availableEquipmentModels({...entry,body},modelExists);
  delete result.body;return result;
 }));
}

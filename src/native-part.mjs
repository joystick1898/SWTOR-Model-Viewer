import fs from './resource-files.mjs';
import {config} from './runtime.mjs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const read=file=>fs.readFile(path.join(config.resources,file));
export async function restBones(profile){
 const b=await read(profile.skeleton),wide=b.readUInt32LE(4)===5;
 const start=b.readUInt32LE(wide?104:92);
 const bones=Array.from({length:b.readUInt16LE(28)},(_,i)=>{
  const n=b.readUInt32LE(start+i*(wide?144:136));
  return b.toString('utf8',n,b.indexOf(0,n));
 });
 return {bones,boneCount:bones.length,profile:profile.rig,sockets:bones.filter(n=>/weapon|saber|rifle|holster|attach|mount/i.test(n))};
}

// Decode only the single-mesh player format. Other layouts use the importer.
export async function nativePart(slots,skin,known,files){
 const models=[],parts=[];
 for(const slot of slots)for(const source of slot.models){
  const b=await read(source);
  if(b.readUInt32LE(4)!==5||b.readUInt16LE(24)!==1)return null;
  const h=b.readUInt32LE(88),count=b.readUInt16LE(h+12),flags=b.readUInt32LE(h+16);
  const stride=b.readUInt32LE(h+20),vertices=b.readUInt32LE(h+24),indices=b.readUInt32LE(h+28);
  const start=b.readUInt32LE(h+32),groups=b.readUInt32LE(h+40),faces=b.readUInt32LE(h+48);
  const uv=12+(flags&256?8:0)+8+(flags&16?4:0);
  if(!(flags&2)||!(flags&32)||stride<uv+4||start+stride*vertices>b.length||faces+indices*2>b.length||groups+48*count>b.length)return null;
  const name=path.basename(source,'.gr2'),materials=[],nativePalettes=[];
  let offset=0;
  for(let i=0;i<count;i++){
   const base=slot.materialInfo;
   const info=base.materialOverrides?.[i]??(i===1&&base.eyeMatInfo?base.eyeMatInfo:
    base.otherValues.materialSkinIndex===i?skin[0]?.materialInfo.mats.find(m=>m.slotName===slot.slotName)??base:base);
   const values=info.otherValues;
   if(!info.ddsPaths.diffuseMap||!['SkinB','HairC','Eye','Garment','Uber'].includes(values.derived))return null;
   const maps={};
   for(const [key,file] of Object.entries(info.ddsPaths)){
    if(!file||key==='glossMap')continue;
    maps[key]=file;
    if(!known.has(file)&&!files.has(file)){
     const bytes=await read(file);
     if(!['DXT1','DXT3','DXT5'].includes(bytes.toString('ascii',84,88)))return null;
     files.set(file,bytes);
    }
   }
   const size=b.readUInt32LE(groups+48*i+4)*3;
   materials.push({values,maps,size,offset,cutoff:info.portableAlphaCutoff});
   offset+=size;
   nativePalettes.push({family:values.derived,palettes:{1:values.palette1,2:values.palette2}});
  }
  if(offset!==indices)return null;
  parts.push({name,slot:slot.slotName,source,nativePalettes});
  models.push({name,source,start,faces,vertices,indices,stride,uv,normal:flags&256?20:12,materials});
  if(!known.has(source))files.set(source,b);
 }
 const key=createHash('sha256').update(JSON.stringify(models)).digest('hex');
 return {key,parts,models};
}

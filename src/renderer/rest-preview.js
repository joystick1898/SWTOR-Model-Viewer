import {nativeAssets} from './native-assets.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DDSLoader} from 'three/addons/loaders/DDSLoader.js';

// Keep recently removed parts available for comparisons. Active roots are never evicted.
export function restPreview(api,dispose){
 const assets=nativeAssets();
 const cache=new Map(),recipes=new Map();
 let active=[];
 function clearTint(){
  for(const root of active)root.traverse(o=>o.userData.previewDyes?.forEach(v=>v.w=0));
 }
 function tint(layers,body){
  clearTint();
  for(const root of active)for(const part of root.userData.parts||[]){
   const entry=layers[part.equipmentLayer];
   if(!entry||entry.item!==part.equipmentItem)continue;
   const source=part.sourceTemplate||part.source;
   const template=Object.keys(entry.colors||{}).find(k=>k.replaceAll('[bt]',body).replaceAll('[gen]',body.startsWith('bf')?'f':'m')===source);
   const colors=entry.colors?.[source]??entry.colors?.[template]??entry.colors?.['*'];
   const node=root.getObjectByName(part.name)||root.getObjectByName(part.name.replaceAll('.',''));
   node?.traverse(o=>o.userData.previewDyes?.forEach((v,i)=>{
    const value=colors?.[i?'secondary':'primary'];
    if(value){const c=new THREE.Color(value);v.set(c.r,c.g,c.b,1)}
   }));
  }
 }
 async function prepare(chunk){
  const {scene}=await new GLTFLoader().parseAsync(chunk.bytes.buffer,'');
  scene.userData.parts=chunk.parts;
  scene.traverse(o=>{
   const data=chunk.masks[o.material?.name];
   if(!data)return;
   let dds;
   try{dds=new DDSLoader().parse(data.buffer,false)}catch{return}
   if(!dds.width||dds.isCubemap)return;
   const mask=new THREE.CompressedTexture(dds.mipmaps,dds.width,dds.height,dds.format);
   mask.minFilter=THREE.LinearFilter;mask.wrapS=mask.wrapT=THREE.RepeatWrapping;mask.needsUpdate=true;
   const dyes=[new THREE.Vector4(0,0,0,0),new THREE.Vector4(0,0,0,0)];
   o.userData.previewDyes=dyes;
   const material=o.material=o.material.clone();
   material.previewMask=mask;
   material.onBeforeCompile=shader=>{
    shader.uniforms.regionMap={value:mask};
    shader.uniforms.dyes={value:dyes};
    shader.fragmentShader='uniform sampler2D regionMap; uniform vec4 dyes[2];\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 weights=texture2D(regionMap,vMapUv).rg;
     float lightness=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
     for(int i=0;i<2;i++){
      diffuseColor.rgb=mix(diffuseColor.rgb,lightness*2.0*dyes[i].rgb,weights[i]*dyes[i].a);
     }`);
   };
  });
  return scene;
 }
 async function load(state,direct=true){
  const id=JSON.stringify([state.designer,state.equipment,state.weapon]);
  const saved=recipes.get(id);
  const warm=direct&&saved?.chunks.every(c=>cache.has(c.key));
  const result=warm?structuredClone(saved):await api.pieces(state,[...(direct?['@native',...assets.files.keys()]:[]),...cache.keys()]);
  if(!result)return null;
  for(const [k,v] of result.files||[])assets.files.set(k,v);
  delete result.files;
  const roots=[];
  for(const chunk of result.chunks){
   let root=cache.get(chunk.key);
   if(!root&&chunk.models){
    try{root=assets.build(chunk.models)}
    catch(error){console.warn('Using prepared appearance',error);return load(state,false)}
   }
   root??=await prepare(chunk);
   cache.delete(chunk.key);cache.set(chunk.key,root);roots.push(root);
  }
  if(warm)Object.assign(result.state,{hidden:state.hidden,exportRig:state.exportRig,rootMotion:state.rootMotion});
  else{
   const chunks=result.chunks.map(({key,parts})=>({key,parts}));
   recipes.set(id,structuredClone({...result,chunks}));
   if(recipes.size>16)recipes.delete(recipes.keys().next().value);
  }
  clearTint();
  active=roots;
  const scene=new THREE.Group();
  scene.userData.modular=true;
  for(const root of roots)scene.add(root);
  for(const [key,root] of cache){
   if(cache.size<=roots.length+8)break;
   if(!roots.includes(root)){cache.delete(key);if(root.userData.direct)root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.forEach(m=>m.dispose())}});else dispose(root)}
  }
  assets.trim(cache);
  delete result.chunks;
  return {result,gltf:{scene,animations:[]}};
 }
 return {load,tint,clearTint};
}

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {stageThree} from '../tools/stage-three.mjs';
import {saberClocks} from '../src/renderer/saber-material.js';

test('staged renderer resolves every Three.js entry point and dependency',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'viewer-modules-'));
 try{
  await stageThree(process.cwd(),dir);
  const imports=new Set();
  for(const file of await fs.readdir('src/renderer')){
   if(!file.endsWith('.js'))continue;
   const source=await fs.readFile(path.join('src/renderer',file),'utf8');
   for(const [,name] of source.matchAll(/from\s*['"](three(?:\/[^'"]+)?)['"]/g))imports.add(name);
  }
  assert(imports.has('three/addons/loaders/GLTFLoader.js'));
  const entry=path.join(dir,'renderer.mjs');
  await fs.writeFile(entry,[...imports].map(name=>'import '+JSON.stringify(name)+';').join('\n'));
  await import(pathToFileURL(entry).href);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});

test('clock list includes independent blade materials once and resets with the model',()=>{
 const clock={},second={},material={uniforms:{clock}};
 const meshes=[{isMesh:true,material},{isMesh:true,material:[material,{}, {uniforms:{clock:second}}]}];
 const clocks=saberClocks({traverse:visit=>meshes.forEach(visit)});
 assert.equal(clocks.size,2);
 for(const uniform of clocks)uniform.value=12;
 assert.equal(clock.value,12);
 assert.equal(second.value,12);
 assert.equal(saberClocks(null).size,0);
});

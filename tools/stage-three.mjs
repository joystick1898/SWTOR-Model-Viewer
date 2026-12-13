// Ship the WebGL modules used by the renderer, retaining their import-map paths.
import fs from 'node:fs/promises';
import path from 'node:path';
export async function stageThree(project,stage){
 const files=['LICENSE','package.json','build/three.module.js','build/three.core.js',
  'examples/jsm/controls/OrbitControls.js','examples/jsm/controls/TransformControls.js',
  'examples/jsm/loaders/DDSLoader.js','examples/jsm/loaders/GLTFLoader.js',
  'examples/jsm/utils/BufferGeometryUtils.js','examples/jsm/utils/SkeletonUtils.js'];
 for(const file of files){
  const relative=path.join('node_modules/three',file);
  const target=path.join(stage,relative);
  await fs.mkdir(path.dirname(target),{recursive:true});
  await fs.copyFile(path.join(project,relative),target);
 }
}

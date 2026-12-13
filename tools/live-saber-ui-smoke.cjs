const {app,BrowserWindow}=require('electron');
const fs=require('node:fs/promises'),path=require('node:path');
app.whenReady().then(async()=>{try{
 const folder=path.resolve('output/live-saber-review');
 const prefix=process.argv.includes('--staff')?'staff':'initial';
 const html=`<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../../src/renderer/style.css"><link rel="stylesheet" href="../../src/renderer/workbench.css"><link rel="stylesheet" href="../../src/renderer/workspace.css"><script type="importmap">{"imports":{"three":"../../node_modules/three/build/three.module.js","three/addons/":"../../node_modules/three/examples/jsm/"}}</script><style>body{display:flex;flex-direction:row;height:100vh}#viewport{flex:1;min-width:0}.inspector{width:310px;overflow:auto;padding:16px}canvas{display:block}#equipmentLive{display:block}</style></head><body><div id="viewport"></div><aside class="inspector"><div id="equipmentLive"><label>Adjust in viewport</label><select id="equipmentActive"></select><div class="gizmoModes"><button id="equipmentMove">Move</button><button id="equipmentRotate">Rotate</button><button id="equipmentGizmoOff">Hide gizmo</button></div><div id="equipmentLiveNumbers"></div><div class="gizmoModes"><button id="equipmentUndo">Undo</button><button id="equipmentReset">Reset offsets</button></div></div><p id="status"></p></aside><script type="module">
 import * as THREE from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {liveEquipment} from '../../src/renderer/live-equipment.js';import {saberFXMaterial} from '../../src/renderer/saber-fx-material.js';
 try{
 const fixture=await(await fetch('${prefix}.json')).json();window.state=fixture.state;
 const scene=new THREE.Scene();scene.background=new THREE.Color('#10171d');const camera=new THREE.PerspectiveCamera(35,700/900,.001,100);const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(700,900);document.querySelector('#viewport').append(renderer.domElement);scene.add(new THREE.HemisphereLight(0xffffff,0x444444,3));
 const gltf=await new GLTFLoader().loadAsync('${prefix}.glb');scene.add(gltf.scene);gltf.scene.scale.setScalar(10);gltf.scene.updateMatrixWorld(true);
 const materials=new Map(fixture.result.materialDetails.map(m=>[m.name,m]));gltf.scene.traverse(o=>{if(o.isMesh){const list=Array.isArray(o.material)?o.material:[o.material];const updated=list.map(m=>materials.get(m.name)?.saberFX?saberFXMaterial(m,materials.get(m.name)):m);o.material=Array.isArray(o.material)?updated:updated[0];}});
 const orbit={enabled:true};window.editor=liveEquipment({scene,camera,renderer,orbit,getContext:()=>({equipment:state.equipment}),setEntry:(i,v)=>state.equipment[i]=v,pause:()=>{},status:s=>document.querySelector('#status').textContent=s,prepare:()=>{throw Error('Unexpected preparation');}});editor.bind(gltf.scene,fixture.result);
 const check=(ok,msg)=>{if(!ok)throw Error(msg);};const panel=document.querySelector('#liveSaber'),choose=panel.querySelector('select');if('${prefix}'==='staff'){
  check(panel.hidden,'Physical staff shows saber editor');
  check(editor.active.meshes.length===2&&!editor.active.blades.length,'Expected two physical sections only');
  for(const [index] of state.equipment.entries()){
   editor.select(index);editor.mode('rotate');
   const meshes=editor.active.meshes;
   gltf.scene.updateMatrixWorld(true);
   const before=meshes.map(m=>m.matrixWorld.clone());
   const control=editor.gizmo;
   control.dispatchEvent({type:'dragging-changed',value:true});
   control.object.rotation.z=.6;control.dispatchEvent({type:'objectChange'});
   control.dispatchEvent({type:'dragging-changed',value:false});
   gltf.scene.updateMatrixWorld(true);
   check(meshes.every((m,i)=>!m.matrixWorld.equals(before[i])),'Stationary attachment section');
   document.querySelector('#equipmentUndo').click();gltf.scene.updateMatrixWorld(true);
   check(meshes.every((m,i)=>m.matrixWorld.equals(before[i])),'Undo failed on attachment');
  }
 }else{
 check(!panel.hidden,'Saber submenu hidden');check(choose.options.length===4,'Missing groups');
 const input=(label,value)=>{const el=panel.querySelector('[aria-label="'+label+'"]');el.value=value;el.dispatchEvent(new Event('change'));};
 choose.value='straight';choose.dispatchEvent(new Event('change'));input('Live blade position Y',4);input('Live blade length',20);input('Live blade thickness',1.8);
 check(state.equipment[0].blade.elements.straightRight.width===1.8,'Pair thickness not persisted');check(state.equipment[0].blade.elements.straightRight.position[1]===4,'Pair position not persisted');
 document.querySelector('#equipmentUndo').click();check(state.equipment[0].blade.elements.straightLeft.width===1,'Undo failed');
 choose.value='diagonal';choose.dispatchEvent(new Event('change'));
 const buttons=panel.querySelectorAll('button');buttons[0].click();const control=editor.blades.gizmo;control.dispatchEvent({type:'dragging-changed',value:true});control.object.position.y=-.0013;control.dispatchEvent({type:'objectChange'});control.dispatchEvent({type:'dragging-changed',value:false});check(Math.abs(state.equipment[0].blade.elements.diagonalRight.position[1]+1.3)<1e-6,'Move handle failed');
 buttons[1].click();control.dispatchEvent({type:'dragging-changed',value:true});control.object.position.y=.027;control.dispatchEvent({type:'objectChange'});control.dispatchEvent({type:'dragging-changed',value:false});check(Math.abs(state.equipment[0].blade.elements.diagonalRight.length-27)<1e-6,'Length handle failed');
 buttons[2].click();control.dispatchEvent({type:'dragging-changed',value:true});control.object.position.x=.0012;control.dispatchEvent({type:'objectChange'});control.dispatchEvent({type:'dragging-changed',value:false});check(Math.abs(state.equipment[0].blade.elements.diagonalRight.width-2.4)<1e-6,'Thickness handle failed');check(orbit.enabled,'Orbit stuck after drag');
 editor.setBusy(true);check([...panel.querySelectorAll('button,input,select')].every(e=>e.disabled),'Busy controls active');editor.setBusy(false);
 check(panel.scrollWidth<=panel.clientWidth,'Blade controls overflow');const bounds=new THREE.Box3();for(const mesh of editor.active.meshes)bounds.expandByObject(mesh);const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()).length();camera.position.copy(center).add(new THREE.Vector3(size*.3,size*.2,size*1.6));camera.lookAt(center);renderer.render(scene,camera);
 const bar=document.querySelector('#transformBar'),tools=bar.querySelectorAll('button');
 tools[5].click();check(bar.hidden,'Hide failed');
 const main=editor.active.blades.find(b=>b.key==='single');
 const point=main.mesh.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(main.mesh.matrixWorld).project(camera);
 const rect=renderer.domElement.getBoundingClientRect();
 for(const type of ['pointerdown','pointerup'])renderer.domElement.dispatchEvent(new PointerEvent(type,{clientX:rect.left+(point.x+1)*rect.width/2,clientY:rect.top+(1-point.y)*rect.height/2}));
 check(choose.value==='single'&&editor.blades.mode==='move'&&!bar.hidden,'Blade click failed');
 const before=structuredClone(state.equipment[0].blade.elements.single);
 for(const [button,mode,axis] of [[tools[2],'length','y'],[tools[3],'width','x']]){
  button.click();check(!button.hidden&&editor.blades.mode===mode&&button.classList.contains('selected'),'Missing '+mode);
  control.dispatchEvent({type:'dragging-changed',value:true});control.object.position[axis]*=1.2;
  control.dispatchEvent({type:'objectChange'});control.dispatchEvent({type:'dragging-changed',value:false});
  check(state.equipment[0].blade.elements.single[mode]>before[mode],'Resize failed');
  if(mode==='length')tools[4].click();else window.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true}));
  check(state.equipment[0].blade.elements.single[mode]===before[mode]&&editor.blades.mode===mode&&!bar.hidden,'Undo lost resize mode');
 }
 editor.mode('translate');check(tools[2].hidden&&tools[3].hidden,'Hilt shows blade dimensions');
 editor.blades.activate('move');
 tools[1].click();check(control.mode==='rotate','Rotate failed');
 control.dispatchEvent({type:'dragging-changed',value:true});control.object.rotation.x=.1;control.dispatchEvent({type:'objectChange'});control.dispatchEvent({type:'dragging-changed',value:false});
 check(Math.abs(state.equipment[0].blade.elements.single.rotation[0]-THREE.MathUtils.radToDeg(.1))<.001,'Rotation not saved');
 input('Blade glow','#ff0044');
 check(main.mesh.material.uniforms.liveTint.value===1&&main.mesh.material.uniforms.glowTint.value.getHexString()==='ff0044','Color failed');
 check(state.equipment[0].blade.elements.dual.glow!=='#ff0044','Color leaked');
 tools[0].click();renderer.render(scene,camera);
 window.livePositions=()=>Object.fromEntries(editor.active.blades.map(b=>{b.mesh.updateWorldMatrix(true,false);const a=b.mesh.geometry.attributes.position;return [b.mesh.name,Array.from({length:a.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(b.mesh.matrixWorld).toArray())];}));
 window.compare=async()=>{const edited=await(await fetch('edited.json')).json();const rebuilt=await new GLTFLoader().loadAsync('edited.glb');scene.add(rebuilt.scene);rebuilt.scene.scale.setScalar(10);rebuilt.scene.updateMatrixWorld(true);let worst=0;const errors={};const live=livePositions();for(const part of edited.result.parts.filter(p=>p.saberEdit)){let mesh;rebuilt.scene.traverse(o=>{if(o.isSkinnedMesh&&(o.name===part.name||o.userData.name===part.name))mesh=o;});check(!!mesh,'Missing rebuilt mesh');mesh.skeleton.update();const points=live[part.name]||live[mesh.name];check(!!points,'Missing live mesh');const attr=mesh.geometry.attributes.position;check(points.length===attr.count,'Vertex count differs');for(let i=0;i<attr.count;i++){const v=mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);const error=Math.sqrt(Math.min(...points.map(p=>(v.x-p[0])**2+(v.y-p[1])**2+(v.z-p[2])**2)));worst=Math.max(worst,error);errors[part.name]=Math.max(errors[part.name]||0,error);}}check(worst<.00001,'Live/rebuilt geometry mismatch '+JSON.stringify(errors));return {worstWorldVertexError:worst};};
 }
 window.ready=true;
 }catch(e){window.failure=e.stack;window.ready=true;}
 </script></body></html>`;
 await fs.writeFile(path.join(folder,'viewer.html'),html);
 const win=new BrowserWindow({width:1040,height:940,show:false,webPreferences:{offscreen:true}});await win.loadFile(path.join(folder,'viewer.html'));
 for(let i=0;i<120;i++){if(await win.webContents.executeJavaScript('!!window.ready'))break;await new Promise(r=>setTimeout(r,250));}
 const failure=await win.webContents.executeJavaScript('window.failure||(!window.ready?"Timed out":null)');if(failure)throw Error(failure);
 const state=await win.webContents.executeJavaScript('window.state');if(prefix==='initial')await fs.writeFile(path.join(folder,'edited-state.json'),JSON.stringify(state,null,2));
 const comparison=process.argv.includes('--compare')?await win.webContents.executeJavaScript('window.compare()'):{};
 if(prefix==='initial')await fs.writeFile(path.join(folder,'viewport.png'),(await win.webContents.capturePage()).toPNG());
 console.log('LIVE_SABER_UI_PASS',comparison);win.destroy();app.exit(0);
 }catch(e){console.error(e);app.exit(1);}});

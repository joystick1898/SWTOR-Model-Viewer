import * as T from 'three';
import {DDSLoader} from 'three/addons/loaders/DDSLoader.js';

const shader=`
vec3 paletteRGB(vec4 p,vec4 control,bool skin){
 float h=fract((skin?p.g-.5:p.g*.3923-.09806)+control.x);
 float s=skin?clamp(p.b+.5-control.y,0.,1.):(1.-control.y)*pow(max(.00001,p.b*.5882),control.y);
 float l=control.w*pow(max(.00001,p.a*(skin?1.:.70588)),control.w);
 l=clamp(mix(l,1.,control.z),0.,1.);
 vec3 hue=clamp(abs(fract(h+vec3(0.,.6666667,.3333333))*6.-3.)-1.,0.,1.);
 return (l+(hue-.5)*(1.-abs(2.*l-1.))*s)*p.r;
}
`;
function material(info,texture){
 const {maps,values:v}=info;
 const skin=v.derived==='SkinB',hair=v.derived==='HairC';
 const m=new T.MeshStandardMaterial({map:texture(maps.diffuseMap),side:T.DoubleSide,roughness:v.derived==='Eye'?.25:.65});
 m.normalMap=m.map;
 const params={};
 const sample=(key,otherwise)=>{
  if(!maps[key])return otherwise;
  params[key]={value:texture(maps[key])};
  return 'texture2D('+key+',vMapUv)';
 };
 const h=sample('paletteMap','vec4(0.)'),mask=sample('paletteMaskMap','vec4(0.)');
 const paint=sample('facepaintMap','vec4(0.)'),complexion=sample('complexionMap','vec4(1.)');
 const age=sample('ageMap','vec4(0.)'),rotation=sample('rotationMap','vec4(0.,.5,0.,.5)');
 const uniforms=Object.keys(params).map(k=>'uniform sampler2D '+k+';').join('\n');
 for(const i of [1,2]){
  const key='palette'+i,ctrl=v[key+'Controls']||{};
  const base=v[key]||[0,.5,0,1];
  params['control'+i]={value:new T.Vector4(...['hue','saturation','brightness','contrast'].map((k,j)=>ctrl[k]??base[j]))};
  const hex=v[key+'Color'];
  params['wheel'+i]={value:new T.Vector4(...new T.Color(hex||'#ffffff').toArray(),hex?1:0)};
 }
 m.userData.inputs=params;
 const body=`
 vec4 pal=${h}, regions=${mask}, pigment=${paint}, scars=${age}, packedNormal=${rotation};
 vec3 baseColor=texture2D(map,vMapUv).rgb;
 vec3 a=paletteRGB(pal,control1,${skin}), b=paletteRGB(pal,control2,false);
 a=mix(a,wheel1.rgb*pal.a*1.6,wheel1.a);
 b=mix(b,wheel2.rgb*pal.a*1.6,wheel2.a);
 vec3 dyed=mix(a,b,${skin?'0.':'regions.g/max(.0001,regions.r+regions.g)'});
 vec3 colorLayer=mix(baseColor,dyed,clamp(regions.r+regions.g,0.,1.));
 ${!maps.paletteMap?'colorLayer=mix(baseColor,baseColor*wheel1.rgb,wheel1.a);':''}
 diffuseColor.rgb=pow(max(colorLayer,vec3(0.)),vec3(2.1));
 ${skin?'diffuseColor.rgb*=('+complexion+').rgb; diffuseColor.rgb=mix(diffuseColor.rgb,pigment.rgb,pigment.a);':''}
 ${hair?'if(1.-packedNormal.r<.5)discard;':''}
 `;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,params);
  s.fragmentShader=uniforms+'\nuniform vec4 control1,control2,wheel1,wheel2;\n'+shader+s.fragmentShader
   .replace('#include <map_fragment>',body)
   .replace('#include <normal_fragment_maps>',`
    vec2 xy=packedNormal.ag*2.-1.;
    ${skin&&maps.ageMap?'xy+=scars.ag*2.-1.;':''}
    vec3 n=vec3(xy,sqrt(max(.001,1.-dot(xy,xy))));
    normal=normalize(tbn*n);
   `);
 };
 m.customProgramCacheKey=()=>[v.derived,Object.keys(maps).sort(),body].join('|');
 return m;
}

export function nativeAssets(){
 const files=new Map(),textures=new Map();
 function get(k){const data=files.get(k);files.delete(k);files.set(k,data);return data}
 function texture(k){
  const bytes=get(k);
  if(textures.has(k))return textures.get(k);
  const d=new DDSLoader().parse(bytes.buffer,true);
  if(!d.width||!d.mipmaps.length)throw Error('Unsupported texture '+k);
  const t=new T.CompressedTexture(d.mipmaps,d.width,d.height,d.format);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=false;
  if(d.mipmaps.length===1)t.minFilter=T.LinearFilter;
  t.needsUpdate=true;textures.set(k,t);return t;
 }
 function build(models){
  const root=new T.Group();
  for(const p of models){
   const bytes=get(p.source),view=new DataView(bytes.buffer);
   const xyz=new Float32Array(p.vertices*3),normals=new Float32Array(xyz.length),uv=new Float32Array(p.vertices*2);
   for(let i=0;i<p.vertices;i++){
    const pos=p.start+i*p.stride;
    for(let j=0;j<3;j++){
     xyz[3*i+j]=view.getFloat32(pos+4*j,true);
     normals[3*i+j]=(bytes[pos+p.normal+j]-127)/127;
    }
    for(let j=0;j<2;j++)uv[i*2+j]=T.DataUtils.fromHalfFloat(view.getUint16(pos+p.uv+j*2,true));
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(xyz,3));
   g.setAttribute('normal',new T.BufferAttribute(normals,3));
   g.setAttribute('uv',new T.BufferAttribute(uv,2));
   g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,p.faces,p.indices),1));
   p.materials.forEach(({offset,size},i)=>g.addGroup(offset,size,i));
   const mesh=new T.Mesh(g,p.materials.map(m=>material(m,texture)));
   mesh.name=p.name;root.add(mesh);
  }
  root.userData.direct=true;return root;
 }
 function trim(cache){
  const used=new Set();
  for(const root of cache.values())if(root.userData.direct)root.traverse(o=>{
   if(o.isMesh)for(const m of o.material){used.add(m.map);for(const u of Object.values(m.userData.inputs))used.add(u.value);}
  });
  let size=0;
  for(const v of files.values())size+=v.byteLength;
  for(const [k,v] of files){
   if(size<192*1024*1024)break;
   const t=textures.get(k);
   if(t&&used.has(t))continue;
   t?.dispose();textures.delete(k);files.delete(k);size-=v.byteLength;
  }
 }
 return {files,build,trim};
}

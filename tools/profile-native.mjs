import {designerOptions,pieces,defaultState} from '../src/backend.mjs';
const known=['@native'];
for(const [species,body] of [['human','bmn'],['human','bfn'],['chiss','bfn'],['togruta','bfn'],['twilek','bmn'],['human','bma']]){
 const t=performance.now();
 const d=await designerOptions({species,body});
 const p=await pieces({...defaultState,version:2,character:'native-designer',designer:d.designer,clip:null},known,console.log);
 console.log(species,body,Math.round(performance.now()-t),p.chunks.map(c=>c.models?.length),[...new Set(p.files.filter(([k])=>k.endsWith('dds')).map(([k,b])=>Buffer.from(b).toString('ascii',84,88)))]);
 known.push(...p.files.map(([k])=>k));
}
process.exit();

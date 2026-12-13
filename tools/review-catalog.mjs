import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {config,dataPath,project} from '../src/runtime.mjs';
import {equipmentCategory,isSaberModel} from '../src/saber-layout.mjs';
import {equipmentModelAlternative} from '../src/equipment-resources.mjs';
import path from 'node:path';
// Run from the viewer checkout. --reuse reads the last raw scan for rule changes.
if(!process.argv.includes('--reuse'))execFileSync(config.python||'python',[path.join(project,'tools/scan-catalog.py')],{stdio:'inherit'});
const scan=JSON.parse(await fs.readFile(dataPath('catalog-scan.json'),'utf8'));
const catalog=JSON.parse(await fs.readFile(dataPath('equipment/catalog.json'),'utf8'));
const corrections=[],unresolved=[],fallback=[],remapped=[],inconsistent=[];
for(const item of catalog.items){
 const category=equipmentCategory(item);
 if(category!==item.category)corrections.push({id:item.id,name:item.name,from:item.category,to:category});
 if(item.kind==='rigid'&&['dualsaber','saber'].includes(category)!==isSaberModel(item.models[0]))inconsistent.push(item.id);
}
for(const issue of scan.issues){
 const alternative=equipmentModelAlternative(issue.path);
 if(alternative&&scan.models[alternative]?.meshes)remapped.push({...issue,alternative});
 else if(!issue.reason.includes('saber sockets'))unresolved.push(issue);
}
for(const [model,info] of Object.entries(scan.models)){
 if(isSaberModel(model)&&info.meshes&&!info.sockets.some(s=>s.startsWith('fx_saber')))fallback.push(model);
}
const counts={...scan.counts,correctedCategories:corrections.length,remapped:remapped.length,estimatedEmitters:fallback.length,inconsistent:inconsistent.length};
const report={counts,corrections,remapped,inconsistent,fallback,unresolved};
await fs.writeFile(path.join(project,'reports/equipment-catalog-review.json'),JSON.stringify(report,null,2)+'\n');
console.log(counts);
if(inconsistent.length)process.exitCode=1;

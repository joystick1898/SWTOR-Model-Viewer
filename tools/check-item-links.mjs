import assert from 'node:assert/strict';
import {equipmentSearch,resolveEquipment} from '../src/equipment.mjs';
const rows=await equipmentSearch({query:'MTX36',category:'saber'});
for(const [id,name,file] of [
 ["16140978518755071280","Expatriate's Lightsaber","saber_ahs_a01_v01.gr2"],
 ["16140960988834092509","Expatriate's Shoto Saber","saber_ahs_a02_v01.gr2"]
]){
 for(const query of [id,name,name.replace("'",""),'MTX36']){
  const result=query==='MTX36'?rows:await equipmentSearch({query});
  const hit=result.items.find(i=>i.name===name);
  assert(hit,query);
  assert.equal(hit.globalId,id);
  assert(hit.model.endsWith('/'+file));
  assert.notEqual(hit.availability.status,'unavailable');
  const [resolved]=await resolveEquipment([{item:hit.id,bone:'RightWeapon'}]);
  assert(resolved.models.includes(hit.model));
 }
 console.log(name,id,file);
}

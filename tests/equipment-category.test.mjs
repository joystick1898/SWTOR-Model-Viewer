import test from 'node:test';
import assert from 'node:assert/strict';
import {equipmentCategory,isSaberModel,isDualSaberModel} from '../src/saber-layout.mjs';

test('catalog family, blade editor and dual layout agree for legacy and modular models',()=>{
 for(const [name,expected] of [
  ['dualsaber_eblade_mtx05_a01_v01','electrostaff'],
  ['wep_saber_duel_sith_low01','dualsaber'],['wep_saber_jedi_high01','saber'],
  ['wep_melee_training_saber','melee'],['mwp_saber_01_emitter_a01_v01','saber component'],
  ['mwp_rifle_01_receiver_a01_v01','rifle component'],['wep_assault_cannon_high01_v01','assaultcannon'],
  ['wep_rifle_bowcaster_low01','bowcaster'],['wep_rifle_low01','rifle'],
  ['saber_mtx19_a01_v01_shoto','saber'],['dualsaber_mtx19_a01_v01','dualsaber']
 ]){
  const model='art/dynamic/weapon/model/'+name+'.gr2';
  const row={kind:'rigid',models:[model],category:name.split('_')[0]};
  assert.equal(equipmentCategory(row),expected,name);
  assert.equal(isSaberModel(model),['saber','dualsaber'].includes(expected),name);
  assert.equal(isDualSaberModel(model),expected==='dualsaber',name);
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {applyDye} from '../src/renderer/dye-picker.js';
import {paletteChannel} from '../src/renderer/palette-channel.js';
import {validateDesigner} from '../src/designer.mjs';

test('dyes update saved wheel colors, clear affected tuning, and preserve other pieces',()=>{
 const colors={chest:{primary:'#123456',primaryPalette:{hue:.3},secondary:'#FFFFFF',secondaryPalette:{contrast:2}},boot:{primary:'#ABCDEF'}};
 const channels=['primary','secondary'].map(c=>paletteChannel(()=>colors,'chest',c,c));
 applyDye({primary:'#3C8029',secondary:null},channels);
 assert.deepEqual(colors.chest,{primary:'#3C8029',secondary:'#FFFFFF',secondaryPalette:{contrast:2}});
 applyDye({primary:'#181715',secondary:'#E6E6E6'},channels);
 assert.deepEqual(colors.chest,{primary:'#181715',secondary:'#E6E6E6'});
 assert.equal(colors.boot.primary,'#ABCDEF');
 assert.deepEqual(validateDesigner({colors:JSON.parse(JSON.stringify(colors))}).colors,colors);
});

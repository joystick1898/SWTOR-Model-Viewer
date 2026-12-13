import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const catalog=JSON.parse(await fs.readFile('output/dyes/catalog.json','utf8'));
assert.ok(catalog.items.every(d=>d.name.toLowerCase().includes('dye module')));
assert.equal(catalog.items.find(d=>d.name==='Black and Black Dye Module').primary,'#181715');
assert.equal(catalog.items.find(d=>d.name==='Primary Deep Green Dye Module').secondary,null);
const server=http.createServer(async(req,res)=>{try{
 if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(`<link rel="stylesheet" href="/src/renderer/style.css"><link rel="stylesheet" href="/src/renderer/workbench.css"><link rel="stylesheet" href="/src/renderer/workspace.css"><style>.customColorMenu{position:relative}.colorMenuContent{position:static!important;width:300px!important;max-height:none!important}</style><div id="fixture" style="width:300px;padding:12px"></div><script type="module">
 import {colorMenu} from '/src/renderer/color-menu.js';import {paletteChannel} from '/src/renderer/palette-channel.js';
 window.viewer={dyes:async()=> (await fetch('/catalog')).json()};window.colors={};window.changes=0;
 const groups=['Chest','Sleeve'].map(label=>({label,channels:['primary','secondary'].map((c,i)=>paletteChannel(()=>colors,label,c,i?'Secondary':'Primary'))}));
 const menu=colorMenu('Chest colors',groups[0].channels,()=>changes++,groups);document.querySelector('#fixture').append(menu);menu.open=true;window.ready=true;
 </script>`);return;}
 if(req.url==='/catalog'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(catalog));return;}
 const file=path.resolve('.'+req.url);res.setHeader('Content-Type',file.endsWith('.css')?'text/css':'text/javascript');res.end(await fs.readFile(file));
 }catch(e){res.statusCode=500;res.end(e.message);}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,channel:'msedge'});const page=await browser.newPage({viewport:{width:650,height:800}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.ready);
 await page.locator('.dyePicker > summary').click();await page.getByLabel('Chest colors dye search').fill('black and black');
 await page.getByRole('button',{name:'Black and Black Dye Module',exact:true}).click();
 assert.equal(await page.getByLabel('Chest colors · Primary hex',{exact:true}).inputValue(),'#181715');
 assert.equal(await page.getByLabel('Chest colors · Secondary hex',{exact:true}).inputValue(),'#181715');
 await page.getByLabel('Chest colors piece').selectOption('1');
 await page.locator('.dyePicker > summary').click();await page.getByLabel('Chest colors dye search').fill('primary deep green');
 await page.getByRole('button',{name:'Primary Deep Green Dye Module',exact:true}).click();
 assert.equal(await page.getByLabel('Chest colors · Sleeve · Primary hex',{exact:true}).inputValue(),'#3C8029');
 assert.equal(await page.getByLabel('Chest colors · Sleeve · Secondary hex',{exact:true}).inputValue(),'');
 assert.equal(await page.evaluate(()=>colors.Chest.primary),'#181715');
 await page.getByLabel('Chest colors · Sleeve · Primary hex',{exact:true}).fill('#FF0000');await page.getByLabel('Chest colors · Sleeve · Primary hex',{exact:true}).dispatchEvent('change');
 assert.match(await page.locator('.dyePicker > summary').textContent(),/Custom colors/);
 await page.locator('.dyePicker > summary').click();await page.getByLabel('Chest colors dye search').fill('');
 await page.screenshot({path:'reports/dye-picker.png'});
 assert.deepEqual(errors,[]);console.log('PASS: native catalog, dye search, paired wheels, single-channel dye, piece isolation, custom edits');
}finally{await browser.close();server.close();}

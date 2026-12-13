const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {chromium}=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const source=await fs.readFile('src/renderer/app.js','utf8');
 const logic=source.slice(source.indexOf('function matchingClips('),source.indexOf("$('assetAnimation').onchange="));
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 try{
  const page=await browser.newPage({viewport:{width:1000,height:650}});
  await page.setContent('<section class="animationList" style="height:400px;width:650px"><input id="assetAnimationSearch"><div id="assetAnimationCount" class="muted"></div><select id="assetAnimation"></select><div id="npcClips"></div><div id="npcClipsPager" class="pager"><button id="npcClipsPrevious">Previous</button><button id="npcClipsNext">Next</button></div></section>');
  await page.addStyleTag({content:await fs.readFile('src/renderer/workspace.css','utf8')+'[hidden]{display:none!important}'});
  await page.addScriptTag({content:`const $=id=>document.getElementById(id);let workspace='npc',loads=[];let assetMeta={id:'first',clip:'idle_005.jba',material:null,clips:Array.from({length:205},(_,i)=>'idle_'+String(i).padStart(3,'0')+'.jba'),unsupportedClips:['idle_102.jba']};function loadAsset(asset,selection){loads.push(selection);assetMeta={...assetMeta,...selection};renderAssetClips();}${logic};renderAssetClips();`});
  assert.equal(await page.locator('#npcClips button').count(),101);
  await page.locator('#npcClipsNext').click();
  assert.match(await page.locator('#assetAnimationCount').innerText(),/101–200 · page 2 of 3/);
  assert(await page.locator('[title="idle_102.jba"]').isDisabled());
  assert.equal(await page.evaluate(()=>loads.length),0);
  await page.locator('[title="idle_103.jba"]').click();
  assert.equal(await page.evaluate(()=>assetMeta.clip),'idle_103.jba');
  await page.locator('#npcClipsNext').click();assert.equal(await page.locator('#npcClips button').count(),6);assert(await page.locator('#npcClipsNext').isDisabled());
  await page.locator('#assetAnimationSearch').fill('IDLE 00');assert(await page.locator('#npcClipsPrevious').isDisabled());assert.equal(await page.locator('#npcClips button').count(),11);assert.equal(await page.evaluate(()=>assetMeta.clip),'idle_103.jba');
  await page.locator('#assetAnimationSearch').fill('no match');assert.equal(await page.locator('#npcClips button').count(),1);assert(await page.locator('#npcClipsNext').isDisabled());
  await page.getByRole('button',{name:'Rest pose',exact:true}).click();assert.equal(await page.evaluate(()=>assetMeta.clip),null);
  await page.locator('#assetAnimationSearch').fill('');await page.locator('#npcClipsNext').click();
  await page.evaluate(()=>{assetMeta={...assetMeta,id:'second'};renderAssetClips();});assert(await page.locator('#npcClipsPrevious').isDisabled());
  const layout=await page.locator('#npcClips').evaluate(n=>({columns:getComputedStyle(n).gridTemplateColumns.split(' ').length,scroll:n.scrollHeight>n.clientHeight}));assert(layout.columns>1&&layout.scroll);
  await page.screenshot({path:'output/npc-pagination-smoke.png'});
  console.log('PASS: NPC pagination, search, selection, rest pose, unsupported clips, resource reset and scrolling grid');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

const {app,BrowserWindow}=require('electron');
process.argv.push('--realtime');
app.setPath('userData',require('node:path').resolve('output/check-user2'));
process.env.SWTOR_USER_HOME=app.getPath('userData');
app.on('browser-window-created',(_,win)=>{
 const wc=win.webContents;
 wc.on('console-message',e=>console.log(e.message.slice(0,300)));
 wc.once('did-finish-load',async()=>{
 try{
 const run=s=>wc.executeJavaScript(s);
 const wait=async s=>{for(let i=0;i<300;i++){if(i%25===0)console.log(await run("statusText()"));if(await run(s))return;await new Promise(r=>setTimeout(r,200))}throw Error(await run('statusText()'))};
 await run("window.statusText=()=>document.getElementById('status').textContent;true");
 const ready="statusText().includes('Ready')";
 await wait(ready);
 console.log(await run('statusText()'));
 await run("const c=document.getElementById('choice-appSlotComplexion');c.selectedIndex=2;c.onchange()");
 await new Promise(r=>setTimeout(r,1200));
 await wait(ready);
 console.log(await run('statusText()'));
 await run("document.getElementById('equipmentOpen').click();const search=document.getElementById('equipmentSearch');search.value='Hardened Resinite Vest';search.oninput()");
 await wait("document.querySelector('#equipmentResults button')?.textContent.includes('Hardened Resinite Vest')");
 await run("document.querySelector('#equipmentResults button').click()");
 await new Promise(r=>setTimeout(r,1200));
 await wait(ready);
 await wait("document.querySelector('#equipmentSlots input[type=color]')!==null");
 await run("const dye=document.querySelector('#equipmentSlots input[type=color]');dye.value='#ff0033';dye.oninput();true");
 await new Promise(r=>setTimeout(r,250));
 require('fs').writeFileSync('output/tint.png',(await wc.capturePage()).toPNG());
 await new Promise(r=>setTimeout(r,1200));
 await wait(ready);
 console.log(await run('statusText()'));
 require('fs').writeFileSync('output/full.png',(await wc.capturePage()).toPNG());
  await run("document.querySelector('.clearSlot').click()");
 await new Promise(r=>setTimeout(r,400));
 await wait("statusText().includes('5 parts') && !document.querySelector('.clearSlot')");
 await run("document.getElementById('choice-appSlotHead').selectedIndex=1;document.getElementById('choice-appSlotHead').onchange();true");
 await new Promise(r=>setTimeout(r,700));
 await wait("statusText().includes('Ready') && document.getElementById('nativeApply').hidden && document.getElementById('choice-appSlotHead').selectedIndex===1");
 console.log('Removal and head change passed');
 app.exit(0);
 }catch(e){console.error(e);app.exit(1)}
 });
});
require('../src/main.cjs');

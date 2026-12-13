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

 win.focus();wc.focus();
 const arrow=keyCode=>{for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode});};
 for(const id of ['choice-appSlotHead','choice-appSlotComplexion','nativeBody']){
  const el="document.getElementById('"+id+"')";
  const start=await run(el+".focus();"+el+".selectedIndex");
  const direction=await run(el+".options.length")>start+2?1:-1;
  const key=direction===1?'Down':'Up';
  const done=index=>wait(ready+" && document.activeElement==="+el+" && "+el+".selectedIndex==="+index+" && document.getElementById('nativeApply').hidden");
  arrow(key);
  await done(start+direction);
  arrow(key);
  await done(start+direction*2);
  arrow(direction===1?'Up':'Down');
  await done(start+direction);
  if(id==='choice-appSlotComplexion'){
   await run(el+".selectedIndex=2;"+el+".dispatchEvent(new Event('change',{bubbles:true}));true");
   await done(2);
   const queued=await run(el+".selectedIndex=3;"+el+".dispatchEvent(new Event('change',{bubbles:true}));new Promise(resolve=>setTimeout(()=>{const target=document.activeElement;target.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));resolve(target.id)},0))");
   if(queued!=='nativeDesigner')throw Error('Did not exercise loading state');
   await done(4);
   await run(el+".selectedIndex=3;"+el+".dispatchEvent(new Event('change',{bubbles:true}));setTimeout(()=>document.activeElement.blur(),0);true");
   await wait(ready+" && !"+el+".disabled && "+el+".selectedIndex===3 && document.activeElement!=="+el);
  }
  console.log('Keyboard cycling passed',id);
 }
 app.exit(0);
 }catch(e){console.error(e);app.exit(1)}
 });
});
require('../src/main.cjs');

const {app,BrowserWindow}=require('electron');
process.argv.push('--realtime');
app.setPath('userData',require('node:path').resolve('output/check-user2'));
process.env.SWTOR_USER_HOME=app.getPath('userData');
app.on('browser-window-created',(_,win)=>{
 const wc=win.webContents;
 wc.on('console-message',e=>console.log(e.message.slice(0,1600)));
 wc.once('did-finish-load',async()=>{
 try{
 const run=s=>wc.executeJavaScript(s);
 const wait=async s=>{for(let i=0;i<300;i++){if(i%25===0)console.log(await run("statusText()"));if(await run(s))return;await new Promise(r=>setTimeout(r,200))}throw Error(await run('statusText()'))};
 await run("window.statusText=()=>document.getElementById('status').textContent;true");
 const ready="statusText().includes('Ready')";

 await wait(ready);
 const fs=require('node:fs');
 for(const [id,index] of [['choice-appSlotComplexion',2],['choice-appSlotHead',1],['nativeGender',1],...Array.from({length:4},(_,i)=>['nativeBody',i]),['nativeGender',0],...Array.from({length:4},(_,i)=>['nativeBody',i]),...Array.from({length:13},(_,i)=>['nativeSpecies',i]),['nativeSpecies',0],['choice-appSlotHair',3],['choice-appSlotHairColor',3],['choice-appSlotEyeColor',3],['choice-appSlotSkinColor',4],['choice-appSlotAge',3],['choice-appSlotFacePaint',2]]){
  const t=Date.now();
  const text=await run(`(async()=>{
   const widget=document.getElementById('${id}');
   if(!widget?.options[${index}]||widget.selectedIndex===${index})return 'skip';
   widget.selectedIndex=${index};
   const label=widget.selectedOptions[0].text;
   const old=document.querySelector('#parts input');
   await widget.onchange();
   await new Promise((resolve,reject)=>{
    const tick=()=>{
     if(old!==document.querySelector('#parts input')&&statusText().includes('Ready'))requestAnimationFrame(resolve);
     else requestAnimationFrame(tick);
    };
    tick();setTimeout(()=>reject(Error(statusText())),30000);
   });
   return label;
  })()`);
  console.log(id,index,text,Date.now()-t);
  fs.writeFileSync('output/'+id+index+'.png',(await wc.capturePage()).resize({width:850}).toPNG());
 }
 app.exit(0);
 }catch(e){console.error(e);app.exit(1)}
 });
});
require('../src/main.cjs');

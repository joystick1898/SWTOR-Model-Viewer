import fs from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {config,dataPath,project} from './runtime.mjs';
let pending;
export function dyes(){
 return pending??=(async()=>{
  const file=dataPath('dyes/catalog.json');
  try{await fs.access(file);}catch{
   await new Promise((resolve,reject)=>{
    const child=spawn(config.python,['tools/build_dyes.py'],{cwd:project,windowsHide:true});let log='';
    child.stdout.on('data',d=>log=(log+d).slice(-3000));child.stderr.on('data',d=>log=(log+d).slice(-3000));
    child.on('error',reject);child.on('close',code=>code?reject(Error(log)):resolve());
   });
  }
  return JSON.parse(await fs.readFile(file,'utf8'));
 })().catch(error=>{pending=null;throw error;});
}

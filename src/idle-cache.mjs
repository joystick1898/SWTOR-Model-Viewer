export function idleCache(build,ttl=120000){
 let value,timer;
 return (...args)=>{
  clearTimeout(timer);
  timer=setTimeout(()=>{value=undefined;},ttl);
  timer.unref();
  return value??=build(...args);
 };
}

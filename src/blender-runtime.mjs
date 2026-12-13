// Older bundled oneTBB proxies cannot patch some Windows UCRT versions.
// Use the standard allocator for Blender workers only; leave the host untouched.
// https://uxlfoundation.github.io/oneTBB/main/tbb_userguide/Windows_C_Dynamic_Memory_Interface_Replacement.html
export function blenderEnvironment(env=process.env,platform=process.platform){
  return {...env,...(platform==='win32'?{TBB_MALLOC_DISABLE_REPLACEMENT:'1'}:{})};
}

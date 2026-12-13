const paths={
 brand:'M12 2 22 7.5v9L12 22 2 16.5v-9L12 2ZM2 7.5 12 13l10-5.5M12 13v9M7 5l10 5.5',
 designerTab:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 6 0 0 1 16 0v2',
 browserTab:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 npcTab:'M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM1 20a7 5 0 0 1 14 0M16 4a4 4 0 0 1 0 8M18 15q5 1 5 5',
 settings:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 4h4v4H7zM14 10h4v4h-4zM7 16h4v4H7z',
 open:'M3 19V5h7l2 3h8v3M3 19l3-8h16l-3 8z',
 save:'M4 3h13l4 4v14H3V3zM8 3v6h8V3M8 21v-7h8v7',
 export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 frame:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 12h8m-4-4v8',
 wire:'M3 19 12 4l9 15H3Zm5-8h8l-4 8-4-8Z',
 plus:'M12 5v14M5 12h14',
 shield:'M12 2 21 6v5q-1 7-9 11-8-4-9-11V6zM12 6v12',
 film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4',
};
function icon(node,key){
 if(!node)return;
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('uiIcon');
 path.setAttribute('d',paths[key]);svg.append(path);node.prepend(svg);
}
export function styleControls(){
 const byId=id=>document.getElementById(id);
 for(const key of Object.keys(paths))if(byId(key)?.matches('button'))icon(byId(key),key);
 for(const [selector,key] of Object.entries({'header h1':'brand','#designerPanel>h2':'designerTab','.equipmentHeader h2':'shield','.animationList h3':'film','#nativeNew,#equipmentOpen':'plus','#assetLibrary h2':'browserTab','#npcLibrary h2':'npcTab'}))
  document.querySelectorAll(selector).forEach(node=>icon(node,key));
 const hints={
  designerTab:'Customize a character, equip items and preview poses.',
  browserTab:'Browse individual models by name, filename or category.',
  npcTab:'Find a game character and preview its appearance and animations.',
  settings:'Manage game folders, generated files and preview cache.',
  open:'Open a saved character from disk.',save:'Save this character and its current equipment to disk.',
  exportZG:'Export appearance for ZG Tools without the pose, weapons or effects.',
  export:'Export the current model and pose as an FBX file.',
  nativeNew:'Start a new character with the current species and body type. Equipment is cleared.',
  frame:'Center the model and fit it in the viewport.',wire:'Toggle the mesh edges to inspect the geometry.',
  equipmentOpen:'Browse all equipment. Choose a slot below to narrow the list.',
  equipmentSearch:'Search by item name, global ID or model filename.',
  equipmentActive:'Choose an attachment to adjust, or click it in the viewport.',
  equipmentUndo:'Undo the last live adjustment (Ctrl+Z).',
  equipmentReset:'Restore the attachment’s original position, rotation and scale.',
  equipmentGizmoOff:'Hide the handles without changing the attachment.',
  timeline:'Drag to preview a specific moment in the animation.',
  expressionSelect:'Choose a facial pose or use the expression in the animation.',
  expressionReset:'Return the face to a neutral pose.',
  speed:'Change preview playback speed.',search:'Filter the animation list by name.',
  nativeApply:'Apply pending changes to the character preview.',nativeReset:'Discard unapplied appearance changes.'
 };
 for(const [key,hint] of Object.entries(hints))if(byId(key))byId(key).title=hint;
 for(const id of ['nativeSpecies','nativeGender','nativeBody'])byId(id).title='Use the up and down arrow keys to cycle through options.';
}

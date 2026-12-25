// SPDX-License-Identifier: MIT
// Joins Source/Web into the single offline page used by the browser and Windows editions.
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..'),web=path.join(__dirname,'Web');
const read=file=>fs.readFileSync(path.join(web,file),'utf8'),inline=code=>code.replace(/<\/script/gi,'<\\/script');
const parts={
 LOOK_STYLE:'look.css',
 MATERIAL_STYLE:'material.css',
 LOOK:'look.js',
 ENGINE:'engine.js',
 NATURAL:'surface-natural.js',
 MORE:'surface-more.js',
 CORE:'surface-core.js',
 RENDER:'material-render.js',
 APP:'app.js',
 NEXT:'material-next.js',
 POLISH:'workshop-polish.js',
 CRAFT_ENGINE:'craft-engine.js',
 CRAFT_UI:'craft-ui.js',
 CRAFT_MOTION:'craft-motion.js',
 CRAFT_DEPTH:'craft-depth.js',
 CRAFT_FINISH:'craft-finish.js',
 REFINEMENT_ENGINE:'refinement-engine.js',
 REFINEMENT_UI:'refinement-ui.js',
 REFINEMENT_TOOLS:'refinement-tools.js',
 OBJECT_ENGINE:'object-engine.js',
 OBJECT_UI:'object-ui.js',
 GLASS_REFINEMENT:'glass-refinement.js',
 DRAWING_WORKSHOP:'drawing-workshop.js',
 SUITE:'suite-bridge.js',
 ADAPTER:'suite-adapter.js',
 CRAFT_CONNECT:'craft-connect.js',
 WORKSPACE_UI:'workspace-ui.js',
 ARTWORK_TOOLS:'artwork-tools.js',
 MATERIAL_DEPTH:'material-depth.js',
 EDITOR_DEPTH:'editor-depth.js',
 MOTION_WORKSHOP:'motion-workshop.js',
 PIECE_TREATMENTS:'piece-treatments.js',
 WORKSHOP_REFINEMENT:'workshop-refinement.js',
 CRAFT_BENCH:'craft-bench.js',
 STUDIO_REFINEMENT:'studio-refinement.js',
 SEED_WORKSHOP:'seed-workshop.js',
 SUITE_ROUND:'suite-round.js',
 MAP_SETS:'map-sets.js',
 SURFACE_WORKBENCH:'surface-workbench.js',
 WEAVING_DRAFT:'weaving-draft.js',
 SCANNED_TEXTURE:'scanned-texture.js',
 PRESS_FINISH:'press-finish.js',
 METAL_LETTERING:'metal-lettering.js',
 NATURAL_FINISH:'natural-finish.js',
 LIT_EXPORT:'lit-export.js',
 SURFACE_PLAYGROUND:'surface-playground.js',
 SHAPE_VIEW:'shape-view.js',
 SHELL:'shell.js'
};
let html=read('index.html');
const fill=(slot,text)=>{const mark='/*'+slot+'*/';if(html.split(mark).length!==2)throw Error('The page needs exactly one '+mark);html=html.replace(mark,()=>text)};
const worker=['engine.js','surface-natural.js','surface-more.js','surface-core.js','material-worker.js'].map(read).join('\n');new vm.Script(worker);
fill('WORKER',inline('const MATERIAL_WORKER_SOURCE='+JSON.stringify(worker)+';'));
for(const [slot,file]of Object.entries(parts)){
 let code=read(file);
 if(file.endsWith('.js')){new vm.Script(code);code=inline(code)}
 if(file==='look.css')code=code.replace(/url\((fonts\/[^)]+)\)/g,(_,f)=>'url(data:font/'+path.extname(f).slice(1)+';base64,'+fs.readFileSync(path.join(web,f)).toString('base64')+')');
 fill(slot,code);
}
const end=html.lastIndexOf('</body>');html=html.slice(0,end)+'<script>'+inline(fs.readFileSync(path.join(__dirname,'project-preview.js'),'utf8'))+'</script>'+html.slice(end);
for(const name of ['index.html','Jago-Material-Studio.html'])fs.writeFileSync(path.join(root,name),html);
console.log('Material offline edition built.');

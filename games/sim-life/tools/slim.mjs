// Shrinks a raw Meshy GLB for the web. Takes a minute or two per model.
//   npm install --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
//   node tools/slim.mjs ~/Downloads/raw.glb assets/models/school-bus.glb 20000 1024
// The last two numbers are the triangle target and the texture size.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld,simplify,textureCompress,quantize,prune,dedup} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';
const [,,i,o,T,X]=process.argv;const t0=Date.now();await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const d=await io.read(i);
for(const m of d.getRoot().listMaterials()){m.setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(0.6).setOcclusionTexture(null)}
const n=()=>d.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).reduce((a,p)=>a+(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3,0);
await d.transform(weld());
for(const err of [0.002,0.01,0.03,0.1]){const c=n();if(c<=T*1.15)break;await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:T/c,error:err}))}
await d.transform(prune(),dedup(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[+X,+X],quality:85}),quantize());
await io.write(o,d);console.log(o.split('/').pop(),'tris',n(),((Date.now()-t0)/1000).toFixed(1)+'s')

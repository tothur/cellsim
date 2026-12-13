import * as T from 'three';
import {U,V} from './bio.js';

// Reuse spectra for similar molecular mixtures. Names come from the scene,
// not a claim that the spectrum can distinguish these structures.
export function expandSamples(samples){
 const presets={
   protein:5,lipid:3,nucleic:0,rna:2,mixed:1,
   dilute:['','Dissolved proteins','Weak protein bands are shown against a dilute aqueous background. This trace represents a mixture of soluble molecules.',null,[[1003,.19],[1445,.26],[1655,.31]]],
   vehicle:['','Vehicle material','This is part of the submarine. No reference spectrum is available for this material.',null,[]]
 };
 const define=(id,name,type)=>{const s=presets[type];samples[id]=[name,...(typeof s==='number'?samples[s]:s).slice(1)]};
 for(const [type,items] of Object.entries({
   protein:{linker:'Cortical anchor',proteasome:'26S proteasome',peptide:'Growing polypeptide',synthase:'ATP synthase',channel:'Membrane channel',pore:'Nuclear pore',motor:'Motor protein',cortex:'Cortical filament',cargo:'Vesicle cargo',protein:'Protein particle',export:'Nuclear cargo',matrix:'Mitochondrial matrix'},
   lipid:{membrane:'Cell membrane',vesicle:'Transport vesicle',bud:'Golgi vesicle',free:'Free vesicle'},
   nucleic:{chromatin:'Chromatin'},
   rna:{ribosome:'Ribosome',nucleolus:'Nucleolus'},
   mixed:{endosome:'Early endosome',lysosome:'Lysosome',envelope:'Inner nuclear membrane',smooth:'Tubular ER',boundary:'Inner mitochondrial membrane',crista:'Mitochondrial crista',surface:'Mitochondrial membrane'},
   dilute:{cytosol:'Cytosol'},
   vehicle:{hull:'Submarine hull',glass:'Optical glass',metal:'Submarine hardware'}
 }))for(const [id,name] of Object.entries(items))define(id,name,type);
 // Do not attribute a shared protein signature to tubulin or a specific organelle.
 for(const id of ['pore','motor','cortex','cargo','protein','export','matrix','synthase','channel']){
   samples[id][1]='Protein-rich material';
   samples[id][2]='1003 and 1655 cm⁻¹ · Phenylalanine and amide I bands are consistent with proteins. The specific protein is unresolved.';
 }
 samples.linker[1]='Membrane–cytoskeleton link';
 samples.linker[2]='Adaptor proteins link the cortical actin network to the plasma membrane. Protein bands alone cannot identify the particular adaptor.';
 samples.channel[2]='Channel proteins span the lipid bilayer. A selective pore allows specific ions or molecules to cross. The model supplies the channel identity.';
 samples.membrane[2]='Two lipid leaflets surround a hydrophobic core. The 720 and 1445 cm⁻¹ bands are consistent with choline-containing lipids. Press M for a cross-section.';
 samples.proteasome[1]='Protein complex';
 samples.proteasome[2]='The cap removes the gold ubiquitin tag and unfolds the protein. The core cuts it into short peptides. The model identifies the complex, as protein bands alone are nonspecific.';
 samples.endosome[2]='Green markers follow recycling tubules. Orange cargo stays inside as the endosome matures. The membrane bands alone cannot identify an endosome.';
 samples.lysosome[2]='Enzymes in the acidic lumen break large molecules into smaller products. The animation shows this breakdown schematically. These bands do not measure acidity.';
 samples.mrna=['Messenger RNA','RNA','Several ribosomes translate this mRNA in the same direction. The model supplies the RNA identity. These bands alone cannot distinguish mRNA from other RNA.',null,[[785,1],[1094,.78],[1340,.42],[1575,.5]]];
 samples.peptide[1]='Growing amino acid chain';
 samples.peptide[2]='Each ribosome links amino acids into a polypeptide. The schematic protein spectrum cannot reveal the sequence.';
 samples.synthase[2]='The protein bands are nonspecific. The model places paired ATP synthases along crista rims, with their catalytic heads facing the matrix.';
 samples.smooth[2]='The simulated spectrum combines lipids and proteins. These branching ER tubules connect with membrane sheets and the nuclear envelope.';
 samples.envelope[2]='Lipids and proteins contribute overlapping bands. The inner and outer nuclear membranes meet at pore complexes.';
 samples.boundary[2]='These membrane bands are not unique to mitochondria. The inner boundary membrane is continuous with the cristae at narrow junctions.';
 samples.nucleolus[2]='785 and 1003 cm⁻¹ · Nucleic acids and proteins are consistent with the production of ribosomal subunits.';
}

export function picker(scene,camera,boat){
 const ray=new T.Raycaster(),matrix=new T.Matrix4(),center=V(),bounds=new T.Sphere();
 const localRay=new T.Ray(),objects=[],clusters=[];
 scene.traverse(o=>{
   if(o.isPoints&&o.geometry.attributes.radius)clusters.push(o);
   if(!o.isMesh)return;
   if(o.isInstancedMesh)clusters.push(o);
   else if(o.userData.kind!==undefined)objects.push(o);
 });
 function collect(u,v){
   ray.setFromCamera(new T.Vector2(u*2-1,1-v*2),camera);
   const near=.81*U.clearance.value;
   const hits=ray.intersectObjects(objects,false).filter(h=>h.object.userData.vehicle||h.distance>near);
   // Billboard clumps face the camera in the vertex shader. Raycast their
   // individual spheres instead of the undeformed quad geometry.
   for(const o of clusters){
     if(o.isPoints){
       // Static sphere centers are already in the cloud's local coordinates.
       const {position,radius}=o.geometry.attributes;
       if(!ray.ray.intersectsSphere(bounds.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld)))continue;
       localRay.copy(ray.ray).applyMatrix4(matrix.copy(o.matrixWorld).invert());
       for(let i=0;i<position.count;i++){
         center.fromBufferAttribute(position,i);
         const r=radius.getX(i);
         if(localRay.distanceSqToPoint(center)>r*r)continue;
         center.applyMatrix4(o.matrixWorld);
         const distance=center.distanceTo(ray.ray.origin);
         if(distance>=near)hits.push({object:o,point:center.clone(),distance});
       }
       continue;
     }
     if(!o.boundingSphere)o.computeBoundingSphere();
     if(o.frustumCulled&&!ray.ray.intersectsSphere(bounds.copy(o.boundingSphere).applyMatrix4(o.matrixWorld)))continue;
     const positions=o.instanceMatrix.array;
     const scale=o.matrixWorld.getMaxScaleOnAxis();
     for(let i=0;i<o.count;i++){
       const k=i*16;
       center.fromArray(positions,k+12).applyMatrix4(o.matrixWorld);
       const radius=positions[k]*scale;
       if(ray.ray.distanceSqToPoint(center)>radius*radius)continue;
       const distance=center.distanceTo(ray.ray.origin);
       if(distance<near)continue;
       hits.push({object:o,point:center.clone(),instanceId:i,distance});
     }
   }
   hits.sort((a,b)=>a.distance-b.distance);
   const fluid=fluidAt(ray.ray);
   const layers=[],kinds=new Set();
   for(const h of hits){
     const kind=h.object.userData.kind;
     if(kind===undefined||kinds.has(kind))continue;
     kinds.add(kind);
     const local=h.object.worldToLocal(h.point.clone());
     if(h.instanceId!==undefined){
       h.object.getMatrixAt(h.instanceId,matrix);
       local.applyMatrix4(matrix.invert());
     }
     layers.push({...h,kind,local});
   }
   // A clear line through the cell samples the fluid first. Keep the
   // far plasma membrane accessible even through transparent structures.
   if(!layers.length||(layers[0].kind==='membrane'&&layers[0].distance>near+3))layers.unshift(fluid);
   else layers.push(fluid);
   return layers;
 }
 function fluidAt(r){
   return {kind:'cytosol',point:r.at(Math.max(.45,U.clearance.value+.28),V())};
 }
 function track(h){
   if(h.local){
     h.point.copy(h.local);
     if(h.instanceId!==undefined){
       h.object.getMatrixAt(h.instanceId,matrix);h.point.applyMatrix4(matrix);
     }
     h.object.localToWorld(h.point);
   }
   h.distance=h.point.distanceTo(boat.position);
   return h;
 }
 return {collect,track};
}

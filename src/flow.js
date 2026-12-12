import * as T from 'three';
import {V,rand,tau} from './bio.js';

// A local, kinematic flow around the propeller. The same field advects
// ambient specks, free vesicles and an extra sampling of microscopic tracers.
export function cytosolFlow(scene,sub){
 const hub=V(),axis=V(),r=V(),swirl=V(),p=V(),side=V(),up=V();
 let gain=0;
 function advect(p,dt){
   r.subVectors(p,hub);
   if(r.lengthSq()>.95)return 0;
   const z=r.dot(axis);
   if(z<-.28 || z>.94)return 0;
   r.addScaledVector(axis,-z);
   const width=.15+.22*Math.abs(z);
   const radial=r.lengthSq()/(width*width);
   if(radial>5)return 0;
   // Tangential entrainment is strongest at the rotor and dies away rapidly.
   const fade=1-T.MathUtils.smoothstep(Math.abs(z),0,z<0?.28:.94);
   const strength=gain*fade*Math.exp(-radial);
   swirl.crossVectors(axis,r);
   p.addScaledVector(axis,dt*strength*.94)
    .addScaledVector(swirl,-dt*strength*10/(1+8*Math.abs(z)))
    .addScaledVector(r,dt*strength*2.7*z);
   return Math.abs(strength);
 }
 const n=320,points=new Float32Array(3*n),alpha=new Float32Array(n),age=new Float32Array(n).fill(10);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage));
 geometry.setAttribute('intensity',new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage));
 const tracers=new T.Points(geometry,new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`attribute float intensity;varying float a;
   void main(){
     vec4 v=modelViewMatrix*vec4(position,1.);
     a=intensity*smoothstep(.22,.85,-v.z);
     gl_Position=projectionMatrix*v;
     gl_PointSize=clamp(7.5/max(.01,-v.z),1.,12.);
   }`,
   fragmentShader:`varying float a;void main(){
     float d=2.*length(gl_PointCoord-.5);
     gl_FragColor=vec4(.59,.95,1.,a*(1.-smoothstep(.05,1.,d)));
   }`
 }));
 tracers.frustumCulled=false;scene.add(tracers);
 function update(dt,dust,clouds){
   sub.prop.getWorldPosition(hub);
   axis.set(-1,0,0).applyQuaternion(sub.boat.quaternion);
   side.set(0,0,1).applyQuaternion(sub.boat.quaternion);
   up.set(0,1,0).applyQuaternion(sub.boat.quaternion);
   gain=1.55*Math.tanh(sub.spin/41);
   for(const cloud of clouds){
     const attr=cloud.instanceMatrix;
     for(let i=12;i<attr.array.length;i+=16){
       p.fromArray(attr.array,i).add(cloud.position);
       if(advect(p,dt)){
         p.sub(cloud.position).toArray(attr.array,i);
         attr.needsUpdate=true;
       }
     }
   }
   for(let j=0;j<dust.array.length;j+=3){
     p.fromArray(dust.array,j);
     if(advect(p,dt)){
       p.toArray(dust.array,j);dust.needsUpdate=true;
     }
   }
   for(let i=0;i<n;i++){
     age[i]+=dt;
     p.fromArray(points,3*i);
     if(age[i]>.66 || p.distanceToSquared(hub)>1){
       // Replenish the sample as the propeller moves into fresh cytosol.
       const a=rand()*tau,d=.052+rand()*.125;
       p.copy(hub).addScaledVector(side,d*Math.cos(a)).addScaledVector(up,d*Math.sin(a))
        .addScaledVector(axis,gain<0?.12+.43*rand():.12*rand());
       age[i]=rand()*.18;
     }
     const force=advect(p,dt);
     alpha[i]=(.3*Math.abs(gain)+.56*force)*Math.sin(Math.PI*age[i]/.66)*(.35+.65*(i%7)/6);
     p.toArray(points,i*3);
   }
   geometry.attributes.position.needsUpdate=geometry.attributes.intensity.needsUpdate=true;
 }
 return update;
}

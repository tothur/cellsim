import * as T from 'three';

// Reuse the same vertices, normals and UVs at both levels, including the seam.
export function reducedIndex(geometry,pieces=[geometry],mobile=false){
 const out=[];
 let base=0;
 for(const part of pieces){
   const tube=part.type==='TubeGeometry',p=part.parameters;
   const sphere=mobile&&part.type==='SphereGeometry';
   const ring=mobile&&part.type==='TorusGeometry';
   const grid=ring?[p.tubularSegments,p.radialSegments]:sphere?[p.widthSegments,p.heightSegments]:tube?[p.radialSegments,p.tubularSegments]:part.userData.grid;
   if(!grid)return;
   const [w,h]=grid;
   const dx=ring?1:mobile&&w>=24?3:w<8?1:2;
   const dy=mobile&&h>=(tube?14:32)?4:h>50?3:2;
   for(let y=0;y<h;y+=dy)for(let x=0;x<w;x+=dx){
     const a=base+y*(w+1)+x,b=base+Math.min(y+dy,h)*(w+1)+x;
     const span=Math.min(w-x,dx);
     if(ring)out.push(b,a,b+span,a,a+span,b+span);
     else out.push(a,b,a+span,b,b+span,a+span);
   }
   base+=part.attributes.position.count;
 }
 geometry.userData.coarse=new T.BufferAttribute(new geometry.index.array.constructor(out),1);
}
export function detailManager(scene,mobile=false){
 const meshes=[],center=new T.Vector3();
 scene.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh)return;
   const g=o.geometry;
   if(!g.userData.coarse)reducedIndex(g,[g],mobile);
   if(!g.userData.coarse)return;
   g.computeBoundingSphere();g.computeBoundingBox();
   // A long curved microtubule may enclose the camera in its bounding
   // sphere while every segment lies several micrometres away.
   const path=mobile&&g.type==='TubeGeometry'&&o.userData.kind===5
     ?g.parameters.path.getSpacedPoints(32):null;
   meshes.push({o,g,path,fine:g.index,coarse:g.userData.coarse});
 });
 return camera=>{
   const eye=camera.position;
   const cortexGap=9*(1-Math.hypot(eye.x/12,eye.y/9,eye.z/12));
   for(const {o,g,path,fine,coarse} of meshes){
     const sphere=g.boundingSphere;
     center.copy(sphere.center).applyMatrix4(o.matrixWorld);
     let gap=o.userData.kind==='cortex'||(mobile&&o.userData.kind==='linker')?cortexGap:
       center.distanceTo(eye)-sphere.radius*o.matrixWorld.getMaxScaleOnAxis();
     if(path&&gap<2*camera.zoom){
       let nearest=Infinity;
       for(const p of path)nearest=Math.min(nearest,eye.distanceToSquared(p));
       gap=Math.sqrt(nearest)-.4;
     }
     const threshold=mobile?1.85:3.4;
     const wanted=gap/camera.zoom>(g.index===fine?threshold:threshold-.5)?coarse:fine;
     if(wanted!==g.index)g.setIndex(wanted);
   }
 };
}

// Small, looping random walks shared on the GPU. Subtract the endpoint drift
// so each path closes without a jump. These are illustrative diffusion tracers.
export function crowd(scene,clock,random,positions){
 const paths=new Float32Array(256*128*4);
 for(let row=0;row<128;row++)for(let axis=0;axis<3;axis++){
   const start=row*1024+axis;
   let x=0;
   for(let i=0;i<256;i++){
     paths[start+4*i]=x;
     x+=(random()+random()+random()-1.5)*.014;
   }
   for(let i=0;i<256;i++)paths[start+4*i]-=x*i/256;
 }
 const walks=new T.DataTexture(paths,256,128,T.RGBAFormat,T.FloatType);
 walks.needsUpdate=true;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const mat=new T.ShaderMaterial({uniforms:{clock,walks:{value:walks}},transparent:true,depthWrite:false,
 vertexShader:`
 uniform float clock;uniform sampler2D walks;
 varying float alpha;varying vec3 tint;
 void main(){
   float seed=fract(position.x*71.37);
   int row=gl_VertexID%128;
   float t=clock*(13.+seed*11.)+fract(position.y*79.)*256.;
   int i=int(t)%256;
   vec3 drift=mix(texelFetch(walks,ivec2(i,row),0).xyz,texelFetch(walks,ivec2((i+1)%256,row),0).xyz,fract(t));
   vec4 p=modelViewMatrix*vec4(position+drift,1.);
   float d=-p.z;
   gl_Position=projectionMatrix*p;
   gl_PointSize=clamp((3.+seed*9.)*projectionMatrix[1][1]/max(.1,d),1.,15.);
   alpha=smoothstep(.55,1.55,d)*(1.-smoothstep(3.,7.,d))*(.12+.44*seed*seed);
   tint=mix(vec3(.39,.8,.93),vec3(1.,.72,.46),step(.66,seed));
 }`,fragmentShader:`varying float alpha;varying vec3 tint;
 void main(){vec2 q=2.*gl_PointCoord-1.;float r=dot(q,q);
 gl_FragColor=vec4(tint*(.85-.37*q.y),alpha*(1.-smoothstep(.08,1.,r)));}`});
 scene.add(new T.Points(geo,mat));
}

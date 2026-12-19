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
export function detailManager(scene,mobile=false,clearance=null){
 const meshes=[],center=new T.Vector3();
 scene.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh)return;
   const g=o.geometry;
   if(!g.userData.coarse)reducedIndex(g,[g],mobile);
   const hasLod=!!g.userData.coarse;
   const clipMat=clearance&&o.material?.userData?.noClip?o.material:null;
   if(!hasLod&&!clipMat)return;
   if(!g.boundingSphere)g.computeBoundingSphere();
   if(hasLod&&!g.boundingBox)g.computeBoundingBox();
   const noClipMat=clipMat?clipMat.userData.noClip:null;
   // A long curved microtubule may enclose the camera in its bounding
   // sphere while every segment lies several micrometres away.
   const path=mobile&&hasLod&&g.type==='TubeGeometry'&&o.userData.kind===5
     ?g.parameters.path.getSpacedPoints(32):null;
   meshes.push({o,g,path,fine:hasLod?g.index:null,coarse:hasLod?g.userData.coarse:null,clipMat,noClipMat});
 });
 const update=camera=>{
   const eye=camera.position;
   const cortexGap=9*(1-Math.hypot(eye.x/12,eye.y/9,eye.z/12));
   const clipDist=clearance?clearance.value+.05:Infinity;
   for(const {o,g,path,fine,coarse,clipMat,noClipMat} of meshes){
     const kind=o.userData.kind;
     const useCortexLod=kind==='cortex'||(mobile&&kind==='linker');
     const useCortexClip=kind==='membrane'||kind==='cortex'||kind==='linker';
     const needSphere=(coarse&&!useCortexLod)||(noClipMat&&!useCortexClip);
     let sphereGap=0;
     if(needSphere){
       const sphere=g.boundingSphere;
       center.copy(sphere.center).applyMatrix4(o.matrixWorld);
       sphereGap=center.distanceTo(eye)-sphere.radius*o.matrixWorld.getMaxScaleOnAxis();
     }
     let pathGap=Infinity;
     if(path&&sphereGap<2*camera.zoom){
       let nearest=Infinity;
       for(const p of path)nearest=Math.min(nearest,eye.distanceToSquared(p));
       pathGap=Math.sqrt(nearest)-.4;
     }
     if(coarse){
       const gap=useCortexLod?cortexGap:pathGap<Infinity?pathGap:sphereGap;
       const threshold=mobile?1.85:3.4;
       const wanted=gap/camera.zoom>(g.index===fine?threshold:threshold-.5)?coarse:fine;
       if(wanted!==g.index)g.setIndex(wanted);
     }
     if(noClipMat){
       const clipGap=kind==='membrane'?cortexGap:
         kind==='cortex'||kind==='linker'?cortexGap-.25:
         pathGap<Infinity?pathGap-.05:sphereGap;
       const wantedMat=clipGap>clipDist?noClipMat:clipMat;
       if(o.material!==wantedMat)o.material=wantedMat;
     }
   }
 };
 update.warmup=(renderer,camera)=>{
   renderer.compile(scene,camera);
   for(const m of meshes)if(m.noClipMat)m.o.material=m.noClipMat;
   renderer.compile(scene,camera);
   for(const m of meshes)if(m.clipMat)m.o.material=m.clipMat;
 };
 return update;
}

// Small, looping random walks shared on the GPU. Subtract the endpoint drift
// so each path closes without a jump. These are illustrative diffusion tracers.
export function crowd(scene,clock,random,positions){
 const paths=new Float32Array(256*128*4);
 let maxDrift=0;
 for(let row=0;row<128;row++){
   for(let axis=0;axis<3;axis++){
     const start=row*1024+axis;
     let x=0;
     for(let i=0;i<256;i++){
       paths[start+4*i]=x;
       x+=(random()+random()+random()-1.5)*.014;
     }
     for(let i=0;i<256;i++)paths[start+4*i]-=x*i/256;
   }
   for(let i=0;i<256;i++){
     const k=row*1024+4*i;
     maxDrift=Math.max(maxDrift,Math.hypot(paths[k],paths[k+1],paths[k+2]));
   }
 }
 const halfPaths=new Uint16Array(paths.length);
 for(let i=0;i<paths.length;i++)halfPaths[i]=T.DataUtils.toHalfFloat(paths[i]);
 const walks=new T.DataTexture(halfPaths,256,128,T.RGBAFormat,T.HalfFloatType);
 walks.wrapS=T.RepeatWrapping;
 walks.magFilter=walks.minFilter=T.LinearFilter;
 walks.needsUpdate=true;
 const margin=maxDrift+.01;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const mat=new T.ShaderMaterial({uniforms:{clock,walks:{value:walks}},transparent:true,depthWrite:false,
 vertexShader:`
 uniform float clock;uniform sampler2D walks;
 varying float alpha;varying vec3 tint;
 void main(){
   vec4 p0=modelViewMatrix*vec4(position,1.);
   float d0=-p0.z;
   if(d0<=${(.55-margin).toFixed(4)}||d0>=${(7+margin).toFixed(4)}){
     gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;
   }
   float seed=fract(position.x*71.37);
   float row=(float(gl_VertexID%128)+.5)/128.;
   float t=clock*(13.+seed*11.)+fract(position.y*79.)*256.;
   vec3 drift=textureLod(walks,vec2((t+.5)/256.,row),0.).xyz;
   vec4 p=p0+vec4(mat3(modelViewMatrix)*drift,0.);
   float d=-p.z;
   if(d<=.55||d>=7.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
   gl_Position=projectionMatrix*p;
   gl_PointSize=clamp((3.+seed*9.)*projectionMatrix[1][1]/max(.1,d),1.,15.);
   alpha=smoothstep(.55,1.55,d)*(1.-smoothstep(3.,7.,d))*(.12+.44*seed*seed);
   tint=mix(vec3(.39,.8,.93),vec3(1.,.72,.46),step(.66,seed));
 }`,fragmentShader:`varying float alpha;varying vec3 tint;
 void main(){vec2 q=2.*gl_PointCoord-1.;float r=dot(q,q);
 if(r>=1.)discard;
 gl_FragColor=vec4(tint*(.85-.37*q.y),alpha*(1.-smoothstep(.08,1.,r)));}`});
 scene.add(new T.Points(geo,mat));
}

import * as T from 'three';
import {crowd,reducedIndex,detailManager} from './detail.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const V=(...a)=>new T.Vector3(...a), pi=Math.PI, tau=2*pi;
let state=701;
export const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
const signed=()=>rand()*2-1, unit=()=>V(signed(),signed(),signed()).normalize();
const noisePixels=new Uint8Array(256*256*4);
for(let i=0;i<noisePixels.length;i++)noisePixels[i]=rand()*256;
// Pack the next z slice into alpha. Bilinear filtering now samples both
// slices in one fetch, including at the wrapping edges of the noise tile.
for(let y=0;y<256;y++)for(let x=0;x<256;x++)
 noisePixels[(y*256+x)*4+3]=noisePixels[(((y+17)&255)*256+((x+37)&255))*4];
const noise=new T.DataTexture(noisePixels,256,256);
noise.wrapS=noise.wrapT=T.RepeatWrapping;
noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.needsUpdate=true;
export const U={bufferHeight:{value:1},clearance:{value:1.55},clock:{value:0},lamp:{value:1},torch:{value:V()},aim:{value:V()},tex:{value:noise}};
const vshader=`
varying vec3 w,n,p; varying vec2 st;
void main(){
 vec4 a=vec4(position,1.);vec3 b=normal;
 #ifdef USE_INSTANCING
 a=instanceMatrix*a;b=mat3(instanceMatrix)*b;
 #endif
 vec4 pos=modelMatrix*a;w=pos.xyz;p=a.xyz;n=mat3(modelMatrix)*b;st=uv;
 gl_Position=projectionMatrix*viewMatrix*pos;
}`;
const common=`
uniform float clock,lamp,clearance;uniform vec3 torch,aim; uniform sampler2D tex;
float noise3(vec3 p){
 vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 vec2 uv=i.xy+f.xy+vec2(37.,17.)*i.z;
 vec2 slices=texture2D(tex,(uv+.5)/256.).ra;
 return mix(slices.x,slices.y,f.z);
}
vec3 fog(vec3 v){float g=pow(max(0.,dot(v,normalize(vec3(.27,.82,-.6)))),4.);
 return vec3(.012,.065,.132)+vec3(.027,.16,.22)*(.5+.5*v.y)+g*vec3(.13,.41,.42);}
`;
// All pigments are illustrative. Multi-scale noise gives each membrane a granular surface.
export function tissue(base,edge,kind='solid',alpha=1,extra={}){
 let color=c=>new T.Color(c).convertLinearToSRGB();
 let mat=new T.ShaderMaterial({uniforms:{...U,base:{value:color(base)},edge:{value:color(edge)},alpha:{value:alpha}},defines:{[kind.toUpperCase()]:1},vertexShader:vshader,transparent:alpha<1,depthWrite:alpha===1,side:T.DoubleSide,fragmentShader:common+`
 varying vec3 w,n,p;varying vec2 st; uniform vec3 base,edge;uniform float alpha;
 void main(){
 vec3 toCam=cameraPosition-w;float d=length(toCam);vec3 v=toCam/d;
 #ifndef NO_CLIP
 if(d<clearance*.81)discard;
 if(d<clearance && texture2D(tex,gl_FragCoord.xy/256.).b>(d/clearance-.81)/.19)discard;
 #endif
 vec3 N=normalize(n);if(dot(N,v)<0.)N=-N;
 vec3 q=p;
 #ifdef WALL
 q=w;
 #endif
 float c=noise3(q*3.1+clock*.028);
 float fine=noise3(q*42.0);
 float micro=noise3(q*126.+fine*.65);
 float resolvable=1.-smoothstep(.002,.016,max(length(dFdx(q)),length(dFdy(q))));
 micro=mix(.5,micro,resolvable);
 float m=noise3(q*12.+c*2.)*.55+.45*c;
 vec3 grit=texture2D(tex,vec2(q.x+.52*q.z,q.y-.56*q.z)*.46).rgb;
 vec3 B=normalize(N+.095*(grit-.5)+.19*(fine-.5)+.16*(micro-.5));
 vec3 key=normalize(vec3(-.34,.86,.46));
 float l=dot(B,key)*.5+.5;
 float rim=pow(1.-abs(dot(N,v)),2.3);
 vec3 dl=w-torch;float beam=lamp*smoothstep(.935,.999,dot(normalize(dl),aim))*max(.1,dot(-normalize(dl),N))/(1.+dot(dl,dl)*.36);
 float glint=pow(max(0.,dot(B,normalize(key+v))),42.);
 float back=pow(max(0.,dot(B,normalize(vec3(.33,.85,-.37)))),4.);
 float t=alpha;
 vec3 col=base*(.26+.73*l*l+.12*l+.34*(m-.5)+.3*(fine-.5)+.12*(grit.b-.5))+edge*(.23*back+.54*rim+.42*glint);
 #ifdef WALL
 float rafts=smoothstep(.23,.83,c*.65+.35*m);
 col=mix(vec3(.012,.065,.13),base,rafts)*(.54+.46*l)+edge*(pow(fine,6.)*.2+pow(c,7.)*.44+.21*rim+.17*glint);
 col+=edge*.21*pow(micro,4.);
 // Resolve individual phospholipid heads near the inner face. Rows track
 // latitude, so their longitudinal spacing stays similar toward the poles.
 float detail=1.-smoothstep(3.,7.5,d);
 if(detail>.001){
   float phi=asin(clamp(p.y,-1.,1.));
   float row=phi*323.;
   float lon=atan(p.z,p.x)/6.2831853;
   vec2 local=vec2(1.);float nearest=3.;float tint=0.;
   for(int j=-1;j<=1;j++){
     float y=floor(row)+float(j);
     float count=max(4.,floor(1840.*cos(y/323.)));
     float x=lon*count+.5*mod(y,2.);
     vec4 h=texture2D(tex,(vec2(floor(x+.5),y)+.5)/256.);
     vec2 a=vec2(x-floor(x+.5),.87*(row-y))+.17*(h.rg-.5);
     a+=.039*sin(1.4*clock+h.ba*6.28);
     if(dot(a,a)<nearest){nearest=dot(a,a);local=a;tint=h.b;}
   }
   vec3 headN=normalize(vec3(local*2.,sqrt(max(.001,1.-nearest*4.))));
   float light=max(0.,dot(headN,vec3(-.41,.63,.66)));
   vec3 hue=mix(vec3(.021,.23,.33),vec3(.11,.62,.65),.31*rafts+.69*tint);
   vec3 head=hue*(.35+.73*light)+vec3(.56,.93,.95)*pow(light,14.)*.56;
   head*=1.-.78*smoothstep(.15,.295,nearest);
   col=mix(col,head,detail*.93);
 }

 #endif
 #ifdef NUC
 float chrom=noise3(q*4.2+1.6*m);
 col=base*(.18+.65*l*l+.9*chrom*chrom)*(.55+.95*m)+edge*(.65*rim+.45*glint+.45*back+.21*pow(fine,3.));
 t=clamp(alpha+rim*.55+(m-.5)*.49,.22,.98);
 #endif
 #ifdef SHELL
 t=min(1.,alpha+rim*.76+glint*.5+.22*(m-.5)+.25*pow(fine,3.));
 col+=edge*(.33+.36*rim+glint);
 #endif
 #ifdef MATRIX
 col=base*(.35+.43*l+.38*(fine-.5)+.47*(m-.5))+edge*(.22*back+.74*rim+.53*glint);
 #endif
 #ifdef CRISTA
 float valley=smoothstep(.06,.98,st.y);
 col=base*(.32+.67*l*l+.33*(m-.5)+.19*(fine-.5))+edge*(.13+.42*rim+.37*glint);
 col*=.54+valley*.57;
 #endif
 #ifdef SHEETS
 float edgeLight=smoothstep(.58,1.,st.y);
 col*=.56+.5*edgeLight;
 col+=edge*(.09*pow(m,2.)+.07*edgeLight);
 #endif
 #ifdef RIM
 col=base*(.34+.67*l+.34*(m-.5))+edge*(.23+.46*rim+.58*glint);
 #endif
 #ifdef TRACK
 // A single tubular lattice with longitudinal grooves and alternating subunits.
 float a=st.y*13.;
 float b=st.x+floor(a)*.23;
 float k=1.-smoothstep(.29,.49,abs(fract(a)-.5));
 float seam=1.-smoothstep(.31,.5,abs(fract(b)-.5));
 col*=.57+.32*k+.18*seam;
 col+=edge*(.17*k*seam+.10*step(.5,fract(.5*b)));
 #endif
 #ifdef PEARL
 col=base*(.19+.83*l*l+.13*grit.b)+edge*(.38*rim+.34*back+.72*glint);
 #endif
 #ifdef GLASS
 col=base*(.3+.67*l*l+.24*m)+edge*(.86*rim+.58*glint+.45*back+.65*pow(max(0.,dot(B,normalize(vec3(.32,.44,.84)))),90.));
 t=min(1.,alpha+rim*.83+glint);
 #endif
 // Directional fill from the upper cytosol and fine membrane highlights.
 float sparkle=pow(max(0.,dot(B,normalize(vec3(.56,.8,-.25)+v))),26.);
 col+=edge*(.18*sparkle+.1*pow(micro,4.)+.08*rim*l);
 col*=1.+.18*(micro-.5);
 col+=beam*(base*.79+vec3(.25,.22,.17));
 float haze=1.-exp(-.042*pow(max(0.,d-1.55),1.52));
 gl_FragColor=vec4(mix(col,fog(-v),haze),t);
 }`,...extra});
 mat.forceSinglePass=true;
 const noClip=new T.ShaderMaterial({uniforms:mat.uniforms,defines:{...mat.defines,NO_CLIP:1},vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader,transparent:mat.transparent,depthWrite:mat.depthWrite,side:mat.side});
 noClip.forceSinglePass=true;mat.userData.noClip=noClip;return mat;
}
export function ball(parent,mat,pos,r,segments=24){
 const o=new T.Mesh(new T.SphereGeometry(r,segments,Math.max(8,segments*.65|0)),mat);parent.add(o);o.position.copy(pos);return o;
}
function clumps(parent,mat,pts,detail=0,compact=true){
 if(!pts.length)return;
 // Analytic spheres for distant and sub-pixel structures.
 let geo;
 if(pts.length>300){
 // One vertex per small sphere. Keep quads for large or flow-driven
 // particles so that near-camera clipping and propeller advection still work.
 const points=compact&&pts.every(([,r])=>r<=.05);
 const clumpUniforms={clearance:U.clearance,scale:{value:parent.scale.x},base:mat.uniforms.base,edge:mat.uniforms.edge};
 if(points)clumpUniforms.bufferHeight=U.bufferHeight;
 mat=new T.ShaderMaterial({uniforms:clumpUniforms,defines:points?{DOTS:1}:{},vertexShader:`
 uniform float clearance,scale;
 #ifdef DOTS
 attribute float radius;
 uniform float bufferHeight;
 varying float coverage;
 #else
 varying vec2 uv0;
 #endif
 varying float haze;
 void main(){
 #ifdef DOTS
 vec4 p=modelViewMatrix*vec4(position,1.);
 float dist=-p.z;
 if(dist<clearance*.89){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
 float diameter=radius*scale*projectionMatrix[1][1]*bufferHeight/max(.01,dist);
 gl_PointSize=max(1.,diameter);
 coverage=min(1.,diameter*diameter);
 #else
 vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
 float dist=-p.z;
 if(dist<clearance*.89){gl_Position=vec4(2.,2.,2.,1.);return;}
 uv0=position.xy;
 p.xy+=position.xy*length(instanceMatrix[0].xyz)*scale;
 #endif
 haze=dist>1.45?1.-exp(-.052*pow(dist-1.45,1.52)):0.;
 gl_Position=projectionMatrix*p;
 }`,fragmentShader:`
 #ifdef DOTS
 varying float coverage;
 #else
 varying vec2 uv0;
 #endif
 varying float haze;uniform vec3 base,edge;
 void main(){
 #ifdef DOTS
 vec2 uv0=(gl_PointCoord-.5)*vec2(2.,-2.);
 float r=dot(uv0,uv0);if(r>coverage)discard;
 #else
 float r=dot(uv0,uv0);if(r>1.)discard;
 #endif
 vec3 N=vec3(uv0,sqrt(max(0.,1.-r)));
 float l=.5+.5*dot(N,vec3(-.4257223,.8224181,.3773448));
 float s=max(0.,dot(N,vec3(-.2768075,.5733869,.7711064)));
 float s2=s*s,s4=s2*s2,s8=s4*s4;
 float spec=s8*s8*s8*s;
 vec3 col=base*(.22+.83*l*l)+edge*(.57*spec+.27*r*r*r);
 gl_FragColor=vec4(mix(col,vec3(.036,.16,.23),haze),1.);
 }`});
 if(points){
   geo=new T.BufferGeometry();
   const positions=new Float32Array(pts.length*3),radii=new Float32Array(pts.length);
   pts.forEach(([p,r],i)=>{p.toArray(positions,i*3);radii[i]=r});
   geo.setAttribute('position',new T.BufferAttribute(positions,3));
   geo.setAttribute('radius',new T.BufferAttribute(radii,1));
   geo.computeBoundingSphere();geo.boundingSphere.radius+=.05;
   const cloud=new T.Points(geo,mat);
   parent.add(cloud);return cloud;
 }
 geo=new T.PlaneGeometry(2,2);
 }else geo=new T.IcosahedronGeometry(1,detail);
 const obj=new T.InstancedMesh(geo,mat,pts.length);
 const temp=new T.Object3D();
 pts.forEach(([p,s,y=s,z=s],i)=>{temp.position.copy(p);temp.scale.set(s,y,z);temp.updateMatrix();obj.setMatrixAt(i,temp.matrix)});
 parent.add(obj);return obj;
}
function surface(nx,ny,fn){
 const pos=[],uv=[],ix=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
 const a=pos.length/3,b=a+nx+1;
 pos.push(...fn(i/nx,j/ny).toArray());uv.push(i/nx,j/ny);
 if(j<ny&&i<nx)ix.push(a,b,a+1,b,b+1,a+1);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.userData.grid=[nx,ny];g.setIndex(ix);g.computeVertexNormals();return g;
}
function add(parent,g,m){const obj=new T.Mesh(g,m);parent.add(obj);return obj}
export function cell(scene,mobile=false){
 function combine(parent,list,m){let g=mergeGeometries(list);reducedIndex(g,list,mobile);list.forEach(s=>s.dispose());return add(parent,g,m)}
 const tasks=[],targets=[],blocks=[];
 function sample(o,id){o.userData.kind=id;return o}
 function mark(o,id,ctr){o.userData.kind=id;targets.push({o,id,ctr});return o}
 function block(p,r){blocks.push([p,r])}
 const wall=tissue(0x26869f,0x68fafa,'wall');
 const membrane=sample(ball(scene,wall,V(),1,192),'membrane');
 membrane.scale.set(12,9,12);
 membrane.renderOrder=10; // Occlude the distant wall with opaque foreground geometry first.
 const pearls=tissue(0xffdfb8,0xfffce5,'pearl',1,{side:T.FrontSide}),aqua=tissue(0x46bdca,0xc0fff8,'pearl',1,{side:T.FrontSide});
 const nuc=V(-3.65,1.42,.05),R=3.32;
 const shell=mark(ball(scene,tissue(0x644dba,0x94dfff,'nuc',.48,{side:T.FrontSide}),nuc,R,176),0,nuc);
 // Two membranes enclose the perinuclear space.
 sample(ball(scene,tissue(0x4738a4,0xba9fff,'shell',.19,{side:T.FrontSide}),nuc,R-.046,144),'envelope');
 shell.renderOrder=1;block(nuc,R);
 sample(ball(scene,tissue(0x372470,0xb276ff,'matrix'),nuc,3.03,80),'chromatin');
 const hetero=[];
 for(let i=0;i<210;i++){
 let n=unit().multiplyScalar(3.03);
 for(let j=0;j<20;j++){n.addScaledVector(unit(),.115).setLength(3.02);hetero.push([n.clone().add(nuc),.06+.115*rand()])}
 }
 sample(clumps(scene,tissue(0x7942b3,0xe29bff,'pearl'),hetero,1),'chromatin');
 sample(ball(scene,tissue(0xcb5cce,0xffabe4,'matrix'),nuc.clone().add(V(.84,.24,2.29)),.75,48),'nucleolus');
 const rings=[],poreBeads=[],spokes=[],gates=[],transport=[];
 const poreCount=1280;
 for(let i=0;i<poreCount;i++){
 const y=1-2*(i+.5)/poreCount,a=i*2.39996;let normal=V(Math.cos(a)*Math.sqrt(1-y*y),y,Math.sin(a)*Math.sqrt(1-y*y));
 normal.addScaledVector(V(Math.sin(i*81.3),Math.cos(i*35.2),Math.cos(i*11.74)),.032).normalize();
 const p=nuc.clone().addScaledVector(normal,R),rot=new T.Quaternion().setFromUnitVectors(V(0,0,1),normal);
 // Octagonal cytoplasmic and nuclear rings flank a central channel.
 rings.push(new T.TorusGeometry(.065,.012,5,8).applyQuaternion(rot).translate(...p.toArray()));
 for(let j=0;j<8;j++){
   const h=tau*j/8;
   const node=(r,z)=>V(r*Math.cos(h),r*Math.sin(h),z).applyQuaternion(rot).add(p);
   poreBeads.push([node(.057,.016),.021],[node(.057,-.043),.019]);
   spokes.push([node(.035,.009),.012],[node(.076,.022),.011]);
 }
 gates.push([p.clone().addScaledVector(normal,-.012),.034]);
 if(i%19===0)transport.push([p,normal,sample(ball(scene,pearls,p,.021,14),'export'),rand(),i%2]);
 }
 sample(combine(scene,rings,tissue(0x6858cd,0xbda2ff,'solid',1,{side:T.FrontSide})),'pore');
 sample(clumps(scene,tissue(0xb19dea,0xe9f9ff,'pearl'),poreBeads,1),'pore');
 sample(clumps(scene,tissue(0x6960b5,0xcac4ff,'pearl'),spokes),'pore');
 sample(clumps(scene,tissue(0x160f3f,0x5942aa),gates),'pore');
 tasks.push(t=>transport.forEach(([p,n,b,f,inbound])=>{
   const a=(t*.33+f)%1,u=inbound?1-a:a;
   b.position.copy(p).addScaledVector(n,-.13+.58*u);
   b.scale.setScalar(Math.min(1,Math.sin(pi*a)*4));
 }));
 // Each cisterna encloses a lumen between two rippled faces and a rounded edge.
 const ribos=[],smallSubunits=[],buds=[],bridges=[],stacksER=[];
 const tubule=(points,r=.047)=>new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(14,points.length*7),r,9);
 function stack(center,golgi,count,angle){
   const m=golgi?tissue(0xf17e96,0xffddb4,'sheets'):tissue(0x397ec6,0x93f1ff,'sheets');
   const lip=golgi?tissue(0xe98288,0xffc692,'rim',1,{side:T.FrontSide}):tissue(0x497fbf,0x8bcfff,'rim',1,{side:T.FrontSide});
   const sheets=[],lips=[],rows=[],axis=V(0,0,1);
   for(let k=0;k<count;k++){
     const row=k-(count-1)*.5,width=(golgi?1.54:2.31)*(1-.018*row*row+rand()*.07);
     const half=golgi?.042:.036;
     function sheet(u,v,h=0){
       let a=u*tau,x=Math.cos(a)*width*v,z=Math.sin(a)*v*(golgi?.74:1.04);
       let y=row*(golgi?.197:.25)+(golgi?.217:.113)*x*x+.106*Math.sin(3*x+z+row*.43)+.079*Math.sin(z*5+x)+.027*Math.sin(9*x+6*z)+.14*z;
       let p=V(x,y+h,z+.13*Math.cos(x*3+row*.2)).applyAxisAngle(axis,angle).add(center);
       if(!golgi&&p.distanceTo(nuc)<R+.075)p.sub(nuc).setLength(R+.075+h*.4).add(nuc);
       return p;
     }
     rows.push(sheet);
     const edgePts=Array.from({length:128},(_,i)=>sheet(i/128,1));
     for(const side of [-1,1])sheets.push(surface(128,28,(u,v)=>sheet(u,v,side*half)));
     lips.push(new T.TubeGeometry(new T.CatmullRomCurve3(edgePts,true),144,golgi?.063:.043,12,true));
     // Small groups of membrane-bound ribosomes, with the larger subunit
     // closest to the membrane and the smaller subunit facing the cytosol.
     if(!golgi)for(let j=0;j<93;j++){
       const u=rand(),v=.12+.81*Math.sqrt(rand()),side=signed()>0?1:-1;
       const n=sheet(u+.001,v).sub(sheet(u-.001,v)).cross(sheet(u,v+.001).sub(sheet(u,v-.001))).normalize();
       if(n.y*side<0)n.negate();
       const drift=V(.009*signed(),0,.01*signed());
       for(let h=0;h<5;h++){
         const a=u+.004*h,vv=v+.011*Math.sin(h*1.1);
         const p=sheet(a,vv,side*half).addScaledVector(n,.013);
         ribos.push([p,.018+rand()*.004]);
         smallSubunits.push([p.clone().addScaledVector(n,.021).add(drift),.014]);
       }
     }
     for(let i=0;i<16;i++)block(sheet(i/16,.79),.21);
     block(sheet(.3,0),.55);
     if(golgi){
       for(let j=0;j<12;j++)buds.push([sheet(rand(),1.08+rand()*.31),.043+rand()*.067]);
       for(let j=0;j<3;j++){
         const a=(j/3+.12*k)%1,p=sheet(a,1);
         const dir=p.clone().sub(sheet(a,.96)).normalize();
         const bud=sample(ball(scene,tissue(0xf19586,0xffdec4,'glass',.68),p,.081,20),'bud');
         const seed=rand();
         tasks.push(t=>{
           const f=(t*.15+seed)%1;
           bud.position.copy(p).addScaledVector(dir,.019+f*f*.62);
           bud.scale.setScalar(Math.min(1,f*4,(1-f)*6));
         });
       }
     }
   }
   if(!golgi)stacksER.push(rows);
   mark(combine(scene,sheets,m),golgi?3:2,center);mark(combine(scene,lips,lip),golgi?3:2,center);
 }
 stack(V(-4.45,-1.62,3.5),false,7,.29);
 stack(V(-6.48,.21,-2),false,5,-.51);stack(V(-.35,3.91,-2.14),false,5,.65);
 stack(V(3.74,1.68,1.72),true,6,-.39);
 sample(clumps(scene,pearls,ribos,1),'ribosome');
 sample(clumps(scene,tissue(0xebaf9f,0xffefe0,'pearl'),smallSubunits),'ribosome');
 sample(clumps(scene,tissue(0xe47880,0xffefb5,'glass',.69,{side:T.FrontSide}),buds,3),'bud');
 // Join the stacks, their tubular extensions and the outer nuclear membrane.
 for(const rows of stacksER){
   for(let i=0;i<rows.length;i++){
     const angle=i%2?.54:.91;
     if(i){
       const a=rows[i-1](angle,1),b=rows[i](angle,1);
       const m=a.clone().lerp(b,.5).addScaledVector(a.clone().sub(rows[i-1](angle,.92)).normalize(),.14);
       bridges.push(tubule([a,m,b],.043));
     }
     if(i%2===0){
       const a=rows[i](.66,.91);
       const b=a.clone().sub(nuc).setLength(R-.01).add(nuc);
       bridges.push(tubule([a,a.clone().lerp(b,.54).add(V(.13,.02,.1)),b]));
     }
   }
 }
 // Irregular three-way junctions along the peripheral ER.
 function plexus(anchor,waypoints,across){
   let prev;
   for(let j=0;j<waypoints.length;j++){
     const p=V(...waypoints[j]);
     const pair=[-1,1].map(sign=>p.clone().addScaledVector(across,sign*(.31+rand()*.42)).addScaledVector(unit(),.19));
     for(let k=0;k<2;k++){
       const a=prev?prev[k]:anchor,b=pair[k];
       const mid=a.clone().lerp(b,.54).addScaledVector(unit(),.27);
       bridges.push(tubule([a,mid,b],.034+rand()*.018));
     }
     if(j%2===0||j===waypoints.length-1)bridges.push(tubule([pair[0],p,pair[1]],.041));
     prev=pair;
   }
 }
 plexus(stacksER[0][1](.17,1),[[-3.4,-3.3,4],[-1.9,-3.62,3],[.2,-3.84,2],[2,-3.45,1],[3.3,-4.6,-.5],[5,-4.1,-2],[6,-4.9,-3],[7,-3.1,-4]],V(0,.64,.78));
 plexus(stacksER[1][2](.62,1),[[-7,1,-4],[-6,1.3,-5],[-5,.7,-6.2],[-3,1,-7],[-2,2,-6.5],[0,2.4,-6],[2,3.4,-5.7],[4,2.3,-5.4]],V(0,1,0));
 plexus(stacksER[2][4](.16,1),[[1.7,5.1,-2],[3,4.7,-1],[4.4,4.9,.2],[5.7,3.7,1],[6.8,2.5,1.7],[7.3,1.1,2.6],[7.45,.2,3.3],[8,-1,3.2]],V(.49,0,.86));
 plexus(stacksER[0][4](.5,1),[[-7,-1,3.24],[-8,-.4,2],[-8.23,.9,1],[-8.2,1.9,0],[-8.5,2.3,-1],[-8,2.3,-2]],V(.72,.64,0));
 sample(combine(scene,bridges,tissue(0x468dcd,0x9fe5ff,'rim')),'smooth');
 // A translucent cutaway through two nested membranes, with lamellar
 // invaginations joined to the inner boundary membrane by narrow necks.
 const outer=tissue(0xf45424,0xffc073,'shell',.083,{side:T.DoubleSide});
 const boundary=tissue(0xe63c24,0xff984d,'shell',.095,{side:T.DoubleSide});
 const inner=tissue(0x951339,0xec4337,'matrix',1,{side:T.BackSide});
 const folds=tissue(0xe63420,0xff833e,'crista');
 const rims=tissue(0xf56026,0xffbc53,'rim');
 const flecks=tissue(0xf6995e,0xffdf99,'pearl');
 const synthase=tissue(0xffc062,0xfff0a2,'pearl');
 function mito(pos,rot,s=1){
   const group=new T.Group();scene.add(group);group.position.copy(pos);group.rotation.set(...rot);group.scale.setScalar(s);
   const path=x=>V(x,.175*x*x+.06*Math.sin(4*x)-.115,.12*Math.sin(2.8*x));
   const point=(x,y,z)=>path(x).add(V(0,y,z).applyAxisAngle(V(0,0,1),.3*x+.12*Math.cos(x*4)));
   const radius=x=>(.53+.026*Math.sin(5*x))*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(x)/1.61,4)));
   function section(x,a,ratio){
     const r=ratio*radius(x)*(1+.023*Math.sin(5*a+x*8)+.018*Math.cos(7*a-x*3));
     return point(x,r*Math.sin(a),r*Math.cos(a));
   }
   function skin(u,v,ratio=1){return section(1.61*Math.sin(pi*(u-.5)),v*tau,ratio)}
   const skinMesh=mark(add(group,surface(120,64,skin),outer),1,pos);skinMesh.renderOrder=3;
   sample(add(group,surface(96,48,(u,v)=>skin(u,v,.939)),boundary),'boundary').renderOrder=2;
   // The darker central volume gives the cutaway depth while leaving the rims visible.
   sample(add(group,surface(64,32,(u,v)=>skin(u,v,.58)),inner),'matrix');
   const stacks=[],edges=[],particles=[],heads=[];
   for(let i=-9;i<=9;i++){
     const x=i*.154+signed()*.013,phase=rand()*tau;
     const join=phase+pi*(i%2),tilt=signed()*.034;
     function fold(u,v,side=0){
       const a=u*tau;
       const ripple=.032*Math.sin(3*a+phase)+.029*Math.cos(5*a+phase);
       const r=v*(.765+ripple+.04*Math.sin(a+phase));
       const xx=x+r*(.092*Math.sin(2*a+x*3)+.043*Math.cos(4*a+x*2)+tilt*Math.sin(a))+.018*side;
       return section(xx,a,r);
     }
     for(const side of [-1,1])stacks.push(surface(56,6,(u,v)=>fold(u,v,side)));
     const edge=Array.from({length:64},(_,k)=>fold(k/64,1));
     edges.push(new T.TubeGeometry(new T.CatmullRomCurve3(edge,true),72,.021,8,true));
     for(const a of [join,join+1.55]){
       const u=a/tau,base=fold(u,1);
       const tip=section(x,a,.94);
       edges.push(tubule([base,base.clone().lerp(tip,.53).add(V(.014,0,0)),tip],.025));
     }
     // Pairs of catalytic heads along the curved, matrix-facing rim.
     for(let j=0;j<52;j++){
       const u=j/52;
       if(Math.cos(u*tau-join)>.975||Math.cos(u*tau-join-1.55)>.975)continue;
       for(const side of [-1,1])heads.push([fold(u,1.065,side*.85),.012]);
     }
   }
   sample(combine(group,stacks,folds),'crista');
   sample(combine(group,edges,rims),'crista');
   sample(clumps(group,synthase,heads),'synthase');
   for(let i=0;i<980;i++)particles.push([skin(rand(),rand(),.999),.004+.006*rand()]);
   sample(clumps(group,flecks,particles),'surface');
   for(let j=-3;j<=3;j++)block(path(j*.41).multiplyScalar(s).applyQuaternion(group.quaternion).add(pos),.52*s);
   tasks.push(t=>{group.rotation.x=rot[0]+.048*Math.sin(t*.62+pos.z);group.position.y=pos.y+.035*Math.sin(t*.74+pos.x)});
 }
 mito(V(.43,.126,4.35),[.16,-.21,.32],.98);
 mito(V(3.28,-1.59,5.46),[.3,.14,-.59],1.19);
 mito(V(-3.77,2.68,4.54),[.11,-.54,-.48],.81);
 mito(V(4.4,-1.93,-2.3),[.4,.74,.36],1.27);
 mito(V(-1.65,-4.34,-.67),[.1,1.1,.42],1.25);
 mito(V(-6.94,1.8,3.16),[.3,.17,1.3],1);
 mito(V(1.7,-.26,-5.7),[.7,.34,-.76],1.12);
 mito(V(-4.6,-2.4,-6),[.6,.5,-.83],1.18);
 mito(V(.3,4.34,4.6),[.31,-.42,-.45],.91);
 const gold=tissue(0xfaa42a,0xffefa4,'glass',.57,{side:T.FrontSide});
 function droplet(x,y,z,r){
 const p=V(x,y,z),resolution=r>.25?64:36;block(p,r);mark(ball(scene,gold,p,r,resolution),4,p);
 sample(ball(scene,tissue(0xb56319,0xffc338,'matrix',1,{side:T.FrontSide}),p,r*.96,resolution*.75),4);
 }
 droplet(-1.73,.79,4.99,.29);droplet(2.29,.51,5.51,.188);droplet(1.48,-1.95,3.8,.4);
 droplet(-1.96,.29,5.34,.116);droplet(1.69,.55,5.73,.093);
 for(let i=0;i<27;i++){let p=unit().multiplyScalar(5+rand()*4);p.y*=.79;if(p.distanceTo(nuc)>4&&p.distanceTo(V(0,0,6))>3&&!blocks.some(([center,r])=>p.distanceToSquared(center)<(r+.45)**2))droplet(...p.toArray(),.13+rand()*.32)}
 const trackM=tissue(0x27899d,0x8ff7ff,'track'),traffic=tissue(0x3bdadb,0xe2ffff,'glass',.54,{side:T.FrontSide});
 const cargo=tissue(0xe17e68,0xffe6ce,'pearl',1,{side:T.FrontSide}),tubulinA=[],tubulinB=[];
 function track(points,size){
   // Hollow tube with 13 longitudinal protofilaments. The diameter and
   // subunit spacing are both magnified so the lattice can be inspected.
   const curve=new T.CatmullRomCurve3(points.map(a=>V(...a))),length=curve.getLength();
   size*=.68;
   const n=Math.ceil(length/.085),g=new T.TubeGeometry(curve,n,size*.81,39);
   const uv=g.attributes.uv,steps=Math.ceil(length/(size*.4));
   for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*steps);
   mark(add(scene,g,trackM),5,curve.getPointAt(.5));
   for(let k=0;k<steps;k++){
     const x=curve.getPointAt(k/steps),index=Math.round(k*n/steps);
     for(let j=0;j<13;j++){
       const a=tau*j/13;
       const p=x.clone().addScaledVector(g.normals[index],size*.84*Math.cos(a)).addScaledVector(g.binormals[index],size*.84*Math.sin(a));
       (k%2?tubulinA:tubulinB).push([p,size*.205]);
     }
   }
   for(let k=0;k<3;k++){
     const group=new T.Group();scene.add(group);const r=.085+rand()*.082;
     const bubble=sample(ball(group,traffic,V(0,r+.12+size,0),r,32),'vesicle');
     for(let j=0;j<7;j++)sample(ball(group,cargo,unit().multiplyScalar(.53*r).add(bubble.position),r*.21,14),'cargo');
     const joint=V(0,size+.05,0);
     sample(ball(group,pearls,V(0,size+.087,0),.011,12),'motor').scale.y=3.9;
     const legs=[0,1].map(()=>({
       foot:sample(ball(group,pearls,V(0,size,0),.015,12),'motor'),
       link:sample(ball(group,pearls,joint,.006,10),'motor')
     }));
     const normal=V(),tangent=V(),binormal=V(),basis=new T.Matrix4(),vertical=V(0,1,0),delta=V();
     const offset=(k+rand()*.45)/3;
     tasks.push(t=>{
       const u=(offset+t*.43/length)%1,seg=Math.floor(u*n);
       group.position.copy(curve.getPointAt(u));curve.getTangentAt(u,tangent);
       normal.lerpVectors(g.normals[seg],g.normals[seg+1],u*n-seg).normalize();
       binormal.crossVectors(tangent,normal).normalize();normal.crossVectors(binormal,tangent);
       group.quaternion.setFromRotationMatrix(basis.makeBasis(tangent,normal,binormal));
       // Alternating heads: a planted foot travels backwards in the motor frame.
       const step=2*size*.4;
       legs.forEach(({foot,link},j)=>{
         const cycle=(u*length/step+j)%2;
         const lift=cycle<1?0:Math.sin(pi*(cycle-1))**2;
         foot.position.set(step*(cycle<1?.5-cycle:cycle-1.5),size+.009+.027*lift,0);
         delta.subVectors(joint,foot.position);
         link.position.lerpVectors(joint,foot.position,.5);
         link.scale.y=delta.length()/.012;
         link.quaternion.setFromUnitVectors(vertical,delta.normalize());
       });
       group.scale.setScalar(Math.max(.001,Math.min(1,Math.min(u,1-u)*30)));
     });
   }
 }
 track([[-6.3,-4.1,4.4],[-3.1,-1.7,5.25],[-2.15,-.3,5.98],[-1.53,.1,7.27],[-1.36,1.14,9.96]],.064);
 track([[.14,-1,-1],[1.13,-1.26,3.54],[2.5,-.35,5.21],[3.4,.05,6.17],[5.01,2.1,8.35]],.059);
 track([[0,1.4,-1],[.65,2.04,3.81],[2.15,1.66,6.34],[3.35,1.96,9]],.044);
 track([[-9,-3,0],[-4.7,-3.66,3.31],[.6,-2.14,4.86],[2.53,-1.35,6.58],[4.4,-1.41,9.6]],.052);
 track([[1.1,.3,1],[2,1,-1],[5,4,-3],[6,5,-4]],.048);
 track([[-.1,-.8,1],[1,-.98,-3],[1.4,-2.1,-6],[2,-3,-9.6]],.059);
 track([[-.1,-1,.8],[-.91,-2.36,-2.38],[-5.7,-3.9,-4.8],[-8,-4,-5.7]],.055);
 track([[-1,-1.2,2],[-1.8,-3.6,4.6],[-.7,-5.11,7.2],[1,-5.31,9]],.047);
 sample(clumps(scene,aqua,tubulinA),5);
 sample(clumps(scene,tissue(0x298aa6,0x93f1ff,'pearl'),tubulinB),5);
 const stray=[],bubbles=[];
 for(let i=0;i<2300;i++){
 let p=unit().multiplyScalar(11.9*rand()**.333);p.y*=.75;
 if(p.distanceTo(V(0,0,7.4))<1.6||blocks.some(([center,r])=>p.distanceToSquared(center)<(r+.09)**2))continue;
 if(i%11===0)bubbles.push([p,.04+rand()**3*.18]);else stray.push([p,.015+.033*rand()]);
 }
 let drift=clumps(scene,tissue(0x81d0dd,0xe1feff,'glass',.43,{side:T.FrontSide}),bubbles,mobile?2:3);
 let free=clumps(scene,tissue(0xf1baae,0xffdecd,'pearl'),stray,0,false);
 sample(drift,'free');sample(free,'protein');
 tasks.push(t=>{drift.position.set(.085*Math.sin(t*.89),.061*Math.cos(t*1.1),.1*Math.sin(t*.45));free.position.set(.073*Math.cos(t*1.22),.09*Math.sin(t*.91),0)});
 // A thin, branched cortex beneath the plasma membrane. Arcs are short to
 // keep even the interpolated points inside the ellipsoidal cell boundary.
 const threads=[],channels=[],oligomers=[],collars=[];
 const innerAxes=V(11.78,8.78,11.78);
 for(let k=0;k<650;k++){
   const a=unit(),b=unit().multiplyScalar(.5+rand()*.45);
   b.addScaledVector(a,-a.dot(b));
   const points=[];
   for(let j=0;j<8;j++){
     const p=a.clone().addScaledVector(b,j/7).addScaledVector(unit(),.009).normalize().multiply(innerAxes);
     points.push(p);
   }
   threads.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),16,.006+rand()*.009,5));
   if(k%2===0){
     const root=points[4],end=root.clone().divide(innerAxes).addScaledVector(unit(),.29).normalize().multiply(innerAxes);
     threads.push(tubule([root,root.clone().lerp(end,.5).divide(innerAxes).normalize().multiply(innerAxes),end],.009));
   }
 }
 // Tie selected cortical branches back to the cytoplasmic membrane face.
 const anchors=[],links=[];
 const axes=V(12,9,12);
 for(let i=0;i<threads.length;i+=3){
   const strand=threads[i].parameters.path;
   const root=strand.getPointAt(.54);
   const end=root.clone().divide(innerAxes).multiply(axes);
   const mid=root.clone().lerp(end,.58).add(V(.014,-.017,.012));
   links.push(tubule([root,mid,end],.009));
   anchors.push([root,.021],[mid,.018],[end.clone().lerp(root,.09),.033]);
 }
 sample(combine(scene,links,tissue(0xc1865f,0xffdb9c,'rim')),'linker');
 sample(clumps(scene,tissue(0xf5ae63,0xffdf9a,'pearl'),anchors),'linker');
 sample(combine(scene,threads,tissue(0x3ea8a2,0xafffe3)),'cortex');
 for(let i=0;i<3500;i++){
   const n=unit(),p=n.clone().multiply(V(12,9,12));
   const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),n.divide(V(12,9,12)).normalize());
   for(let j=0;j<5;j++){
     const a=tau*j/5;
     oligomers.push([V(.034*Math.cos(a),.034*Math.sin(a),-.027).applyQuaternion(q).add(p),.021]);
     collars.push([V(.041*Math.cos(a+.28),.041*Math.sin(a+.28),-.054).applyQuaternion(q).add(p),.018]);
   }
   channels.push([V(0,0,-.005).applyQuaternion(q).add(p),.012]);
 }
 sample(clumps(scene,tissue(0xb394ed,0xe7d4ff,'pearl'),collars),'channel');
 sample(clumps(scene,tissue(0x6a5ea6,0xb4ffff,'pearl'),oligomers),'channel');
 sample(clumps(scene,tissue(0x16385b,0x258b8b),channels),'channel');
 const dust=new T.BufferGeometry(),pts=[];
 for(let i=0;i<16500;i++){
   const x=signed()*12,y=signed()*9,z=signed()*12;
   if(Math.hypot(x/12,y/9,z/12)<=1.01)pts.push(x,y,z);
 }
 dust.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 scene.add(new T.Points(dust,new T.ShaderMaterial({uniforms:{clock:U.clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
 uniform float clock; varying float br,blur;
 void main(){
 vec3 a=position+.072*sin(position.yzx*123.+clock*vec3(.62,.85,.77));
 vec4 p=modelViewMatrix*vec4(a,1.);
 float d=-p.z;
 if(d<=.35||d>=10.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
 float seed=fract(position.x*73.9);
 blur=1.-smoothstep(.3,2.6,d);
 br=smoothstep(.35,1.35,d)*(1.-smoothstep(3.,10.,d))*(.13+.73*seed*seed);
 gl_PointSize=clamp((5.+seed*10.)/d+blur*16.,1.,44.);
 gl_Position=projectionMatrix*p;
 }`,fragmentShader:`varying float br,blur;
 void main(){vec2 q=gl_PointCoord-.5;float r2=dot(q,q)*4.;if(r2>=1.)discard;gl_FragColor=vec4(.55,.93,1.,br*(1.-.86*blur)*(1.-smoothstep(.04,1.,sqrt(r2))));}`})));
 // Free polysomes. Ribosomes travel along one strand in the same direction.
 // Nascent peptides extend from the large subunits and detach at the end.
 const strands=[],sites=[];
 for(const a of [V(-1.37,.28,5.98),V(1.46,-.27,5.3),V(.23,1.57,5),V(3,-.4,2),V(-1,-1.7,3),V(1.6,2,-2),V(4,1,-4),V(-4,-3,-5),V(1,-2,7.9),V(-6,1,5)]){
   if(blocks.some(([p,r])=>a.distanceTo(p)<r+.41))continue;
   const angle=signed()*.82;
   const curve=new T.CatmullRomCurve3(Array.from({length:10},(_,i)=>
     V((i-4.5)*.085,.06*Math.sin(i*1.12),.071*Math.cos(i*.83)).applyAxisAngle(V(0,0,1),angle).add(a)));
   strands.push(new T.TubeGeometry(curve,48,.007,7));
   sites.push({curve,angle,offset:rand()});
 }
 sample(combine(scene,strands,tissue(0xf993ad,0xffbbdd,'rim')),'mrna');
 const n=sites.length*5;
 function units(count,mat,kind){
   const inst=new T.InstancedMesh(new T.SphereGeometry(1,mobile?7:10,mobile?5:7),mat,count);
   inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
   inst.frustumCulled=false;scene.add(inst);return sample(inst,kind);
 }
 const large=units(n,pearls,'ribosome'),small=units(n,tissue(0xda816a,0xffccb3,'pearl',1,{side:T.FrontSide}),'ribosome');
 const chains=units(n*10,tissue(0x56e0bb,0xb6fff2,'pearl',1,{side:T.FrontSide}),'peptide');
 const pivot=new T.Object3D(),anchor=V(),normal=V();
 function put(mesh,id,pos,r){
   pivot.position.copy(pos);pivot.scale.setScalar(Math.max(.00001,r));pivot.updateMatrix();mesh.setMatrixAt(id,pivot.matrix);
 }
 tasks.push(t=>{
   sites.forEach(({curve,angle,offset},i)=>{
     normal.set(-Math.sin(angle),Math.cos(angle),0);
     for(let j=0;j<5;j++){
       const k=i*5+j,u=(offset+t*.064+j/5)%1,fade=Math.min(1,u*28,(1-u)*30);
       curve.getPointAt(u,anchor);
       put(small,k,anchor.addScaledVector(normal,-.016),.021*fade);
       put(large,k,anchor.addScaledVector(normal,.042),.032*fade);
       anchor.addScaledVector(normal,.031);
       for(let h=0;h<10;h++){
         anchor.addScaledVector(normal,.014);
         anchor.z+=.011*Math.sin(h*1.65+t*2+k);
         anchor.x+=.009*Math.cos(h*1.12+t+k);
         put(chains,10*k+h,anchor,.01*fade*T.MathUtils.clamp(10*u-h,0,1));
       }
     }
   });
   for(const o of [large,small,chains])o.instanceMatrix.needsUpdate=true;
 });
 const background=[];
 for(let i=0;i<65000;i++){
   const p=V(signed()*12,signed()*9,signed()*12);
   if(Math.hypot(p.x/12,p.y/9,p.z/12)<.98&&p.distanceTo(nuc)>R+.12)background.push(p.x,p.y,p.z);
 }
 crowd(scene,U.clock,rand,background);
 // Early endosomes and lysosomes are distinct stages, not direct neighbors
 // in a simulated reaction. The two short loops illustrate separate events.
 const recycling=[];
 const endoShell=tissue(0x10ab89,0x86ffcc,'glass',.34,{side:T.FrontSide});
 const lysoShell=tissue(0xb72d74,0xff9ad6,'glass',.31,{side:T.FrontSide});
 const neck=tissue(0x2bbb97,0x91ffda,'shell',.48,{side:T.FrontSide});
 const endosomes=[],lysosomes=[];
 function compartment(position,r,early,rotation){
   const id=early?'endosome':'lysosome';
   const shell=sample(ball(scene,early?endoShell:lysoShell,position,r,32),id);
   if(early)shell.scale.set(1.13,.87,1);
   shell.rotation.z=rotation;shell.renderOrder=4;
   recycling.push(shell);block(position,r*(early?1.13:1));
   const world=(x,y,z)=>V(x,y,z).multiplyScalar(r).applyAxisAngle(V(0,0,1),rotation).add(position);
   if(early){
     const paths=[
       [world(.36,.44,.68),world(.9,.56,.42),world(1.38,.38,.28),world(1.72,.6,.23),world(1.87,.93,.12)],
       [world(-.5,-.4,.63),world(-1,-.38,.36),world(-1.32,-.64,.27),world(-1.61,-.58,.27)]
     ].map(pts=>new T.CatmullRomCurve3(pts));
     const tubes=sample(combine(scene,paths.map(c=>new T.TubeGeometry(c,24,.144*r,10)),neck),id);
     tubes.renderOrder=3;
     endosomes.push({paths,r,world});
   }else lysosomes.push({r,world});
 }
 compartment(V(-1.05,.68,5.51),.253,true,.28);
 compartment(V(1.76,-.07,5.44),.257,false,0);
 compartment(V(4.2,0,-1),.32,true,1.3);
 compartment(V(-4,-3.9,5),.3,true,-.48);
 compartment(V(3,-3,-4),.37,true,.6);
 compartment(V(-3,-2.8,1),.33,false,0);
 compartment(V(-5,1.2,-4),.35,false,0);
 compartment(V(1,-.38,1),.29,false,0);

 const contents=[],digestion=[];
 for(const {world,r} of endosomes){
   // Luminal cargo remains in the vacuolar domain as membrane cargo recycles.
   for(let j=0;j<14;j++){
     const v=unit().multiplyScalar(.36+.35*rand());
     contents.push([world(v.x,v.y*.78,v.z),r*(.07+.085*rand())]);
   }
 }
 for(const {world,r} of lysosomes){
   for(let j=0;j<24;j++){
     const v=unit().multiplyScalar(.55+.27*rand());
     contents.push([world(v.x,v.y,v.z),r*(.05+.087*rand())]);
   }
   for(let j=0;j<6;j++){
     const v=unit().multiplyScalar(.43);
     digestion.push({p:world(v.x,v.y,v.z),r,phase:rand(),dirs:[unit(),unit(),unit()]});
   }
 }
 sample(clumps(scene,tissue(0xe16e55,0xffda73,'pearl',1,{side:T.FrontSide}),contents,1),'cargo');
 const recycled=units(endosomes.length*2,tissue(0x85e874,0xf9ffaf,'pearl',1,{side:T.FrontSide}),'endosome');
 const fragments=units(digestion.length*4,tissue(0xff9e8d,0xffefb5,'pearl',1,{side:T.FrontSide}),'lysosome');
 const moving=V(),tip=V();
 tasks.push(t=>{
   endosomes.forEach(({paths,r},i)=>paths.forEach((path,j)=>{
     const u=(t*.168+.31*i+.47*j)%1;
     path.getPointAt(Math.min(1,u/.68),moving);
     const f=Math.max(0,(u-.68)/.32);
     if(f>0)moving.addScaledVector(path.getTangentAt(1,tip),r*f*f*1.35);
     put(recycled,i*2+j,moving,r*(.105+.14*Math.min(1,f*4))*Math.min(1,12*u,(1-u)*7));
   }));
   digestion.forEach(({p,r,phase,dirs},i)=>{
     const u=(t*.19+phase)%1,f=T.MathUtils.smoothstep(u,.27,.87);
     put(fragments,4*i,p,r*.215*Math.cbrt(1-f)*Math.min(1,6*u));
     dirs.forEach((dir,k)=>{
       moving.copy(p).addScaledVector(dir,r*.36*f);
       put(fragments,4*i+k+1,moving,r*.127*Math.cbrt(f)*Math.min(1,(1-u)*6));
     });
   });
   recycled.instanceMatrix.needsUpdate=fragments.instanceMatrix.needsUpdate=true;
 });
 // Magnified single-capped 26S proteasomes. Fixed 20S cores share geometry.
 const processors=[
   [-.42,.78,6.12,-.45], [2.4,-2.8,2.1,.42], [-2.7,-2.9,-1.7,1.3],
   [3.7,2.7,-2.3,-1.05],[-4.7,1.4,-4.8,.23],[.5,-1.5,-4.5,2.4]
 ];
 const alpha=[],beta=[],cap=[];
 function lobe(list,x,r,a,w,h){
   list.push(new T.SphereGeometry(1,12,8).scale(w,h,h).translate(x,r*Math.cos(a),r*Math.sin(a)));
 }
 for(let row=0;row<4;row++)for(let j=0;j<7;j++){
   lobe(row===0||row===3?alpha:beta,(row-1.5)*.045,.055,tau*j/7+row*.16,.028,.026);
 }
 for(let j=0;j<6;j++)lobe(cap,-.119,.053,tau*j/6,.036,.03);
 for(let j=0;j<9;j++)lobe(cap,-.152+.012*Math.sin(2*j),.063,.45*j-.25,.033,.026);
 const parts=[alpha,beta,cap].map((list,i)=>{
   const m=mergeGeometries(list);list.forEach(g=>g.dispose());
   return [m,tissue([0x69c5ff,0x775ee0,0x52e0ca][i],0xdaf8ff,'pearl',1,{side:T.FrontSide})];
 });
 const enzymeSites=processors.map(([x,y,z,angle],i)=>{
   const group=new T.Group();scene.add(group);group.position.set(x,y,z);
   group.rotation.set(.47*i,.25*Math.cos(i),angle);
   for(const [geo,mat] of parts)recycling.push(sample(add(group,geo,mat),'proteasome'));
   return group;
 });
 const feed=units(processors.length*22,tissue(0xf18174,0xffddb5,'pearl',1,{side:T.FrontSide}),'protein');
 const tags=units(processors.length*4,tissue(0xffc42d,0xfffaca,'pearl',1,{side:T.FrontSide}),'protein');
 const products=units(processors.length*12,tissue(0xf18174,0xffddb5,'pearl',1,{side:T.FrontSide}),'protein');
 tasks.push(t=>{
   enzymeSites.forEach((g,i)=>{
     const u=(.14+t*.105+i*.31)%1;
     const bead=(mesh,index,x,y,z,r)=>{
       moving.set(x,y,z).applyQuaternion(g.quaternion).add(g.position);
       put(mesh,index,moving,r);
     };
     // Strip the reusable ubiquitin tag before threading the unfolded chain.
     const approach=T.MathUtils.smoothstep(u,0,.2),released=T.MathUtils.smoothstep(u,.2,.48);
     const start=-.27+.102*approach;
     for(let j=0;j<4;j++){
       bead(tags,4*i+j,start-.035-j*.018+.048*released,.045+j*.027+.13*released,.026*Math.cos(j),.02*Math.min(1,20*u,1-released));
     }
     for(let j=0;j<22;j++){
       const d=j-(u-.2)*36;
       const coil=T.MathUtils.smoothstep(d,1,7);
       const x=start-.016*Math.min(j,Math.max(0,d))+.014*Math.max(0,-d);
       bead(feed,22*i+j,x,.049*coil*Math.sin(d*.79),.048*coil*Math.cos(d*.79),.014*Math.min(1,20*u,Math.max(0,-x*22)));
     }
     for(let j=0;j<12;j++){
       const part=Math.floor(j/3),f=T.MathUtils.clamp((u-.39-part*.125)/.222,0,1);
       bead(products,12*i+j,.072+.145*f+.02*(j%3),f*.051*(part-1.5),.016*Math.sin(j),.013*Math.min(1,f*7,(1-f)*6));
     }
   });
   feed.instanceMatrix.needsUpdate=tags.instanceMatrix.needsUpdate=products.instanceMatrix.needsUpdate=true;
 });
 return {membrane,recycling,detail:detailManager(scene,mobile,U.clearance),targets,blocks,dust:dust.attributes.position,clouds:[drift,free],update:t=>{U.clock.value=t;tasks.forEach(f=>f(t))}};
}

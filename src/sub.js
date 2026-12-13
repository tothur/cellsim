import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {V,tau,pi,U} from './bio.js';

export function submarine(scene,mobile=false){
 const boat=new T.Group();scene.add(boat);
 // Local bow is +X. Curved enamel body with raised seams and brass instruments.
 const enamel=(color,shine=45,specular=0x6a6865)=>new T.MeshPhongMaterial({color,shininess:shine,specular});
 const flat=color=>new T.MeshBasicMaterial({color});
 const yellow=enamel(0xffbf02,52,0xa18b56),lemon=enamel(0xffda19),trim=enamel(0xba6005),
 navy=enamel(0x102038,32,0x444c57),rubber=enamel(0x090f17,18,0x262b34),metal=enamel(0x8194a1,85,0xb4e3fa),
 brass=enamel(0xe38a21,85,0xffcf56),red=enamel(0xed2d15),glass=enamel(0x02385c,70,0x99efff);
 // Broad reflections in the enamel and curved glass, with narrow strip highlights.
 for(const surface of [yellow,lemon,brass,metal,glass,red]){
   const window=surface===glass;
   surface.customProgramCacheKey=()=>window?'window':'enamel';
   surface.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',       `vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       float softbox=smoothstep(.43,.58,reflected.y)*(1.-smoothstep(.72,.80,reflected.y));
       float line=exp(-pow(abs(reflected.y-.37)*65.,2.));
       float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
       outgoingLight+=vec3(.69,.90,1.)*(softbox*.20+line*.18+rim*.27)*${window?'1.45':'.52'};
       ${window?'outgoingLight+=vec3(.008,.21,.33)*pow(max(0.,-reflected.y),2.);':''}
       #include <opaque_fragment>`);
   };
 }
 const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
 function part(g,m,p,axis=Y,parent=boat){const o=new T.Mesh(g,m);o.position.copy(p);o.quaternion.setFromUnitVectors(Y,axis);parent.add(o);return o}
 function oval(p,x,y,z,m,parent){
 const r=Math.max(x,y,z),segments=r<.006?12:mobile?(r<.04?20:36):64;
 const o=part(new T.SphereGeometry(1,segments,Math.round(segments*.625)),m,p,Y,parent);o.scale.set(x,y,z);return o}
 function rod(p,r,h,m,a=Y,rTop=r){return part(new T.CylinderGeometry(rTop,r,h,r<.01?16:mobile?40:80),m,p,a)}
 function hoop(p,r,b,m,a){let o=part(new T.TorusGeometry(r,b,mobile?8:16,mobile?(r<.06?32:56):96),m,p);o.quaternion.setFromUnitVectors(Z,a);return o}
 const profile=[[-.398,0],[-.394,.048],[-.36,.066],[-.301,.097],[-.234,.137],[-.16,.155],[-.06,.16],[.09,.16],[.194,.153],[.261,.135],[.313,.103],[.35,.052],[.36,0]];
 let curve=new T.SplineCurve(profile.map(([x,r])=>new T.Vector2(r,x)));
 part(new T.LatheGeometry(curve.getPoints(mobile?88:172),mobile?88:160),yellow,V(),X);
 for(const [x,r] of [[-.3,.098],[-.217,.143],[.225,.147]])hoop(V(x,0,0),r,.0033,trim,X);
 hoop(V(-.305,0,0),.096,.008,navy,X);
 hoop(V(-.35,0,0),.071,.004,lemon,X);
 for(const sign of [-1,1]){
 for(const x of [-.136,.008,.152]){
 const p=V(x,.008,.154*sign),axis=V(0,0,sign);
 const off=n=>p.clone().addScaledVector(axis,n);
 rod(p,.058,.031,navy,axis);
 hoop(off(.013),.049,.008,brass,axis);
 hoop(off(.009),.057,.0015,metal,axis);
 hoop(off(.017),.043,.0016,lemon,axis);
 hoop(off(.014),.042,.004,rubber,axis);
 oval(off(.014),.041,.041,.013,glass);
 oval(off(.025).add(V(-.009,.017,0)),.012,.002,.001,flat(0xb6f8ff));
 oval(off(.026).add(V(-.024,.01,0)),.0025,.0025,.001,flat(0xc9f9ff));
 for(let j=0;j<8;j++)oval(off(.021).add(V(Math.cos(j*pi/4)*.05,Math.sin(j*pi/4)*.05,0)),.003,.003,.0024,metal);
 }
 // Brass grab rail and stanchions above the portholes.
 rod(V(.01,.106,.145*sign),.0035,.367,brass,X);
 for(const x of [-.173,-.065,.077,.193]){
   rod(V(x,.106,.126*sign),.003,.039,metal,Z);
   oval(V(x,.106,.145*sign),.005,.005,.005,brass);
   oval(V(x,.106,.112*sign),.007,.007,.007,navy);
 }
 for(let i=0;i<13;i++){
   const x=-.157+i*.027;
   const r=.161-.004*(x/.186)**4;
   oval(V(x,-.084,sign*Math.sqrt(r*r-.084**2)),.0024,.0024,.0024,trim);
 }
 const fin=oval(V(-.331,-.012,sign*.107),.073,.012,.114,yellow);fin.rotation.y=-sign*.31;
 oval(V(-.362,-.012,sign*.196),.046,.0123,.022,red).rotation.y=-sign*.31;
 for(let j=0;j<5;j++)rod(V(-.225-.012*j,.005,sign*(.144-.0068*j)),.0037,.05,navy);
 }
 for(const x of [-.211,.222]){
   for(let i=0;i<24;i++){
     const a=i*tau/24;
     oval(V(x,.146*Math.sin(a),.146*Math.cos(a)),.0026,.0026,.0026,brass);
   }
 }
 // Belly keel and a pair of flanged access covers.
 oval(V(.014,-.148,0),.186,.026,.057,navy);
 for(const x of [-.092,.109]){
   rod(V(x,-.169,0),.029,.009,brass);
   rod(V(x,-.174,0),.023,.004,metal);
 }
 const rudder=oval(V(-.342,.038,0),.054,.162,.014,yellow);rudder.rotation.z=.24;
 oval(V(-.372,.174,0),.035,.028,.014,red);
 rod(V(-.414,0,0),.022,.071,navy,X);
 const prop=new T.Group();boat.add(prop);prop.position.x=-.447;
 for(let i=0;i<4;i++){const blade=new T.Group();prop.add(blade);blade.rotation.x=i*pi*.5;
 let o=oval(V(0,.067,.012),.009,.058,.029,brass,blade);o.rotation.y=.49;o.rotation.x=.32}
 oval(V(-.451,0,0),.038,.029,.029,brass);
 hoop(V(-.439,0,0),.131,.007,navy,X);
 hoop(V(-.445,0,0),.131,.002,brass,X);
 for(let j=0;j<4;j++){
   const a=tau*j/4+.785;
   const start=V(-.357,.062*Math.sin(a),.062*Math.cos(a));
   const end=V(-.437,.131*Math.sin(a),.131*Math.cos(a));
   rod(start.clone().lerp(end,.5),.0042,start.distanceTo(end),metal,end.clone().sub(start).normalize());
 }
 rod(V(-.489,0,0),.012,.009,metal,X);
 // Conning tower, wraparound viewing window, periscope and navigation lamp.
 for(const [y,r,h,m] of [[.147,.107,.041,trim],[.176,.1,.07,yellow],[.207,.105,.012,navy],[.23,.093,.041,glass],[.252,.103,.015,navy],[.261,.105,.017,lemon]]){
 const part=rod(V(-.038,y,0),r,h,m);part.scale.z=.75;
 }
 oval(V(-.038,.27,0),.102,.021,.078,yellow);
 for(let i=0;i<6;i++)rod(V(-.038+.094*Math.cos(i*pi/3),.23,.07*Math.sin(i*pi/3)),.005,.047,yellow);
 for(const y of [.196,.267])hoop(V(-.038,y,0),.1,.0026,brass,Y).scale.y=.75;
 for(let j=0;j<14;j++){
   const a=tau*j/14;
   oval(V(-.038+.101*Math.cos(a),.179,.075*Math.sin(a)),.0024,.0024,.0024,brass);
 }
 rod(V(-.008,.295,0),.032,.024,navy);rod(V(-.008,.336,0),.018,.075,yellow);
 rod(V(-.008,.32,0),.019,.011,red);
 oval(V(-.008,.373,0),.018,.018,.018,yellow);
 rod(V(.021,.373,0),.018,.062,yellow,X,.025);rod(V(.052,.373,0),.027,.018,navy,X);
 hoop(V(.061,.373,0),.022,.003,brass,X);
 oval(V(.062,.373,0),.007,.018,.018,glass);
 hoop(V(-.008,.307,0),.02,.0024,metal,Y);
 rod(V(-.195,.191,0),.005,.127,metal);rod(V(-.195,.155,0),.014,.031,navy);
 const beacon=oval(V(-.195,.256,0),.014,.024,.014,flat(0xff4331));
 let lights=[];
 function glow(o,c,size){
 let ctx=document.createElement('canvas').getContext('2d');ctx.canvas.width=ctx.canvas.height=96;
 const grad=ctx.createRadialGradient(48,48,0,48,48,48);grad.addColorStop(0,'white');grad.addColorStop(.18,'#ffffff77');grad.addColorStop(.5,'#ffffff25');grad.addColorStop(1,'#ffffff00');ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
 const obj=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(ctx.canvas),color:c,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));boat.add(obj);obj.scale.setScalar(size);obj.position.copy(o);return obj;
 }
 const blink=glow(beacon.position,0xff3d11,.126);blink.material.depthTest=false;
 for(const s of [-1,1]){
 let p=V(.295,-.032,s*.102);
 rod(p,.042,.08,navy,X);hoop(p.clone().addScaledVector(X,.04),.038,.005,brass,X);
 const lens=p.clone().addScaledVector(X,.044);
 const flare=glow(lens.clone().addScaledVector(X,.01),0xffeea2,.32);
 flare.userData.side=s;
 lights.push(oval(lens,.01,.034,.034,flat(0xfffbe0)),flare);
 const cone=part(new T.CylinderGeometry(.42,.033,2.4,40,1,true),new T.ShaderMaterial({
 transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying float fall;varying vec2 v;void main(){v=uv;fall=abs(dot(normalize(normalMatrix*normal),normalize((modelViewMatrix*vec4(position,1.)).xyz)));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying float fall;varying vec2 v;void main(){gl_FragColor=vec4(1.,.94,.69,.32*pow(1.-v.y,2.4)*fall);}`}),lens.clone().addScaledVector(X,1.2),X);
 lights.push(cone);
 }
 // Laser aperture
 rod(V(.311,.068,0),.027,.105,navy,X);hoop(V(.364,.068,0),.022,.005,metal,X);
 oval(V(.366,.068,0),.008,.016,.016,flat(0x32ffaf));
 // Batch static parts of the same finish. Moving parts and lamps stay independent.
 const groups=new Map();
 for(const mesh of boat.children){
   if(!mesh.isMesh||mesh.material.transparent||lights.includes(mesh))continue;
   if(!groups.has(mesh.material))groups.set(mesh.material,[]);
   groups.get(mesh.material).push(mesh);
 }
 for(const [mat,items] of groups){
   if(items.length===1)continue;
   const merged=mergeGeometries(items.map(o=>{o.updateMatrix();return o.geometry.applyMatrix4(o.matrix)}));
   if(!merged)continue;
   for(const o of items){boat.remove(o);o.geometry.dispose()}
   part(merged,mat,V());
 }
 boat.traverse(o=>{
   if(o.isMesh&&!o.material.transparent){
     o.userData.vehicle=true;
     o.userData.kind=o.material===glass?'glass':[metal,brass,navy,rubber].includes(o.material)?'metal':'hull';
   }
 });
 const laser=part(new T.CylinderGeometry(.0025,.0017,1,10),flat(0x66ffcf),V());
 const dot=glow(V(),0x47ffbf,.19);
 const sky=new T.HemisphereLight(0xfff9ec,0x5779a2,1.51);scene.add(sky);
 function sunlight(c,strength,p){let l=new T.DirectionalLight(c,strength);l.position.copy(p);boat.add(l,l.target)}
 sunlight(0xffedd4,2.04,V(-.43,1,1));sunlight(0xbdefff,2.48,V(.7,.47,-1));
 sunlight(0xffcd86,.66,V(-.5,-.35,.65));
 return {boat,prop,spin:2,update(t,dt,speed,hit){
 this.spin=2+speed*23;
 prop.rotation.x+=dt*this.spin;
 blink.material.opacity=.35+.64*Math.max(0,Math.sin(t*5));
 lights.forEach(m=>{
   m.visible=!!U.lamp.value;
   if(m.isSprite)m.material.depthTest=m.userData.side!==1 || Math.abs(speed)>.55;
 });
 U.torch.value.copy(boat.localToWorld(V(.335,0,0)));U.aim.value.copy(X).applyQuaternion(boat.quaternion);
 laser.visible=dot.visible=!!hit;
 if(hit){
 const start=V(.37,.068,0),end=boat.worldToLocal(hit.clone());dot.position.copy(end);
 laser.position.lerpVectors(start,end,.5);laser.scale.y=end.distanceTo(start);laser.quaternion.setFromUnitVectors(Y,end.sub(start).normalize());
 }
 }};
}

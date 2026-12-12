import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const entries=[
 ['Bilayer','Lipid kettősréteg','Water-facing heads surround two layers of inward-pointing hydrocarbon tails.','A víz felé forduló poláris fejek között a szénhidrogénláncok egymás felé néznek.','#64e5ea'],
 ['Cholesterol','Koleszterin','The hydroxyl group sits near the heads. The rigid rings fit between the tails and influence membrane fluidity.','A hidroxilcsoport a fejek közelében helyezkedik el. A láncok közé ékelődő merev gyűrűk befolyásolják a membrán folyékonyságát.','#ffcd46'],
 ['Ion channel','Ioncsatorna','Ions pass through a selective pore down their electrochemical gradient. The animation shows one direction of net flow.','Az ionok a szelektív póruson át az elektrokémiai gradiensük mentén mozognak. Az animáció a nettó áramlás egyik lehetséges irányát mutatja.','#c5a0ff'],
 ['Glycoprotein','Glikoprotein','Branched sugar chains on the extracellular side help cells recognize one another.','A sejten kívüli oldalon lévő elágazó szénhidrátláncok segítik a sejtek egymás közötti felismerését.','#ff9381'],
 ['Actin cortex','Aktinkéreg','Linker proteins couple the membrane to the actin network underneath it.','Kapcsolófehérjék rögzítik a sejthártyát az alatta húzódó aktinhálózathoz.','#94ee9c']
];

export function membraneView(renderer,canvas){
 const scene=new T.Scene(),group=new T.Group();
 scene.background=new T.Color(0x062137);scene.fog=new T.FogExp2(0x062137,.033);
 scene.add(group);
 const camera=new T.OrthographicCamera(-8,8,5,-5,.1,60);
 camera.position.set(0,0,15);
 const v=(...args)=>new T.Vector3(...args),pi=Math.PI;
 let seed=68;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const ball=new T.SphereGeometry(1,16,12),rod=new T.CylinderGeometry(1,1,1,8);
 const buckets=new Map(),tmp=new T.Object3D(),Y=v(0,1,0);
 function add(id,geo,color){
   const key=id+'-'+geo.id;
   if(!buckets.has(key))buckets.set(key,{id,geo,items:[]});
   tmp.updateMatrix();
   buckets.get(key).items.push([tmp.matrix.clone(),new T.Color(color)]);
 }
 function bead(id,p,r,c,sy=1,sz=1){
   tmp.position.copy(p);tmp.scale.set(r,r*sy,r*sz);tmp.rotation.set(0,0,0);add(id,ball,c);
 }
 function bond(id,a,b,r,c){
   tmp.position.lerpVectors(a,b,.5);tmp.scale.set(r,a.distanceTo(b)+.01,r);
   tmp.quaternion.setFromUnitVectors(Y,b.clone().sub(a).normalize());add(id,rod,c);
 }
 const bend=(x,z)=>.16*Math.sin(.82*x+.38*z)+.045*Math.sin(x*2.35-z);
 const proteins=[[-4.45,.52,.62,3],[.08,1.27,1.15,2],[4.12,-.32,.68,3],[6.67,1.08,.46,4],[-7.38,.2,.96,2],[-2.63,-1.62,.49,4],[2.25,-2.14,.91,2]];
 for(let j=0;j<10;j++)for(let i=-21;i<=21;i++){
   const x=(i+.5*(j%2))*.49+.038*random(),z=1.85-j*.426+.037*random();
   if(proteins.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+.13))continue;
   for(const side of [-1,1]){
     const h=bend(x,z),p=v(x+.025*random(),h+side*(1.39+.068*random()),z);
     const chol=(random()<.137||j===0&&i===5&&side===1);
     if(chol){
       // Stylized sterol: polar end, fused ring system and short hydrocarbon tail.
       const at=d=>v(x+d*.115,h+side*(1.29-d),z);
       bead(1,at(0),.128,0xffed91);bond(1,at(0),at(.83),.086,0xffb519);
       for(let r=0;r<4;r++)bead(1,at(.2+r*.172),.151,0xffb11e,.87,.65);
       bond(1,at(.78),at(1.05),.058,0xf6a416);bond(1,at(1.05),at(1.23).add(v(-.117,0,0)),.053,0xffbf32);
       continue;
     }
     const color=side>0?[0x2bbfc4,0x33d0cc,0x58e0d1]:[0x379ccc,0x3bb7cf,0x45cddb];
     bead(0,p,.238,color[Math.floor(3*random())],.96,.98);
     const tilt=(random()-.5)*.11;
     for(const chain of [-1,1]){
       let last=p;
       const kink=chain===1&&random()<.72;
       for(let k=0;k<4;k++){
         const dx=chain*.103+tilt*k*.28+(kink&&k>1?.096:0);
         const next=v(x+dx,h+side*(1.115-k*.337),z+.04*Math.sin(k*2+j));
         bond(0,last,next,.066,k===0?0xd39b69:chain<0?0xda865b:0xecaa72);
         bead(0,next,.067,k===3?0xcb7051:0xefad72);
         last=next;
       }
     }
   }
 }
 const ions=[];
 for(const [x,z,r,id] of proteins){
   const p=(a,b,c)=>v(x+a,bend(x,z)+b,z+c);
   if(id===2){
     const lobes=[];
     for(let j=0;j<6;j++){
       // Cut away the two near lobes of the central channel to expose the pore.
       if(x===.08&&(j===2||j===3))continue;
       const pts=[];
       for(let k=0;k<=22;k++){
         const t=k/22,y=-2+4*t,a=j*pi/3+.57*(t-.5)-pi/3;
         const radius=r*(.53+.22*y*y/4);
         pts.push(p(radius*Math.cos(a),y,radius*Math.sin(a)));
       }
       lobes.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts),28,.26*r,12));
       for(const k of [0,22])bead(2,pts[k],r*.262,0x966fec);
     }
     const o=new T.Mesh(mergeGeometries(lobes),new T.MeshPhongMaterial({color:0x8150d6,shininess:38,specular:0x9974ff}));
     o.userData.part=2;group.add(o);lobes.forEach(g=>g.dispose());
     for(let i=0;i<5;i++){
       const ion=new T.Mesh(ball,new T.MeshPhongMaterial({color:0x95f6ff,emissive:0x369ac6}));
       ion.userData.part=2;group.add(ion);ions.push([ion,p,i/5]);
     }
   }else if(id===3){
     for(let j=0;j<5;j++){
       const a=j*2*pi/5;
       const start=p(.28*Math.cos(a),-1.6,.28*Math.sin(a)),end=p(.32*Math.cos(a+.6),1.6,.32*Math.sin(a+.6));
       bond(3,start,end,.177,0xdc635a);
       bead(3,start,.215,0xff9575,1.25);bead(3,end,.28,0xee6552,1.58);
     }
     function branch(start,angle,depth){
       const end=start.clone().add(v(.4*Math.sin(angle),.39*Math.cos(angle),.29*(random()-.5)));
       bond(3,start,end,.045,0xffbf8a);
       bead(3,end,.117,depth?0xff9063:0xffdd94);
       if(depth){branch(end,angle-.5,depth-1);branch(end,angle+.53,depth-1)}
     }
     branch(p(0,1.82,0),.04,3);
   }else{
     bead(4,p(0,-1.34,0),.35,0x78b278,1.65);
     const anchor=v(x,-2.59+.12*Math.cos(x),.08-.13*x);
     bond(4,p(0,-1.5,0),anchor,.09,0xbfe880);
     bead(4,anchor,.21,0xc0e777);
   }
 }
 for(const [x,z] of [[-4.45,.52],[4.12,-.32],[-2.8,.52],[2.5,-.32]]){
   const start=v(x,-1.56+bend(x,z),z),end=v(x+.18,-2.59+.12*Math.cos(x+.18),.08-.13*(x+.18));
   bond(4,start,end,.082,0xafdc83);bead(4,start,.22,0x86c381);bead(4,end,.22,0xc0e777);
 }
 for(let i=-60;i<=60;i++)for(const side of [-1,1]){
   const x=i*.166;
   bead(4,v(x,-2.59+.12*Math.cos(x)+side*.129*Math.sin(.41*i),.08-.13*x+side*.13*Math.cos(.41*i)),.157,side>0?0x4ca574:0x89d78c);
 }
 for(const {id,geo,items} of buckets.values()){
   const mesh=new T.InstancedMesh(geo,new T.MeshPhongMaterial({shininess:48,specular:0x779799}),items.length);
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
   mesh.userData.part=id;group.add(mesh);
 }
 scene.add(new T.HemisphereLight(0xebfaff,0x80a4c9,1.42));
 for(const [x,y,z,c,strength] of [[-4,7,5,0xfff6df,2.1],[4,2,-3,0x68edff,3.2]]){
   const light=new T.DirectionalLight(c,strength);light.position.set(x,y,z);scene.add(light);
 }
 const menu=document.getElementById('parts'),info=document.getElementById('partInfo');
 let chosen=0,lang=0,zoom=1;
 const buttons=entries.map((item,i)=>{
   const b=document.createElement('button');b.style.setProperty('--swatch',item[4]);
   b.onclick=()=>choose(i);menu.append(b);return b;
 });
 function choose(i){
   chosen=i;
   for(const mesh of group.children){
     if(mesh.isInstancedMesh||mesh.geometry!==ball){
       mesh.material.emissive.set(entries[i][4]).multiplyScalar(mesh.userData.part===i?.058:0);
     }
   }
   buttons.forEach((b,j)=>{b.textContent=entries[j][lang];b.setAttribute('aria-pressed',String(i===j))});
   info.textContent=entries[i][lang+2];
 }
 group.rotation.order='YXZ';group.rotation.set(.19,-.135,-.045);
 return {
   language(hu){lang=+hu;choose(chosen)},
   rotate(dx,dy){group.rotation.y+=dx*.006;group.rotation.x=T.MathUtils.clamp(group.rotation.x+dy*.006,-1.46,1.46)},
   zoom(delta){zoom=T.MathUtils.clamp(zoom*Math.exp(-delta),.72,2.1)},
   select(x,y){
     const ray=new T.Raycaster();
     ray.setFromCamera({x:x/canvas.clientWidth*2-1,y:1-y/canvas.clientHeight*2},camera);
     const hit=ray.intersectObjects(group.children,false)[0];
     if(hit)choose(hit.object.userData.part);
   },
   draw(t){
     const aspect=canvas.clientWidth/canvas.clientHeight;
     const h=(aspect<.9?6.45:5.25)/zoom;
     camera.left=-h*aspect;camera.right=h*aspect;camera.top=h;camera.bottom=-h;camera.updateProjectionMatrix();
     for(const [ion,p,phase] of ions){
       const u=(t*.22+phase)%1;
       ion.position.copy(p(.065*Math.sin(t+phase*18),3.47-6.94*u,0));
       ion.scale.setScalar(.115*Math.min(1,u*10,(1-u)*10));
     }
     renderer.render(scene,camera);
   }
 };
}

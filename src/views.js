import {Euler} from 'three';
import {V,pi,U} from './bio.js';

export function views(camera,boat,button,notice,hu=false){
 const offset=V(),rotation=new Euler(0,0,0,'YXZ');
 function describe(announce=false){
   const i=index;
   const labels=hu?['Követőnézet','Oldalnézet','Felülnézet','Belső nézet','Szabad kameramozgás']:['Chase','Side','Overhead','Pilot','Orbit'];
   const name=labels[i];
   button.title=hu?name+' · Nézetváltás (C) · Forgatás a jobb egérgombbal':name+' view · C to cycle · right-drag to orbit';
   button.setAttribute('aria-label',button.title);
   button.querySelector('b').textContent=name;
   if(announce)notice(hu?name+(i===4?' · Vissza a C gombbal':''):name+' view'+(i===4?' · C to return':''),1.6);
 }
 function zoom(amount){
   if(index===0&&amount<0)orbit(0,0);
   camera.zoom=Math.max(.78,Math.min(innerWidth<innerHeight?1.55:2.35,camera.zoom*Math.exp(-amount)));
   camera.updateProjectionMatrix();
 }
 function resetZoom(){camera.zoom=1;camera.updateProjectionMatrix()}
 let index=0,azimuth=0,elevation=0;
 function set(i,announce=true){
   if(i!==4)resetZoom();
   index=i;
   describe(announce);
 }
 function localize(isHU){hu=isHU;describe()}
 function orbit(dx,dy){
   if(index!==4){
     azimuth=index===1?pi/2:0;
     elevation=index===2?1.43:.22;
     set(4);
   }
   azimuth-=dx*.007;
   elevation=Math.max(-1.54,Math.min(1.54,elevation+dy*.007));
 }
 function place(pilot,origin,forward){
   U.clearance.value=index===3?.025:1.55;
   if(index===0||index===3){
     camera.position.copy(origin);
     if(index===0)camera.position.addScaledVector(forward,-1.45);
     camera.quaternion.copy(pilot);
   }else{
     // Orbit in the pilot's reference frame so looking around never steers.
     const a=index===1?pi/2:index===2?0:azimuth;
     const e=index===1?.18:index===2?1.46:elevation;
     camera.quaternion.copy(pilot).multiply(q.setFromEuler(rotation.set(-e,a,0,'YXZ')));
     offset.set(0,0,1.58).applyQuaternion(camera.quaternion);
     camera.position.copy(boat.position).add(offset);
   }
   camera.updateMatrixWorld();
 }
 const q=camera.quaternion.clone();
 function cycle(){set(index===4?0:(index+1)%4)}
 button.onclick=cycle;
 set(0,false);
 return {localize,cycle,set,place,orbit,zoom,resetZoom,get forwardView(){return index===0||index===3},get index(){return index}};
}

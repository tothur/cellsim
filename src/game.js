import {touchControls} from './touch.js';
import * as T from 'three';
import {picker,expandSamples} from './scanner.js';
import {membraneView} from './membrane.js';
import {views} from './views.js';
import {cytosolFlow} from './flow.js';
import {cell,U,V,pi} from './bio.js';
import {submarine} from './sub.js';
import {magyarMintak,iranyitas,helpHU} from './hu.js';
import {initialLanguage,localize} from './language.js';
let hu=initialLanguage()==='hu';
localize(hu?'hu':'en');
const fixed=n=>hu?n.toFixed(2).replace('.',','):n.toFixed(2);
const $=id=>document.getElementById(id);
const canvas=$('world'),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.015,40);
scene.background=new T.Color(0x07233a);
const bio=cell(scene),sub=submarine(scene);
const view=views(camera,sub.boat,$('camera'),say,hu),flow=cytosolFlow(scene,sub);
// Retain the high pixel ceiling while allowing constrained devices to recover frame rate.
let renderScale=1,frames=0,frameSeconds=0;
function size(){
 camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?79:60;
 camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(Math.max(1.5,devicePixelRatio),2.5,Math.sqrt(8294400/(innerWidth*innerHeight)))*renderScale);
 renderer.setSize(innerWidth,innerHeight,false);
}
size();addEventListener('resize',size);
const english=[
 ['Nucleus','DNA & RNA','785 and 1094 cm⁻¹ · Pyrimidine rings and phosphate groups. These bands overlap in DNA and RNA.','Eightfold-symmetric pore complexes regulate traffic across the two membranes of the nuclear envelope.',[[785,1],[1094,.79],[1003,.36],[1340,.43],[1445,.39],[1575,.54],[1655,.43]]],
 ['Mitochondrion','Membrane lipids & proteins','1445 and 1655 cm⁻¹ · CH₂ bending and overlapping amide I and C=C vibrations. Phenylalanine contributes near 1003 cm⁻¹.','Cristae are folds of the inner membrane. Look for rows of ATP synthase along their curved edges.',[[720,.31],[785,.11],[1003,.55],[1090,.32],[1267,.47],[1307,.49],[1445,1],[1655,.82],[1742,.26]]],
 ['Rough ER','RNA & proteins','785 and 1003 cm⁻¹ · Nucleic acids and phenylalanine in proteins are consistent with ribosomes.','Ribosomes bind to the cytosolic face of the rough ER. Its sheets connect to ER tubules and the outer nuclear membrane.',[[720,.32],[785,.73],[1003,.91],[1094,.58],[1340,.49],[1445,.83],[1655,.87]]],
 ['Golgi apparatus','Choline phospholipids','720 and 1445 cm⁻¹ · Choline and CH₂ bands suggest lipids such as phosphatidylcholine.','The Golgi modifies and sorts proteins and lipids into transport carriers.',[[720,.96],[1003,.34],[1088,.62],[1267,.51],[1307,.48],[1445,.93],[1655,.61],[1742,.37]]],
 ['Lipid droplet','Esterified lipids','1445 and 1742 cm⁻¹ · CH₂ and ester carbonyl bands are consistent with triacylglycerols or cholesteryl esters.','A phospholipid monolayer surrounds a core of neutral lipids.',[[720,.13],[1088,.34],[1267,.66],[1307,.61],[1445,1],[1655,.57],[1742,.76]]],
 ['Microtubule','Protein · phenylalanine','1003 and 1655 cm⁻¹ · Phenylalanine and amide I support a protein-rich sample. These bands alone cannot identify tubulin.','Motor proteins carry vesicles along microtubules. Each tube here has 13 parallel protofilaments of tubulin.',[[853,.39],[1003,1],[1240,.43],[1445,.71],[1606,.36],[1655,.82]]]
];
expandSamples(english);
// Each edition owns its text, including the named substructures. Peak data is shared.
const hungarian=[];
for(const [id,sample] of Object.entries(english))hungarian[id]=sample.slice();
magyarMintak(hungarian);
let samples=hu?hungarian:english;
const pick=picker(scene,camera,sub.boat),projected=V();
let layers=[],layer=0;
const surveyParent={envelope:0,boundary:1,synthase:1,pore:0,chromatin:0,nucleolus:0,crista:1,matrix:1,surface:1,ribosome:2,bud:3};
const seen=new Set(),keys=new Set(),panel=$('panel');
let yaw=0,pitch=0,time=0,speed=0,turn=0,hit=null,target=-1,reading=-1,scanTime=0,noticeTime=0,resultTime=0,nav=null,paused=false;
sub.boat.scale.setScalar(.81);
const home=V(-.245,-.415,7.03),pos=home.clone(),sensor=V(),right=V();
let strafe=0,lift=0,pose=.84;
let pilot=new T.Quaternion(),ray=new T.Raycaster(),pointer=null,lastFrame=performance.now();
const objects=bio.targets.map(x=>x.o).concat(bio.recycling),forward=V(),yAxis=V(0,1,0),temp=V();
scene.updateMatrixWorld(true);
function say(message,seconds=3){$('notice').hidden=false;$('notice').textContent=message;noticeTime=time+seconds}
function setAction(s){if($('action').textContent!==s)$('action').textContent=s}
const touch=touchControls(()=>{nav=null});
function drive(dt){
 const key=k=>Number(keys.has(k));
 let steering=touch.look.x+key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft');
 let tilt=touch.look.y+key('ArrowUp')-key('ArrowDown'),up=touch.lift+key('KeyE')-key('KeyQ');
 const a=key('KeyW')-key('KeyS'),side=touch.move.x+key('KeyX')-Math.max(key('KeyZ'),hu?key('KeyY'):0);
 strafe=T.MathUtils.damp(strafe,side*1.52,10,dt);
 lift=T.MathUtils.damp(lift,up*1.36,10,dt);
 if(Math.abs(strafe)<.003)strafe=0;
 if(Math.abs(lift)<.003)lift=0;
 if(nav){
 const desired=nav.ctr.clone().sub(sensor).normalize();
 const diff=Math.atan2(desired.x,-desired.z)-yaw;
 const dy=Math.atan2(Math.sin(diff),Math.cos(diff)),dp=Math.asin(desired.y)-pitch;
 yaw+=T.MathUtils.clamp(dy,-dt*2,dt*2);pitch+=T.MathUtils.clamp(dp,-dt*1.6,dt*1.6);
 if(Math.abs(dy)+Math.abs(dp)<.028){nav=null}
 }
 turn=T.MathUtils.damp(turn,steering,9,dt);
 yaw+=turn*dt*1.46;
 pitch=T.MathUtils.clamp(pitch+tilt*dt*1.06,-1.43,1.43);
 pilot.setFromEuler(new T.Euler(pitch,-yaw,0,'YXZ'));
 forward.set(0,0,-1).applyQuaternion(pilot);
 const thrust=touch.move.y;
 if(thrust){
  // Reserve the outer quarter of forward travel for boost.
  const goal=thrust<0?1.3*thrust:3.2*thrust+Math.max(0,thrust-.75)*3.2;
  speed=T.MathUtils.damp(speed,goal,4,dt);
 }else{
  if(a)speed=T.MathUtils.clamp(speed+dt*a*2.35,-1.3,keys.has('ShiftLeft')||keys.has('ShiftRight')?4:2.45);
  else speed*=Math.exp(-dt*2.1);
 }
 if(Math.abs(speed)<.007)speed=0;
 const old=pos.clone();
 right.set(1,0,0).applyQuaternion(pilot);
 pos.addScaledVector(forward,dt*speed).addScaledVector(yAxis,dt*lift).addScaledVector(right,dt*strafe);
 for(let pass=0;pass<2;pass++){
 const wall=Math.hypot(pos.x/11.38,pos.y/8.38,pos.z/11.38);if(wall>1)pos.divideScalar(wall);
 for(const [p,r] of bio.blocks){
 if(pos.distanceToSquared(p)<(r+.42)**2)pos.copy(temp.subVectors(pos,p).setLength(r+.42).add(p));
 }
 }
 const actual=old.distanceTo(pos)/Math.max(.001,dt);
 if(actual<.005&&Math.abs(speed)>.03)speed=0;
 // The opening three-quarter pose aligns with the drive axis under thrust.
 if(a||Math.abs(speed)>.01)pose=T.MathUtils.damp(pose,0,6,dt);
 sub.boat.position.copy(pos);sub.boat.position.y+=Math.sin(time*1.55)*.013;
 sub.boat.quaternion.copy(pilot).multiply(new T.Quaternion().setFromEuler(new T.Euler(turn*.21,pi/2-pose,.034*Math.cos(time*1.15)+.04,'YZX')));
 sensor.set(.245,.415,.02).applyQuaternion(pilot).add(pos);
 view.place(pilot,sensor,forward);
 $('bars').style.setProperty('--power',Math.min(100,Math.max(3,actual/4*100))+'%');
 updateSpeed(actual);
}
let lastSpeed=0;
function updateSpeed(actual){
 lastSpeed=actual;
 $('rate').textContent=fixed(Math.min(actual,5));
 const modes=hu?['Jobbra','Balra','Hátramenet','Gyorsmenet','Sebesség']:['Slide right','Slide left','Reverse','Boost','Speed'];
 $('drive').textContent=modes[Math.abs(strafe)>Math.abs(speed)?(strafe>0?0:1):speed<0?2:Math.abs(speed)>2.46?3:4];
}
function clearLock(){
 layers=[];layer=0;reading=-1;scanTime=0;
 $('result').hidden=true;
}
function getHit(){
 const pinned=layers.length>0;
 if(pinned){
   hit=pick.track(layers[layer]);
   target=hit.kind;
   projected.copy(hit.point).project(camera);
 }else{
   ray.set(sensor,forward);ray.near=.03;ray.far=28;
   hit=ray.intersectObjects(objects,false)[0];
   // Target the nearby boundary before a distant object, without testing the
   // full membrane mesh on every frame in the interior.
   if(Math.hypot(sensor.x/12,sensor.y/9,sensor.z/12)>.68){
     ray.far=Math.min(2.85,hit?.distance??Infinity);
     hit=ray.intersectObject(bio.membrane,false)[0]??hit;
   }
   target=hit?.object.userData.kind??-1;
   projected.set(0,0,0);
 }
 const onScreen=pinned?Math.max(Math.abs(projected.x),Math.abs(projected.y),Math.abs(projected.z))<=1:view.forwardView;
 $('reticle').style.display=onScreen?'':'none';
 $('reticle').style.left=(50+50*projected.x)+'%';
 $('reticle').style.top=(50-50*projected.y)+'%';
 $('reticle').style.color=pinned?'var(--mint)':'white';
 $('tag').hidden=pinned||!hit||!view.forwardView;
 $('lock').hidden=!pinned&&view.forwardView;
 $('layers').hidden=!pinned;
 $('next').hidden=layers.length<2;
 $('next').textContent=(hu?'Réteg ':'Layer ')+(layer+1)+'/'+layers.length+'  ›';
 if(pinned)$('next').title=(hu?'Következő mérés · ':'Scan next · ')+samples[layers[(layer+1)%layers.length].kind][0];
 if(hit){
   const name=samples[target][0]+(seen.has(target)?' ✓':'');
   const distance=fixed(hit.distance)+' µm';
   $('name').textContent=name;
   $('distance').textContent=distance;
   $('lock').textContent=name+' · '+distance;
 }else $('lock').textContent=hu?'Kattints a mérés helyére':'Click anywhere to scan';
}
function selectAt(x,y,fluid=false){
 if(paused)return;
 clearLock();
 layers=pick.collect(x,y);
 if(fluid)layer=layers.findIndex(h=>h.kind==='cytosol');
 begin();
}
function changeLayer(step){
 if(!layers.length)return;
 layer=(layer+step+layers.length)%layers.length;
 begin();
}
function begin(){
 if(paused)return;
 if(!layers.length){
   // In aligned views, use the same fine-grained picker as a pointer click.
   if(view.forwardView)return selectAt(innerWidth/2,innerHeight/2);
   if(!hit)return selectAt(innerWidth/2,innerHeight/2,true);
   layers=[{...hit,kind:target,local:hit.object.worldToLocal(hit.point.clone())}];
 }
 getHit();
 speed=strafe=lift=turn=0;nav=null;keys.clear();reading=target;scanTime=0;
 $('result').hidden=true;$('notice').hidden=true;
}
function renderResult(){
 const [,mol,note]=samples[target];
 $('result').innerHTML='<div class="micro">'+(hit.object?.userData.vehicle?(hu?'A hajó vizsgálata':'Self scan'):(hu?'Szimulált mérés':'Likely match · simulated'))+'</div><b>'+mol+'</b>'+note;
}
function scan(dt){
 if(reading!==-1){
   scanTime+=dt;
   if(scanTime>=1.55){
     const goal=surveyParent[target]??target;
     const fresh=!seen.has(goal);
     seen.add(target);seen.add(goal);
     const completed=bioSurveyCount();
     $('count').textContent=completed+'/6';
     renderResult();
     $('result').hidden=false;resultTime=time+9;reading=-1;
     if(fresh&&typeof goal==='number'){
       const name=samples[goal][0];
       say(hu?(completed===6?'Mind a hat célpontot megvizsgáltad.':name+' · Mérés rögzítve · '+completed+'/6'):
         (completed===6?'Survey complete · All six structures logged':name+' logged · '+completed+' of 6'),3);
     }
   }
 }
 const pct=reading===-1?0:Math.min(scanTime/1.55,1);
 $('scan').style.setProperty('--pct',pct*100+'%');
 const progress=Math.floor(100*pct);
 setAction(hu?(reading!==-1?'Mérés · '+progress+'%':seen.has(target)?'Újramérés':'Mérés indítása'):
   (reading!==-1?'Scanning '+progress+'%':!hit?'Scan here':seen.has(target)?'Scan again':'Scan target'));
 if(time>resultTime)$('result').hidden=true;
 if(time>noticeTime)$('notice').hidden=true;
}
function bioSurveyCount(){return samples.filter((_,i)=>seen.has(i)).length}
function guide(id){
 clearLock();
 if(!view.forwardView)view.set(0,false);
 const search=bio.targets.filter(a=>id!=null?a.id===id:!seen.has(a.id)||bioSurveyCount()===6);
 const score=a=>pos.distanceTo(a.ctr)+(a.id===target&&id==null?14:0)+(!id&&a.id===5?1:0);
 nav=search.sort((a,b)=>score(a)-score(b))[0];speed=turn=strafe=lift=0;
 say(hu?'Célpont · '+samples[nav.id][0]+' · Kormányzással átveheted az irányítást.':'Turning toward '+samples[nav.id][0].toLowerCase()+' · steer to take over',2.5);
}
function compass(){
 let c=$('compass').getContext('2d');c.clearRect(0,0,780,114);
 c.fillStyle='#ffdb45';c.beginPath();c.moveTo(380,3);c.lineTo(400,3);c.lineTo(390,17);c.fill();
 const degrees=yaw*180/pi;
 for(let a=Math.floor(degrees/5)*5-50;a<degrees+52;a+=5){
 const x=390+(a-degrees)*8;
 c.fillStyle=a%15?'#d8efff88':'#eaf6ff';c.fillRect(x-1,27,2,a%15?10:21);
 if(a%15===0){
 let d=(a%360+360)%360;c.font=d%45?'21px monospace':'bold 24px sans-serif';c.textAlign='center';
 c.fillStyle=d%45?'#bed8e2':'white';c.fillText(d%45?d:(hu?['É','ÉK','K','DK','D','DNy','Ny','ÉNy']:['N','NE','E','SE','S','SW','W','NW'])[d/45],x,83);
 }
 }
}
function plot(){
 const c=$('plot').getContext('2d'),wt=466;
 c.clearRect(0,0,wt,100);
 c.fillStyle='#8cdedc2e';
 for(let i=0;i<wt;i+=58)c.fillRect(i,0,1,100);
 for(let i=0;i<100;i+=24)c.fillRect(0,i,wt,1);
 c.beginPath();c.lineWidth=2.4;c.strokeStyle='#6afbe3';
 const peaks=samples[target]?.[4]||[];
 for(let i=0;i<wt;i++){
 let k=650+i/wt*1150;
 let h=8+Math.random()*5+Math.sin(k/36+time)*2;
 for(let [pk,amp] of peaks){let delta=(k-pk)/(pk===1003?6:11);h+=amp*78/(1+delta*delta)}
 c.lineTo(i,100-h);
 }
 c.stroke();c.lineTo(wt,100);c.lineTo(0,100);c.closePath();c.fillStyle='#4bf4cc23';c.fill();
 if(reading!==-1){c.fillStyle='#ffdc45';c.fillRect(wt*scanTime/1.55,0,3,100)}
}
let currentMenu,section,inspecting=false;
function toggleSection(){
 if(paused)return;
 inspecting=!inspecting;
 resetInput();
 document.body.classList.toggle('section',inspecting);
 $('hud').hidden=false;
 if(inspecting){
   section??=membraneView(renderer,canvas);
   section.language(hu);
 }
 lastFrame=performance.now();
}
$('sectionButton').onclick=toggleSection;
$('membraneBack').onclick=toggleSection;
function close(){
 panel.close();
 document.querySelector('nav').prepend($('language'));
 paused=false;lastFrame=performance.now();document.activeElement?.blur();
}
function menu(type){
 if(paused){close();return}
 paused=true;resetInput();
 currentMenu=type;
 $('panelHead').append($('language'));
 renderMenu(type);
 panel.showModal();$('resume').focus();
}
function renderMenu(type){
 const body=$('body');
 $('heading').textContent=type==='log'?(hu?'Mérési napló  ·  ':'Cell survey  ·  ')+bioSurveyCount()+' / 6':
   type==='pause'?(hu?'Szünet':'Dive paused'):(hu?'Irányítás':'Pilot controls');
 const intro=hu?'<p>A hajó a kiválasztott célpont felé fordul. A hat célponton kívül más sejtalkotókat is megvizsgálhatsz. Kattints vagy koppints a kívánt pontra. A Réteg gombbal az egymás mögötti részletek közül választhatsz.</p>':'<p>Select a survey target to turn toward it. Click or tap anywhere to scan, including structures beyond the six survey goals. Use Layer to scan deeper.</p>';
 const explanation=hu?'<p>A grafikon a szimulált Raman-spektrumot mutatja 650 és 1800 cm⁻¹ között. A sávok bizonyos molekulacsoportok jelenlétére utalhatnak. A vizsgált sejtalkotó nevét a játék a modellből ismeri.</p>':'<p>Simulated Raman traces span 650–1800 cm⁻¹. Band combinations suggest molecular groups. They do not uniquely identify a molecule or organelle.</p>';
 body.innerHTML=type==='log'?intro+samples.map(([n,m],i)=>'<button class="item" data-id="'+i+'"><span>'+n+'</span><b>'+(seen.has(i)?'✓ '+m:(hu?'Célzás →':'Locate →'))+'</b></button>').join('')+explanation:
 (hu?iranyitas:[['W / S','Accelerate / brake, then reverse'],['Shift + W','Boost'],['Z / X','Slide left / right'],['C or 1–4','Chase, side, overhead, pilot'],['Right-drag','Orbit · C returns to chase'],['Drag','Steer in any direction'],['A / D','Turn left / right'],['↑ / ↓','Pitch up / down'],['Q / E','Dive / rise'],['Click / tap','Scan any point in any view'],['Wheel / + −','Zoom in or out'],['M','Inspect the plasma membrane'],['Space','Scan or repeat'],['[ / ]','Previous / next layer'],['V / Esc','Sample cytosol / release target'],['N / Tab','Next target / survey log'],['L / P','Lights / pause'],['F / R','Hide instruments / return home']]).map(([key,text])=>'<div class="key"><kbd>'+key+'</kbd>'+text+'</div>').join('')+
 (hu?helpHU:'<p>Release thrust to slow down. Use the left stick to move forward, reverse or slide sideways. Push fully forward to boost. Steer with the right stick and use the arrows to rise or dive. Tap to scan and pinch to zoom. The camera button cycles views. A selected target stays locked as the camera moves. Choose Release to restore forward aim. Watch particles swirl behind the propeller as thrust changes.</p><p>Explore a stylized 24 µm human cell. Blue and violet barrel-shaped proteasomes break proteins into peptides. Look for green early endosomes sorting cargo and pink lysosomes breaking it down. Watch ribosomes build proteins along pink mRNA strands, vesicles ride microtubules and cargo move in both directions through nuclear pores. Colors, transparency, motion, filament widths and the probe are illustrative. The display models common Raman bands with synthetic intensities.</p>');
 body.querySelectorAll('.item').forEach(button=>button.onclick=()=>{const id=Number(button.dataset.id);close();guide(id);say(samples[id][3],5)});
}
function switchLanguage(lang){
 hu=lang==='hu';
 samples=hu?hungarian:english;
 localize(lang,true);
 section?.language(hu);
 view.localize(hu);
 $('notice').hidden=true;
 updateSpeed(lastSpeed);
 getHit();
 scan(0);
 if(!$('result').hidden)renderResult();
 compass();
 if(paused)renderMenu(currentMenu);
}
for(const button of $('language').querySelectorAll('button')){
 button.onclick=()=>switchLanguage(button.dataset.locale);
}
function lamp(){U.lamp.value=1-U.lamp.value;$('lamp').classList.toggle('on',!!U.lamp.value)}
$('scan').onclick=begin;$('lamp').onclick=lamp;$('resume').onclick=close;
for(const id of ['help','log','pause'])$(id).onclick=()=>menu(id);
panel.oncancel=e=>{e.preventDefault();close()};
addEventListener('keydown',e=>{
 const k=e.code;if(k==='Tab'||k==='Space'||k.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;
 if(k==='KeyM'){toggleSection();return}
 if(inspecting){
   if(k==='Escape')toggleSection();
   if(k==='Equal'||k==='Minus')section.zoom(k==='Equal'?-.16:.16);
   return;
 }
 if(k==='KeyP'||k==='KeyH'||k==='Tab'){menu(k==='Tab'?'log':k==='KeyP'?'pause':'help');return}
 if(paused)return;
 if(k==='Escape'){if(layers.length)clearLock();else menu('pause');return}
 if(k==='KeyV')selectAt(innerWidth/2,innerHeight/2,true);
 if(hu&&['ő','ú','[',']'].includes(e.key.toLowerCase()))changeLayer(['ú',']'].includes(e.key.toLowerCase())?1:-1);
 else if(k==='BracketRight'||k==='BracketLeft')changeLayer(k==='BracketRight'?1:-1);
 if(hu&&['+','-'].includes(e.key))view.zoom(e.key==='+'?-.16:.16);
 else if(k==='Equal'||k==='Minus')view.zoom(k==='Equal'?-.16:.16);
 if(k==='KeyL')lamp();
 if(k==='KeyC')view.cycle();
 if(/^Digit[1-4]$/.test(k))view.set(Number(k.slice(-1))-1);
 if(k==='Space')begin();
 if(k==='KeyN')guide();
 if(k==='KeyF')$('hud').hidden=!$('hud').hidden;
 if(k==='KeyR'){clearLock();view.resetZoom();pos.copy(home);pose=.84;view.set(0,false);pitch=yaw=speed=turn=strafe=lift=0;nav=null;reading=-1;$('result').hidden=true}
 if(/^(Key[WASDQEZX]|Arrow)/.test(k)||(hu&&k==='KeyY'))nav=null;
 keys.add(k);
});
addEventListener('keyup',e=>keys.delete(e.code));
$('next').onclick=()=>changeLayer(1);
$('release').onclick=clearLock;
$('fluid').onclick=()=>selectAt(innerWidth/2,innerHeight/2,true);
canvas.addEventListener('wheel',e=>{
 e.preventDefault();
 if(!paused)(inspecting?section:view).zoom(T.MathUtils.clamp(e.deltaY*.0015,-.22,.22));
},{passive:false});
canvas.oncontextmenu=e=>e.preventDefault();
let pinch=null;
canvas.onpointerdown=e=>{
 if(pointer){
  if(e.pointerType==='touch'&&!pinch){
   pointer.dragged=true;
   pinch={id:e.pointerId,x:e.clientX,y:e.clientY};
   canvas.setPointerCapture(e.pointerId);
  }
  return;
 }
 const orbit=e.button===2||e.altKey||e.ctrlKey;
 pointer={x:e.clientX,y:e.clientY,id:e.pointerId,orbit,dragged:false};
 canvas.setPointerCapture(e.pointerId);
 if(!orbit&&!inspecting)nav=null;
};
canvas.onpointermove=e=>{
 if(!pointer||paused)return;
 if(pinch){
  const point=[pointer,pinch].find(p=>p.id===e.pointerId);
  if(!point)return;
  const span=()=>Math.max(12,Math.hypot(pointer.x-pinch.x,pointer.y-pinch.y));
  const before=span();
  point.x=e.clientX;point.y=e.clientY;
  (inspecting?section:view).zoom(Math.log(before/span()));
  return;
 }
 if(pointer.id!==e.pointerId)return;
 const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
 if(!pointer.dragged&&Math.hypot(dx,dy)<5)return;
 pointer.dragged=true;
 if(inspecting)section.rotate(dx,dy);
 else if(pointer.orbit)view.orbit(dx,dy);
 else{yaw+=dx*.0046;pitch-=dy*.0046}
 pointer.x=e.clientX;pointer.y=e.clientY};
canvas.onpointerup=e=>{
 if(pointer?.id===e.pointerId&&!pointer.orbit&&!pointer.dragged&&e.button===0)(inspecting?section.select:selectAt)(e.clientX,e.clientY);
 endGesture(e);
};
function endGesture(e){
 if(pointer?.id===e.pointerId||pinch?.id===e.pointerId)pointer=pinch=null;
}
canvas.onpointercancel=canvas.onlostpointercapture=endGesture;
function resetInput(){keys.clear();pointer=pinch=null;touch.reset()}
addEventListener('blur',resetInput);
addEventListener('resize',resetInput);
document.addEventListener('visibilitychange',resetInput);
let prev=-1;
function frame(now){
 requestAnimationFrame(frame);if(paused)return;
 if(inspecting){section.draw(now*.001);return}
 const delta=Math.max(0,(now-lastFrame)/1000);let dt=Math.min(.1,delta);lastFrame=now;time+=dt;
 drive(dt);bio.update(time);scene.updateMatrixWorld();bio.detail(camera);getHit();scan(delta);
 sub.update(time,dt,speed,reading!==-1?hit.point:null);
 flow(dt,bio.dust,bio.clouds);
 if(now-prev>69||prev<0){plot();compass();prev=now}
 renderer.render(scene,camera);
 if(delta>0&&delta<.5&&!document.hidden){
   frames++;frameSeconds+=delta;
   if(frames>=60){
     const fps=frames/frameSeconds;
     const scale=fps<26?Math.max(.68,renderScale-.1):fps>52?Math.min(1,renderScale+.05):renderScale;
     if(scale!==renderScale){renderScale=scale;size()}
     frames=frameSeconds=0;
   }
 }
}
requestAnimationFrame(frame);

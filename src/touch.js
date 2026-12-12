// Each thumb owns its control until release, even outside the original pad.
export function touchControls(start){
 const move={x:0,y:0},look={x:0,y:0},depth=new Set(),resets=[];
 for(const pad of document.querySelectorAll('#touch .stick, #touch button')){
  const axis=pad.id==='movePad'?move:pad.id==='lookPad'?look:null;
  let owner=null,cx,cy,r;
  function update(e){
   if(owner!==e.pointerId||!axis)return;
   const x=e.clientX-cx,y=cy-e.clientY,d=Math.hypot(x,y);
   const length=Math.min(1,d/r),travel=length*r/(d||1);
   const scale=Math.max(0,(length-.12)/.88)/(d||1);
   axis.x=x*scale;axis.y=y*scale;
   pad.firstElementChild.style.transform='translate('+x*travel+'px,'+(-y*travel)+'px)';
  }
  function reset(){
   owner=null;pad.classList.remove('held');
   if(axis){axis.x=axis.y=0;pad.firstElementChild.style.transform=''}
   else depth.delete(+pad.dataset.depth);
  }
  resets.push(reset);
  pad.onpointerdown=e=>{
   if(owner!==null)return;
   e.preventDefault();start();owner=e.pointerId;pad.setPointerCapture(owner);
   pad.classList.add('held');
   const box=pad.getBoundingClientRect();
   cx=box.left+box.width/2;cy=box.top+box.height/2;r=box.width*.36;
   if(axis)update(e);else depth.add(+pad.dataset.depth);
  };
  pad.onpointermove=update;
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(owner===e.pointerId)reset()};
 }
 return {move,look,get lift(){return Number(depth.has(1))-Number(depth.has(-1))},reset(){resets.forEach(fn=>fn())}};
}

/* Pointer modality: genuine mouse hover, transient touch feedback, native focus. */
(()=>{
 const root=document.documentElement;
 const primaryMouse=matchMedia('(hover: hover) and (pointer: fine)');
 root.dataset.inputMode=primaryMouse.matches?'mouse':'touch';
 let press=null,lastTouch=-Infinity,lastMouse=null;
 function clear(){if(press){press.el.removeAttribute('data-touch-pressed');press=null}}
 function mode(value){if(root.dataset.inputMode!==value){clear();root.dataset.inputMode=value}}
 function touch(e){if(e.pointerType==='touch'||e.pointerType==='pen'){lastTouch=performance.now();mode('touch');return true}return false}
 document.addEventListener('pointermove',e=>{if(!touch(e)&&e.pointerType==='mouse'&&!e.sourceCapabilities?.firesTouchEvents){const changed=!lastMouse||e.clientX!==lastMouse.x||e.clientY!==lastMouse.y;lastMouse={x:e.clientX,y:e.clientY};if(changed&&performance.now()-lastTouch>400)mode('mouse')}if(press&&e.pointerId===press.id&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)clear()},{passive:true,capture:true});
 document.addEventListener('pointerdown',e=>{
  if(!touch(e)&&e.pointerType==='mouse'&&!e.sourceCapabilities?.firesTouchEvents)mode('mouse');clear();if(e.pointerType!=='touch'&&e.pointerType!=='pen')return;
  const el=e.target.closest?.('button,a[href],summary,[role=button],input[type=checkbox],label.compare-check');
  if(!el||el.matches(':disabled,[aria-disabled=true]')||el.closest('[inert]'))return;
  press={el,id:e.pointerId,x:e.clientX,y:e.clientY};el.setAttribute('data-touch-pressed','');
 },{passive:true,capture:true});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>{if(e.pointerType==='touch'||e.pointerType==='pen')lastTouch=performance.now();if(press&&e.pointerId===press.id)clear()},{passive:true,capture:true});
 for(const type of ['touchcancel','contextmenu','dragstart'])document.addEventListener(type,clear,{passive:true,capture:true});
 document.addEventListener('scroll',clear,{passive:true,capture:true});
 document.addEventListener('keydown',e=>{if(!e.altKey&&!e.ctrlKey&&!e.metaKey)mode('keyboard')},true);
 window.addEventListener('blur',clear);window.addEventListener('pagehide',clear);
 document.addEventListener('visibilitychange',clear);
 primaryMouse.addEventListener?.('change',()=>{clear();mode(primaryMouse.matches?'mouse':'touch')});
})();
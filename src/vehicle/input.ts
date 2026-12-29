export class Input {
 keys=new Set<string>(); pointers=new Map<number,string>(); pressed=new Set<string>(); abort=new AbortController();
 constructor(){const signal=this.abort.signal;window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(!this.keys.has(e.code)&&!e.repeat)this.pressed.add(e.code);this.keys.add(e.code);},{signal});window.addEventListener('keyup',e=>this.keys.delete(e.code),{signal});window.addEventListener('blur',()=>this.clear(),{signal});document.querySelectorAll<HTMLElement>('[data-key]').forEach(el=>{el.addEventListener('pointerdown',e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId);}catch{/* Synthetic test pointer. */}const k=el.dataset.key!;this.pointers.set(e.pointerId,k);this.pressed.add(k);},{signal});const up=(e:PointerEvent)=>this.pointers.delete(e.pointerId);el.addEventListener('pointerup',up,{signal});el.addEventListener('pointercancel',up,{signal});el.addEventListener('lostpointercapture',up,{signal});});}
 down(...codes:string[]){return codes.some(c=>this.keys.has(c)||[...this.pointers.values()].includes(c));}
 take(code:string){const has=this.pressed.has(code);this.pressed.delete(code);return has;}
 clear(){this.keys.clear();this.pointers.clear();this.pressed.clear();}
 dispose(){this.abort.abort();this.clear();}
}


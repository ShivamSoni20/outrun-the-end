import type {Vehicle} from './fleet';
import type {CameraRig} from '../rendering/camera';

export function garage(fleet:Vehicle[],rig:CameraRig,active:()=>boolean,select:(v:Vehicle)=>void){
 const panel=document.createElement('aside');panel.id='workshop';
 document.body.append(panel);
 panel.innerHTML='<div><button aria-label="Previous vehicle">&lt;</button><strong></strong><button aria-label="Next vehicle">&gt;</button></div><div id="paints"></div><div id="angles"></div>';
 const paints=panel.querySelector('#paints')!,angles=panel.querySelector('#angles')!;
 const key='outrun.fleet.v1';
 let index=0;
 const colors:Record<string,Record<string,string>>={};
 try{
  const saved=JSON.parse(localStorage.getItem(key)??'{}');
  index=Math.max(0,fleet.findIndex(v=>v.id===saved.id));
  for(const v of fleet)for(const [slot,materials] of v.finishes){
   const value=saved.colors?.[v.id]?.[slot];
   if(/^#[a-f0-9]{6}$/i.test(value)){
    (colors[v.id]??={})[slot]=value;materials.forEach(m=>m.color.set(value));
   }
  }
 }catch{}
 function save(){try{localStorage.setItem(key,JSON.stringify({id:fleet[index].id,colors}))}catch{}}
 function show(){
  const v=fleet[index];select(v);panel.querySelector('strong')!.textContent=v.name;
  paints.replaceChildren();
  for(const [slot,materials] of v.finishes){
   const label=document.createElement('label'),input=document.createElement('input');
   input.type='color';input.value='#'+materials[0].color.getHexString();
   input.oninput=()=>{materials.forEach(m=>m.color.set(input.value));(colors[v.id]??={})[slot]=input.value;save()};
   label.append(input,slot);paints.append(label);
  }
  button(paints,'Factory',()=>{v.factory.forEach((c,m)=>m.color.copy(c));delete colors[v.id];show();save()});
 }
 function button(parent:Element,name:string,fn:()=>void){
  const b=document.createElement('button');b.textContent=name;b.onclick=fn;parent.append(b);
 }
 panel.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  index=(index+fleet.length+(i?1:-1))%fleet.length;show();save();rig.transition=i?.18:-.18;
 });
 function zoom(delta:number){rig.distance=Math.min(7.1,Math.max(4.4,rig.distance+delta))}
 for(const [i,label] of ['Front','Rear','Side','Show','Reset'].entries())button(angles,label,()=>{
  rig.showcase=i===3;rig.garageView=i<3?i:0;rig.inspection=i===0?-.72:i===1?Math.PI-2.35:0;rig.distance=6.4;
 });
 button(angles,'-',()=>zoom(.4));button(angles,'+',()=>zoom(-.4));
 const canvas=document.getElementById('game')!;
 let x=0;
 canvas.onpointerdown=e=>{if(active()){canvas.setPointerCapture(e.pointerId);x=e.clientX}};
 canvas.onpointermove=e=>{
  if(active()&&canvas.hasPointerCapture(e.pointerId)){rig.showcase=false;rig.inspection+=(e.clientX-x)*.009;x=e.clientX}
 };
 canvas.onwheel=e=>{if(active()){e.preventDefault();zoom(Math.sign(e.deltaY)*.35)}};
 show();
 return ()=>{canvas.onpointermove=canvas.onpointerdown=canvas.onwheel=null;panel.remove()};
}

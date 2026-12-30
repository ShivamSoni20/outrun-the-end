import * as T from 'three';
import {box,procedural,contract} from './model';
import {finishVehicle} from './finish';
import {rigWheels} from './wheels';
import {addScuffs} from './scuffs';
import {VehicleEffects} from './effects';

export function rescue(){
 const root=procedural();root.name='Ranger';
 const paint=(root.getObjectByName('Body') as T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>).material;
 paint.color.set('#ce3520');
 const steel=new T.MeshStandardMaterial({color:0x25313b,metalness:.68,roughness:.35});steel.name='Piano black';
 const bright=new T.MeshStandardMaterial({color:0xdac398,metalness:.78,roughness:.25});bright.name='Polished';
 const beacon=new T.MeshStandardMaterial({color:0xff8530,emissive:0xff5400,emissiveIntensity:2});
 box(root,'Grille',[1.13,.29,.09],[0,.71,-2.17],steel,.04);
 for(let i=-5;i<=5;i++)box(root,'Fin',[.03,.23,.04],[i*.095,.71,-2.22],bright);
 box(root,'Guard',[1.96,.14,.21],[0,.42,-2.19],steel,.05);
 box(root,'Beacon',[1.18,.09,.13],[0,1.6,-.41],beacon,.035);
 for(const side of [-1,1]){
  box(root,'Runner',[.13,.1,1.8],[side*.96,.41,0],steel,.03);
  box(root,'Mirror',[.21,.13,.19],[side*.98,1.16,-.69],paint,.045);
  for(const z of [-.71,.15,.86])box(root,'Pillar',[.09,.45,.08],[side*.72,1.25,z],paint,.02);
  for(const z of [-1.35,1.35]){
   const wheel=root.getObjectByName('Wheel_'+(z<0?'F':'R')+(side<0?'L':'R'))!;

   for(let i=0;i<5;i++)box(wheel,'Spoke',[.03,.41,.035],[side*.137,0,0],bright).rotation.x=i*Math.PI/5;
   box(root,'Flare',[.28,.1,.91],[side*.94,.77,z],steel,.04);
  }
 }
 return {root,label:'Ranger / Rescue',size:new T.Box3().setFromObject(root).getSize(new T.Vector3()).toArray()};
}
export function adapt(id:string,name:string,loaded:{root:T.Group;label:string;size:number[]},scene:T.Scene){
 const car=new T.Group();car.add(loaded.root);
 for(const part of contract)if(!car.getObjectByName(part))throw Error('Missing '+part);
 finishVehicle(car);
 const finishes=new Map<string,T.MeshStandardMaterial[]>();
 const factory=new Map<T.MeshStandardMaterial,T.Color>();
 car.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  for(const m of [o.material].flat()){
   if(!(m instanceof T.MeshStandardMaterial)||factory.has(m))continue;
   const key=/yellow|body paint/i.test(m.name)?'Body':/polished|titanium/i.test(m.name)?'Rims':/piano/i.test(m.name)?'Trim':/smoke/i.test(m.name)?'Glass':'';
   if(!key)continue;
   factory.set(m,m.color.clone());finishes.set(key,[...finishes.get(key)??[],m]);
  }
 });
 const cleanCar=car.clone(true);car.visible=cleanCar.visible=false;scene.add(car,cleanCar);
 const nodes=Object.fromEntries(contract.map(part=>[part,car.getObjectByName(part)!]));
 const brakes=new Set<T.MeshStandardMaterial>();
 nodes.BrakeLights.traverse(o=>{
  if(o instanceof T.Mesh)for(const m of [o.material].flat())if(m instanceof T.MeshStandardMaterial)brakes.add(m);
 });
 return {id,name,loaded,car,cleanCar,finishes,factory,nodes,brakes,scuffs:addScuffs(car),damageFX:new VehicleEffects(car),wheelRig:rigWheels(car)};
}
export type Vehicle=ReturnType<typeof adapt>;

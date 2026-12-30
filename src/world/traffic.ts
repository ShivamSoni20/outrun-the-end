import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {box} from '../vehicle/model';
import {baseX,baseY} from './routes';
import type {World} from './world';

function cab(){
 const root=new T.Group(),shell=new T.Group();
 const yellow=new T.MeshPhysicalMaterial({color:0xffac09,clearcoat:.7,roughness:.29,metalness:.35});
 const glass=new T.MeshStandardMaterial({color:0x1d3646,roughness:.12,metalness:.54});
 const rubber=new T.MeshStandardMaterial({color:0x10161a});
 const chrome=new T.MeshStandardMaterial({color:0xaab1b4,metalness:.75,roughness:.24});
 const lamp=new T.MeshStandardMaterial({color:0xfff3bf,emissive:0xfce2ac,emissiveIntensity:3});
 const tail=new T.MeshStandardMaterial({color:0x8a0b04,emissive:0xcc1904});
 box(shell,'Body',[1.84,.66,4.46],[0,.63,0],yellow,.19);
 box(shell,'Window',[1.63,.68,2.67],[0,1.12,.14],glass,.18);
 box(shell,'Roof',[1.55,.11,1.95],[0,1.45,.16],yellow,.05);
 box(shell,'Grille',[.81,.28,.05],[0,.64,-2.22],rubber);
 for(let i=0;i<3;i++)box(shell,'Louvre',[.77,.018,.02],[0,.55+i*.085,-2.25],chrome);
 const wheels:T.Group[]=[];
 for(const side of [-1,1]){
  box(shell,'Lamp',[.46,.15,.09],[side*.63,.73,-2.19],lamp,.035);
  box(shell,'Brake',[.49,.17,.09],[side*.61,.69,2.2],tail,.035);
  box(shell,'Mirror',[.21,.115,.17],[side*.94,1.06,-.93],yellow,.04);
  for(const z of [-1,.18,1.24])box(shell,'Post',[.08,.53,.1],[side*.8,1.19,z],yellow);
  for(let j=0;j<16;j++)box(shell,'Checker',[.015,.06,.067],[side*.925,.85+(j%2)*.06,-.86+j*.116],rubber);
  for(const z of [-1.42,1.42]){
   const wheel=new T.Group();wheel.position.set(side*.87,.32,z);
   for(const [radius,width,mat] of [[.32,.21,rubber],[.207,.226,chrome]] as const)
    wheel.add(new T.Mesh(new T.CylinderGeometry(radius,radius,width,24).rotateZ(Math.PI/2),mat));
   wheels.push(wheel);root.add(wheel);
  }
 }
 for(const mat of [yellow,glass,chrome,rubber,lamp,tail]){
  const parts=shell.children.filter((o):o is T.Mesh=>o instanceof T.Mesh&&o.material===mat);
  const geometry=mergeGeometries(parts.map(o=>{
   o.updateMatrix();
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;
   return g.applyMatrix4(o.matrix);
  }));
  const merged=new T.Mesh(geometry,mat);merged.castShadow=true;root.add(merged);
 }
 const c=document.createElement('canvas');c.width=256;c.height=80;
 const ctx=c.getContext('2d')!;ctx.fillStyle='#ffcf54';ctx.fillRect(0,0,256,80);ctx.font='bold 72px Arial';ctx.fillStyle='#15171a';ctx.fillText('TAXI',43,66);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 box(root,'Taxi',[.76,.23,.24],[0,1.61,0],new T.MeshBasicMaterial({map}));
 return root;
}

export class Traffic{
 private cars:{model:T.Group;body:R.RigidBody;start:number;station:number;end:number;velocity:number}[]=[];
 constructor(world:World){
  const prototype=cab();
  for(const [start,end,velocity] of [[158,-14,-13],[555,810,12],[1410,1610,11],[2710,2510,-14]]){
   const model=prototype.clone();world.scene.add(model);
   const body=world.physics.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setEnabled(false));
   world.physics.createCollider(R.ColliderDesc.cuboid(.93,.66,2.22).setTranslation(0,.84,0),body);
   this.cars.push({model,body,start,end,station:start,velocity});
  }
  this.reset();
 }
 reset(){
  for(const car of this.cars){car.station=car.start;car.model.visible=false;car.body.setEnabled(false)}
 }
 snapshot(){
  return this.cars.map(c=>({station:c.station,visible:c.model.visible,enabled:c.body.isEnabled()}));
 }
 step(player:number,dt:number){
  for(const car of this.cars){
   const {body,model,start,end,velocity}=car;
   if(player<Math.min(start,end)-170||player>Math.max(start,end)+30){
    if(body.isEnabled()){body.setEnabled(false);model.visible=false}
    continue;
   }
   // Pull onto the verge at the end of each local route.
   const s=car.station+=velocity*dt;
   if((s-end)*velocity>0){if(body.isEnabled()){body.setEnabled(false);model.visible=false}continue}
   const side=Math.sign(velocity),lane=side*(3.55+1.2*(1-T.MathUtils.smoothstep(Math.abs(end-s),0,26)));
   model.position.set(baseX(s)+lane,baseY(s)+.02,-s);
   model.rotation.y=-Math.atan2(baseX(s+1)-baseX(s-1),2)+(side<0?Math.PI:0);
   if(!body.isEnabled()){
    body.setTranslation(model.position,true);body.setRotation(model.quaternion,true);body.setEnabled(true);model.visible=true;
   }
   body.setNextKinematicTranslation(model.position);body.setNextKinematicRotation(model.quaternion);
  }
 }
}

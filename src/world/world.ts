import {field} from './ground';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {box} from '../vehicle/model';
import {roadX,roadY,routeX,heading} from '../core/rules';
import {SurfaceLibrary,roadUV,facadeTexture} from '../rendering/materials';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

import {buildGround,opening} from './ground';
export class World {
 ground=new Set<number>();
 plantings:{plants:T.InstancedMesh,station:number,total:number}[]=[];
 windTime=0;
 scene=new T.Scene();physics:R.World;surfaces=new SurfaceLibrary();
 rails=new T.Group();railBodies:R.RigidBody[]=[];debris=new T.Group();beacon=new T.Group();
 sun:T.DirectionalLight;
 constructor(){
  this.physics=new R.World({x:0,y:-9.81,z:0});
  this.scene.background=new T.Color(0x8296a4);this.scene.fog=new T.FogExp2(0x9aaab1,.0015);
  const road=this.surfaces.asphalt,concrete=this.surfaces.concrete;
  const pale=new T.MeshStandardMaterial({color:0xd6c6a0,roughness:.72});
  const dark=new T.MeshStandardMaterial({color:0x26343e,roughness:.72,metalness:.25});
  const gold=new T.MeshStandardMaterial({color:0xeab657,emissive:0x9a4d12,emissiveIntensity:.25});
  this.road(0,370,false,12,road);this.road(378,660,false,12,road);
  this.road(320,450,true,8,road);this.road(-18,0,false,16,road);
  for(let s=0;s<650;s+=4){
   const x=roadX(s),y=roadY(s);
   if(s<370||s>=378){
    for(const side of [-1,1]){
     const edge=box(this.scene,'Edge',[.13,.018,4],[x+side*5.35,y+.015,-s],pale);edge.rotation.y=heading(s);
     if(!(side===-1&&opening(s))&&!(s>315&&s<455&&side===1)){
      const rail=box(this.scene,'Coastal barrier',[.25,.8,4.1],[x+side*6.1,y+.4,-s],concrete);
      rail.rotation.y=heading(s);this.fixedBox([.125,.4,2.05],rail.position,rail.rotation.y);
     }
    }
    if(s%12===0){const stripe=box(this.scene,'Lane marking',[.13,.02,3],[x,y+.02,-s],pale);stripe.rotation.y=heading(s);}
   }
   if(s>320&&s<450)for(const side of [-1,1]){
    const m=box(this.scene,'Bypass edge',[.17,.025,4.1],[routeX(s,true)+side*3.5,y+.025,-s],gold);m.rotation.y=heading(s,true);
   }
  }
  // Garage architecture and fixtures share materials and are merged below.
  box(this.scene,'Garage ceiling',[17,.6,38],[0,5,-3],concrete);
  box(this.scene,'Garage wall',[.8,5,38],[-8,2.5,-3],concrete);
  box(this.scene,'Garage wall',[.8,5,38],[8,2.5,-3],concrete);
  box(this.scene,'Garage rear',[17,5,.6],[0,2.5,16],dark);
  const cool=new T.MeshStandardMaterial({color:0xc2e5ef,emissive:0x8cc6df,emissiveIntensity:2});
  for(let s=-12;s<21;s+=6){
   box(this.scene,'Ceiling beam',[16,.3,.38],[0,4.65,-s],dark);
   for(const side of [-1,1]){
    box(this.scene,'Strip light',[.16,.05,3.6],[side*5,4.43,-s],cool);
    box(this.scene,'Wall safety stripe',[.04,.17,5.7],[side*7.58,1.1,-s],gold);
    box(this.scene,'Floor safety stripe',[.14,.018,5.8],[side*5.6,.025,-s],gold);
    box(this.scene,'Wall rib',[.25,4.6,.38],[side*7.5,2.3,-s],dark);
   }
  }
  for(const side of [-1,1]){
   box(this.scene,'Tool cabinet',[.7,1.25,2.3],[side*6.9,.63,5],dark,.08);
   for(let j=0;j<4;j++)box(this.scene,'Cabinet handle',[.08,.035,1.6],[side*6.52,.3+j*.25,5],pale);
  }
  const garageLight=new T.PointLight(0xb8def0,32,18);garageLight.position.set(0,3.6,-4);this.scene.add(garageLight);
  for(let s=280;s<470;s+=18)for(const bypass of [false,true])
   box(this.scene,'Overpass pier',[1.3,8,2],[routeX(s,bypass),roadY(s)-4,-s],concrete);
  for(let s=35;s<620;s+=32){if(field(s))continue;
   const x=roadX(s),y=roadY(s);
   box(this.scene,'Lamp post',[.16,7,.16],[x-6.8,3.5+y,-s],dark);
   box(this.scene,'Lamp arm',[2,.12,.12],[x-5.9,7+y,-s],dark);
   box(this.scene,'Luminaire',[1,.08,.3],[x-5.4,6.9+y,-s],gold);
  }
  this.sign('PORT AZURE  /  EVACUATION →',25,4.3,0);
  this.sign('FERRY TERMINAL  3.4 km',65,5.2);
  this.sign('BROKEN OVERPASS  100 m',225,5.4);
  this.sign('Q  DOOR RAILS    •    E  JUMP',290,5.4);
  this.sign('BYPASS  ↗',335,4.3,12);this.sign('CENTRAL INTERSECTION',620,5.5);
  const sun=new T.DirectionalLight(0xffd39a,3.6);sun.position.set(-60,90,-120);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-40;sun.shadow.camera.right=40;
  sun.shadow.camera.top=40;sun.shadow.camera.bottom=-40;sun.shadow.camera.far=230;
  sun.shadow.normalBias=.06;sun.shadow.bias=-.00025;sun.shadow.radius=2.5;
  this.scene.add(sun,sun.target);this.sun=sun;
  this.scene.add(new T.HemisphereLight(0xb8d5ef,0x273642,.95));
  this.scene.add(this.rails,this.debris);
  const facade=new T.MeshStandardMaterial({map:facadeTexture(1),roughness:.65});
  for(let i=0;i<5;i++)box(this.debris,'Facade panel',[2.1,2.2,.28],
   [roadX(110)+12+i%2,13+i*1.9,-110+(i-2)*1.5],facade);
  this.mergeStatic();buildGround(this);
 }
 private mergeStatic(){
  const batches=new Map<T.Material,T.Mesh[]>();
  for(const child of this.scene.children)if(child instanceof T.Mesh&&!(child instanceof T.InstancedMesh)&&!Array.isArray(child.material)){
   const group=batches.get(child.material)??[];group.push(child);batches.set(child.material,group);
  }
  for(const [mat,meshes] of batches){
   if(meshes.length<2)continue;
   const parts=meshes.map(m=>{m.updateMatrix();const g=m.geometry.clone().applyMatrix4(m.matrix);return g.index?g.toNonIndexed():g;});
   const combined=mergeGeometries(parts);
   if(combined){const mesh=new T.Mesh(combined,mat);mesh.castShadow=true;mesh.receiveShadow=true;this.scene.add(mesh);
    for(const m of meshes){this.scene.remove(m);m.geometry.dispose();}}
   parts.forEach(g=>g.dispose());
  }
 }
 fixedBox(half:number[],pos:T.Vector3,yaw=0){
  const b=this.physics.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(pos.x,pos.y,pos.z)
   .setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw)));
  this.physics.createCollider(R.ColliderDesc.cuboid(...half as [number,number,number]).setFriction(.8),b);return b;
 }
 road(start:number,end:number,bypass:boolean,width:number,mat:T.Material){
  const v:number[]=[],idx:number[]=[],steps=Math.ceil((end-start)/2);
  for(let i=0;i<=steps;i++){
   const s=start+(end-start)*i/steps,x=routeX(s,bypass),y=roadY(s);
   v.push(x-width/2,y,-s,x+width/2,y,-s);
   if(i<steps){const n=i*2;idx.push(n,n+1,n+2,n+1,n+3,n+2);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();roadUV(g);
  const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;this.scene.add(mesh);
  this.physics.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(idx)).setFriction(.7));
 }
 sign(text:string,s:number,y:number,offset=0){
  const c=document.createElement('canvas');c.width=1024;c.height=128;const ctx=c.getContext('2d')!;
  ctx.fillStyle='#152d38';ctx.fillRect(0,0,1024,128);ctx.strokeStyle='#f4c55e';ctx.lineWidth=5;ctx.strokeRect(6,6,1012,116);
  ctx.fillStyle='#f7eccc';ctx.font='bold 40px sans-serif';ctx.textAlign='center';ctx.fillText(text,512,80);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  box(this.scene,'Sign',[10,1.25,.12],[roadX(s)+offset,y+roadY(s),-s],new T.MeshStandardMaterial({map:tex,roughness:.8}));
 }
 deployRails(){
  if(this.railBodies.length)return;const s=374,y=roadY(s);
  for(const side of [-1,1]){
   const rail=box(this.rails,'Deployed door rail',[.7,.14,10],[roadX(s)+side*.94,y-.07,-s],
    new T.MeshStandardMaterial({color:0xf3be36,metalness:.8,roughness:.3}));
   rail.rotation.y=heading(s);this.railBodies.push(this.fixedBox([.35,.07,5],rail.position,rail.rotation.y));
  }
 }
 reset(){
  for(const b of this.railBodies)this.physics.removeRigidBody(b);this.railBodies=[];
  for(const child of [...this.rails.children]){this.rails.remove(child);if(child instanceof T.Mesh){child.geometry.dispose();(child.material as T.Material).dispose();}}
  this.updateDebris(5);
 }
 private updateDebris(s:number){
  this.debris.children.forEach((p,i)=>{
   const t=T.MathUtils.clamp((s-45-i*2)/55,0,1);
   p.position.set(roadX(110)+12+i%2-10*t,Math.max(.16,13+i*1.9-24*t*t),-110+(i-2)*1.5+t*(i%2?2:-2));
   p.rotation.set(t*Math.PI/2,0,t*(i%2?1:-1)*.45);
  });
 }
 update(s:number,dt:number,low=false,reduced=false){
  if(!reduced)this.windTime+=dt*1.5;
  for(const {plants,station,total} of this.plantings){
   const distance=Math.abs(station-s);
   plants.visible=distance<(low?85:135);
   plants.count=Math.floor(total*(low?.55:1)*(1-T.MathUtils.smoothstep(distance,40,low?85:135)));
  }
  this.updateDebris(s);
  this.sun.position.set(roadX(s)-60,90,-s-60);this.sun.target.position.set(roadX(s),0,-s);
 }
 dispose(){
  const gs=new Set<T.BufferGeometry>(),ms=new Set<T.Material>(),ts=new Set<T.Texture>();
  this.scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.LineSegments){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});
  for(const m of ms){for(const v of Object.values(m))if(v instanceof T.Texture)ts.add(v);m.dispose();}
  gs.forEach(g=>g.dispose());ts.forEach(t=>t.dispose());this.sun.shadow.map?.dispose();this.physics.free();
 }
}

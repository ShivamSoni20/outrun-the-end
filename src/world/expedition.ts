import {relief} from '../rendering/finishes';
import {opening} from './ground';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import R from '@dimforge/rapier3d-compat';
import {World} from './world';
import {roadUV} from '../rendering/materials';
import {baseX,baseY,branchOffset,branchX,branchSurfaceBounds,forks,FINISH} from './routes';
import {Run} from '../core/rules';
import {hazards,stops,supplyPosition,gateBypassOffset} from '../gameplay/systems';

export interface EnvironmentAsset { create():T.Object3D; }
export interface VegetationAsset extends EnvironmentAsset { readonly kind:'vegetation'; }
export interface BuildingAsset extends EnvironmentAsset { readonly kind:'building'; }
export interface EnvironmentAssets { building?:BuildingAsset;vegetation?:VegetationAsset; }
type Chunk={s:number;group:T.Group};
type Fracture={group:T.Group;concrete:T.InstancedMesh;glass:T.InstancedMesh};
const seeded=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};

export class ExpeditionWorld {
 private chunks:Chunk[]=[];
 private gateBody:R.RigidBody;private gate=new T.Group();
 private serviceBody:R.RigidBody;private serviceGate=new T.Group();
 private solids:R.RigidBody[]=[];
 private rubble:{body:R.RigidBody,mesh:T.Mesh,active:boolean}[]=[];
 private hazards:T.Group[]=[];private stops:T.Group[]=[];private supplies:T.Group[]=[];
 private people:T.Group[]=[];
 private fractures=new Map<number,Fracture>();
 private alternates=new Map<number,T.Group>();
 private fragmentPose=new T.Object3D();
 private glassMat=new T.MeshStandardMaterial({color:0x8eb5c7,metalness:.45,roughness:.18});
 private roadMat:T.MeshStandardMaterial;
 private curbMat=new T.MeshStandardMaterial({color:0x697c84,roughness:0.8,...relief('concrete')});
 private lineMat=new T.MeshStandardMaterial({color:0xe9cf8d,roughness:0.65});
 private dark=new T.MeshStandardMaterial({color:0x253b46,roughness:0.75});
 private tunnelLiner=new T.MeshStandardMaterial({color:0x526069,roughness:.84,...relief('liner')});
 private tunnelLight=new T.MeshStandardMaterial({color:0xffe4ad,emissive:0xffc675,emissiveIntensity:1.8});
 private amber=new T.MeshStandardMaterial({color:0xf3ba48,emissive:0xa35312,emissiveIntensity:0.4});
 private cube=new T.BoxGeometry(1,1,1);
 private trunk=new T.CylinderGeometry(0.22,0.35,1,7);
 private canopy=new T.IcosahedronGeometry(1,1);
 private leaves=new T.MeshStandardMaterial({color:0x496651,roughness:0.9});
 private terrain=new T.MeshStandardMaterial({color:0x35484b,roughness:0.95});
 private prop(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,a:number,b:number,c:number){
  const m=new T.Mesh(this.cube,mat);m.position.set(x,y,z);m.scale.set(a,b,c);m.receiveShadow=true;parent.add(m);return m;
 }
 private mergeProps(group:T.Group){
  const batches=new Map<T.Material,T.Mesh[]>();
  for(const child of group.children)if(child instanceof T.Mesh&&!Array.isArray(child.material)){
   const list=batches.get(child.material)??[];list.push(child);batches.set(child.material,list);
  }
  for(const [mat,meshes] of batches){
   if(meshes.length<2)continue;
   const parts=meshes.map(m=>{
    m.updateMatrix();const g=m.geometry.clone().applyMatrix4(m.matrix);
    if(!g.index)return g;const flat=g.toNonIndexed();g.dispose();return flat;
   });
   const merged=mergeGeometries(parts);
   if(merged){meshes.forEach(m=>group.remove(m));group.add(new T.Mesh(merged,mat));}
   parts.forEach(g=>g.dispose());
  }
 }
 constructor(private world:World,public seed:number,private assets:EnvironmentAssets={}){
  this.roadMat=world.surfaces.asphalt;
  this.strip(660,FINISH+30,baseX,12);
  for(let i=0;i<forks.length;i++){const f=forks[i];this.branchStrip(f.start,f.end,s=>branchX(s,i),5);this.branchEdges(f.start,f.end,s=>branchX(s,i),s=>branchOffset(s,f.start,f.end,f.offset)>16,5);}
  this.branchStrip(2390,2570,s=>baseX(s)+gateBypassOffset(s),4);
  this.branchEdges(2390,2570,s=>baseX(s)+gateBypassOffset(s),s=>gateBypassOffset(s)>11,4);
  // The loading lane rejoins the harbour approach.
  this.branchStrip(3090,3300,s=>baseX(s)+branchOffset(s,3090,3300,22),4);
  this.branchEdges(3090,3300,s=>baseX(s)+branchOffset(s,3090,3300,22),s=>branchOffset(s,3090,3300,22)>14,4);
  for(let start=660;start<FINISH;start+=220)this.chunk(start);
  for(const f of forks){this.world.sign(f.id==='first'?'EXPRESSWAY  ↑    FLOODED  →':'TUNNEL  ↑    COAST  →',f.start-120,5.5);this.world.sign(f.id==='first'?'STEER RIGHT FOR FLOODED DOWNTOWN':'STEER RIGHT FOR COASTAL HIGHWAY',f.start-35,5.5);}
  this.world.sign('DOCK GATE  ·  Q BATTERY  /  E BYPASS',2250,5.5);
  this.world.sign('FINAL BRIDGE  ·  Q TURBO  /  E NORMAL',2750,5.5);
  this.world.sign('NOAH  ·  SERVICE LANE  →',3000,5.5);
  this.world.sign('FERRY BOARDING  →',3340,5.5);
  this.world.scene.add(this.gate);const gx=baseX(2480),gy=baseY(2480);
  this.prop(this.gate,this.dark,gx,gy+1.4,-2480,11,2.8,0.55);
  for(let i=-4;i<=4;i++)this.prop(this.gate,this.amber,gx+i*1.1,gy+1.5,-2479.69,0.55,0.8,0.04);
  this.gateBody=this.world.fixedBox([5.5,1.4,0.28],new T.Vector3(gx,gy+1.4,-2480));
  const serviceX=baseX(3175)+branchOffset(3175,3090,3300,22);
  this.prop(this.serviceGate,this.dark,serviceX,1.05,-3175,7.5,2.1,0.45);
  this.prop(this.serviceGate,this.amber,serviceX,1.2,-3174.74,7,0.32,0.05);
  this.world.scene.add(this.serviceGate);
  this.serviceBody=this.world.fixedBox([3.75,1.05,0.23],new T.Vector3(serviceX,1.05,-3175));
  for(const [i,h] of hazards.entries()){
   const g=new T.Group();g.name=h.kind;this.world.scene.add(g);
   if(h.kind.includes('crane')){
    this.prop(g,this.amber,0,1,0,0.7,12,0.7);
    const arm=this.prop(g,this.amber,-2,4,0,8,0.65,0.7);arm.rotation.z=-0.35;
    this.prop(g,this.dark,-5,1,0,0.25,4,0.25);
   }else if(h.kind.includes('container')){
    this.prop(g,this.amber,0,1.3,0,2.5,2.6,5);
    for(let j=-2;j<=2;j++)this.prop(g,this.dark,1.26,1.3,j*0.8,0.04,2.3,0.08);
   }else if(h.kind.includes('pole')){
    const pole=this.prop(g,this.dark,0,2,0,0.3,10,0.3);pole.rotation.z=0.8;
    this.prop(g,this.amber,-2,5,0,2,0.2,0.3);
    const wire=new T.CatmullRomCurve3([new T.Vector3(-2,5,0),new T.Vector3(-4,2,1),new T.Vector3(-6,.2,3)]);
    g.add(new T.Mesh(new T.TubeGeometry(wire,10,.045,5,false),this.dark));
   }else if(h.kind.includes('water')||h.kind.includes('surge')){
    this.prop(g,this.curbMat,0,0.35,0,2.5,0.7,1.8);
    this.prop(g,this.amber,0,0.75,0,2.5,0.08,1.8);
    const water=new T.Mesh(new T.PlaneGeometry(4,14),new T.MeshStandardMaterial({color:0x426f81,roughness:0.2,metalness:0.45,transparent:true,opacity:0.8}));
    water.rotation.x=-Math.PI/2;water.position.y=0.08;g.add(water);
   }else if(h.kind.includes('Storm')){
    const boltMat=new T.MeshBasicMaterial({color:0xc4e6ff,transparent:true,opacity:0.5});
    for(let j=0;j<5;j++){const bolt=this.prop(g,boltMat,30+(j%2)*3,10+j*5,0,0.18,6,0.18);bolt.rotation.z=j%2?0.5:-0.5;}
   }else{
    for(let j=0;j<4;j++){const slab=this.prop(g,this.curbMat,(j%2)*0.8,j*0.45,0,1.3,0.4,2.1);slab.rotation.y=j*0.3;}
    // Reinforcement and glazing give the falling slabs a visible structure.
    for(let j=0;j<3;j++){
     const bar=this.prop(g,this.dark,-.65+j*.55,.4,0,.055,.06,3.3);bar.rotation.y=.08*j;
    }
    if(h.kind.includes('Bridge'))for(const side of [-1,1]){
     const curve=new T.CatmullRomCurve3([new T.Vector3(side*.7,.5,-3.2),
      new T.Vector3(side*1.4,-.4,0),new T.Vector3(side*2.1,-.8,3.5)]);
     g.add(new T.Mesh(new T.TubeGeometry(curve,12,.055,5,false),this.dark));
    }
    const pieces=new T.Group();this.world.scene.add(pieces);
    const concrete=new T.InstancedMesh(this.cube,this.curbMat,14);
    const glass=new T.InstancedMesh(this.cube,this.glassMat,18);
    concrete.frustumCulled=glass.frustumCulled=false;pieces.add(concrete,glass);
    this.fractures.set(i,{group:pieces,concrete,glass});
   }
   this.mergeProps(g);
   if(i===4){
    // The tunnel version falls from the ceiling. The coastal version uses
    // the water surface above, following the same authored event.
    const alt=new T.Group();g.add(alt);this.alternates.set(i,alt);
    for(let j=0;j<4;j++){
     const slab=this.prop(alt,this.curbMat,(j%2)*.8,j*.45,0,1.3,.4,2.1);slab.rotation.y=j*.3;
     this.prop(alt,this.dark,(j%2)*.8,j*.45+.22,0,.08,.06,3);
    }
    this.mergeProps(alt);
    const pieces=new T.Group();this.world.scene.add(pieces);
    const concrete=new T.InstancedMesh(this.cube,this.curbMat,14),glass=new T.InstancedMesh(this.cube,this.glassMat,18);
    concrete.frustumCulled=glass.frustumCulled=false;pieces.add(concrete,glass);
    this.fractures.set(i,{group:pieces,concrete,glass});
   }
   const body=world.physics.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setEnabled(false));
   const container=h.kind.includes('container');
   world.physics.createCollider(R.ColliderDesc.cuboid(container?1.24:.84,container?1.3:.65,container?2.5:1).setTranslation(0,container?1.3:.65,0),body);
   this.solids.push(body);
   const piece=world.physics.createRigidBody(R.RigidBodyDesc.dynamic().setEnabled(false).setCcdEnabled(true));
   // The render surface and collision hull use the same fractured vertices.
   const fragment=new T.DodecahedronGeometry(1);
   const points=fragment.getAttribute('position');
   for(let j=0;j<points.count;j++){
    const x=points.getX(j),y=points.getY(j),z=points.getZ(j);
    const r=.97+.14*Math.sin(x*7+y*13+z*3+i);
    points.setXYZ(j,.34*x*r,.23*y*r,.30*z*r);
   }
   fragment.computeVertexNormals();
   const hull=R.ColliderDesc.convexHull(new Float32Array(points.array))??R.ColliderDesc.cuboid(.32,.22,.28);
   world.physics.createCollider(hull.setMass(75).setFriction(.82).setRestitution(.16),piece);
   const mesh=new T.Mesh(fragment,world.surfaces.concrete);mesh.castShadow=mesh.receiveShadow=true;
   mesh.visible=false;world.scene.add(mesh);
   this.rubble.push({body:piece,mesh,active:false});
   this.hazards.push(g);
  }
  for(const p of stops){
   const g=new T.Group();const x=baseX(p.s)+p.x;g.position.set(x,baseY(p.s),-p.s);
   this.prop(g,this.amber,0,0.02,0,2.4,0.04,5);
   this.prop(g,this.dark,-1.1,1.1,0,0.12,2.2,0.12);
   const person=new T.Group();g.add(person);this.people.push(person);
   const head=new T.Mesh(new T.SphereGeometry(0.19,10,8),this.lineMat);head.position.set(0,1.6,0);person.add(head);
   this.prop(person,this.stops.length%2?this.lineMat:this.amber,0,0.95,0,0.5,0.8,0.32);
   for(const side of [-1,1])this.prop(person,this.dark,side*0.14,0.38,0,0.18,0.7,0.22);
   for(const side of [-1,1])this.prop(person,this.dark,side*.33,1.12,0,.14,.55,.16);
   this.prop(person,this.lineMat,0,1.12,0,.52,.09,.34);
   this.label(g,p.name.toUpperCase(),0,2.4,0);this.world.scene.add(g);this.stops.push(g);
  }
  for(let i=0;i<2;i++){const g=new T.Group();this.world.scene.add(g);this.supplies.push(g);
   for(const side of [-1,1]){this.prop(g,side<0?this.amber:this.lineMat,side*3,0.06,0,2.2,0.12,4);this.label(g,side<0?'REPAIR':'GRIP',side*3,1.7,0);}
  }
 }
 private branchEdges(start:number,end:number,xAt:(s:number)=>number,active:(s:number)=>boolean,half:number){
  const vertices:number[]=[],indices:number[]=[];
  for(let s=start;s<end;s+=2){if(!active(s)||!active(s+2))continue;
   for(const side of [-1,1]){const n=vertices.length/3;
    for(const t of [s,s+2]){const x=xAt(t)+side*half,y=baseY(t);vertices.push(x,y,-t,x,y+0.65,-t);}
    indices.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+1,n,n+2,n+3,n+1);
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,this.curbMat);this.world.scene.add(mesh);
  this.world.physics.createCollider(R.ColliderDesc.trimesh(new Float32Array(vertices),new Uint32Array(indices)));
 }
 private branchStrip(start:number,end:number,xAt:(s:number)=>number,half:number){
  const vertices:number[]=[],indices:number[]=[];let previousWidth=0;
  for(let s=start;s<=end;s+=2){
   const n=vertices.length/3,{left,right}=branchSurfaceBounds(s,xAt(s),half),y=baseY(s),width=right-left;
   vertices.push(left,y,-s,right,y,-s);
   if(n>0&&previousWidth>0)indices.push(n-2,n-1,n);
   if(n>0&&width>0)indices.push(n-1,n+1,n);
   previousWidth=width;
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new T.Mesh(roadUV(geo),this.roadMat);mesh.receiveShadow=true;this.world.scene.add(mesh);
  this.world.physics.createCollider(R.ColliderDesc.trimesh(new Float32Array(vertices),new Uint32Array(indices)));
 }
 private label(g:T.Group,text:string,x:number,y:number,z:number){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#203640';ctx.fillRect(0,0,256,64);ctx.fillStyle='#ffdb83';ctx.font='bold 30px sans-serif';ctx.textAlign='center';ctx.fillText(text,128,43);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(1.8,0.45),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,z);g.add(m);
 }
 private strip(start:number,end:number,xAt:(s:number)=>number,width:number,active:(s:number)=>boolean=()=>true){
  const v:number[]=[],idx:number[]=[];let previous=false;
  for(let s=start;s<=end;s+=2){const x=xAt(s),y=baseY(s),n=v.length/3;v.push(x-width/2,y,-s,x+width/2,y,-s);
   if(previous&&active(s)){idx.push(n-2,n-1,n,n-1,n+1,n);}previous=active(s);
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(v,3));geom.setIndex(idx);geom.computeVertexNormals();
  const mesh=new T.Mesh(roadUV(geom),this.roadMat);mesh.receiveShadow=true;this.world.scene.add(mesh);
  this.world.physics.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(idx)).setFriction(0.7));
 }
 private chunk(start:number){
  const g=new T.Group();this.world.scene.add(g);this.chunks.push({s:start+110,group:g});
  const matrices:T.Matrix4[]=[],curbs:T.Matrix4[]=[];
  const matrix=(x:number,y:number,z:number,a:number,b:number,c:number,yaw=0)=>{const o=new T.Object3D();o.position.set(x,y,z);o.rotation.y=yaw;o.scale.set(a,b,c);o.updateMatrix();return o.matrix.clone();};
  const end=Math.min(FINISH+20,start+220);
  for(let s=start;s<end;s+=6){
   const x=baseX(s),y=baseY(s);matrices.push(matrix(x,y+0.025,-s,0.14,0.02,2.7));
  }
  const inst=(arr:T.Matrix4[],mat:T.Material)=>{if(!arr.length)return;const m=new T.InstancedMesh(this.cube,mat,arr.length);arr.forEach((v,i)=>m.setMatrixAt(i,v));m.receiveShadow=true;g.add(m);};
  inst(matrices,this.lineMat);inst(curbs,this.curbMat);
  // Curbs are continuous collision strips, sampled from the same centreline as the road.
  const verts:number[]=[],indices:number[]=[];
  for(let s=start;s<end;s+=2){const open=this.openJunction(s);
   for(const side of [-1,1]){if(side===1&&open||side===-1&&opening(s))continue;const n=verts.length/3;
    for(const t of [s,Math.min(end,s+2)]){const x=baseX(t)+side*6,y=baseY(t);verts.push(x,y,-t,x,y+0.7,-t);}
    indices.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+1,n,n+2,n+3,n+1);
   }
  }
  if(indices.length){
   const wall=new T.BufferGeometry();wall.setAttribute('position',new T.Float32BufferAttribute(verts,3));wall.setIndex(indices.filter((_,i)=>i%12<6));wall.computeVertexNormals();
   this.curbMat.side=T.DoubleSide;g.add(new T.Mesh(wall,this.curbMat));
  }
  if(indices.length)this.world.physics.createCollider(R.ColliderDesc.trimesh(new Float32Array(verts),new Uint32Array(indices)));
  if(start<2250&&end>1650)for(let s=Math.max(1650,start);s<Math.min(end,2250);s+=18){
   const x=baseX(s),y=baseY(s);this.prop(g,this.dark,x,y+5,-s,15,0.65,1);
   for(const side of [-1,1]){this.prop(g,this.dark,x+side*7,y+2.5,-s,0.7,5,1);this.prop(g,this.amber,x+side*6.6,y+3.5,-s+0.5,0.25,1.8,0.2);}
   if(s>=1800&&s<=2082){
    const next=baseX(s+18),yaw=Math.atan2(x-next,18),cx=(x+next)/2,cz=-s-9;
    for(const side of [-1,1]){
     for(let i=0;i<5;i++){
      const a=(i+.5)*Math.PI/10;
      const rib=this.prop(g,this.tunnelLiner,cx+side*(4.85+2.78*Math.cos(a)),y+4.05+2.78*Math.sin(a),cz,.18,.94,18.9);
      rib.rotation.order='YXZ';rib.rotation.y=yaw;rib.rotation.z=side*a;
     }
     for(const h of [2.1,2.32,2.54]){
      const conduit=this.prop(g,this.dark,cx+side*7.52,y+h,cz,.16,.11,18.7);conduit.rotation.y=yaw;
     }
    }
    const roof=this.prop(g,this.tunnelLiner,cx,y+7.2,cz,16,.55,18.8);roof.rotation.y=yaw;
    for(const side of [-1,1]){
     const wall=this.prop(g,this.tunnelLiner,cx+side*8,y+3.5,cz,.65,7.1,18.8);wall.rotation.y=yaw;
     const strip=this.prop(g,this.tunnelLight,cx+side*4.55,y+6.63,cz,.28,.15,10);strip.rotation.y=yaw;
     const panel=this.prop(g,this.amber,cx+side*7.6,y+1.05,cz,.13,.2,14);panel.rotation.y=yaw;
    }
   }
  }
  const propBatches=new Map<T.Material,T.Mesh[]>();
  for(const child of [...g.children])if(child instanceof T.Mesh&&!(child instanceof T.InstancedMesh)&&child.geometry===this.cube&&!Array.isArray(child.material)){
   const list=propBatches.get(child.material)??[];list.push(child);propBatches.set(child.material,list);
  }
  for(const [mat,list] of propBatches){const batch=new T.InstancedMesh(this.cube,mat,list.length);
   list.forEach((m,i)=>{m.updateMatrix();batch.setMatrixAt(i,m.matrix);g.remove(m);});batch.receiveShadow=true;g.add(batch);
  }
 }
 private openJunction(s:number){
  return forks.some(f=>s>f.start-15&&s<f.end+15&&branchOffset(s,f.start,f.end,f.offset)<=16)
   ||(s>2375&&s<2585&&gateBypassOffset(s)<=11)
   ||(s>3075&&s<3315&&branchOffset(s,3090,3300,22)<=14);
 }
 private gateLift=0;
 update(run:Run,dt:number,reduced=false,low=false){
  for(const c of this.chunks)c.group.visible=Math.abs(c.s-run.s)<(low?320:500);
  this.gateLift=T.MathUtils.damp(this.gateLift,run.gate==='open'?1:0,5,dt);
  this.gate.position.y=this.gateLift*4;this.gate.visible=this.gateLift<0.99;this.gateBody.setEnabled(run.gate!=='open');
  const serviceOpen=run.passengers.aboard.includes('Noah');this.serviceGate.visible=!serviceOpen;this.serviceBody.setEnabled(!serviceOpen);
  this.stops.forEach((g,i)=>{g.visible=Math.abs(stops[i].s-run.s)<220&&!run.passengers.aboard.includes(stops[i].name);});
  this.people.forEach((g,i)=>{const t=run.passengers.holding===stops[i].name?Math.min(1,run.passengers.elapsed/1.2):0;g.position.x=t*1.9;g.position.y=Math.sin(t*Math.PI)*0.12;});
  this.supplies.forEach((g,i)=>{const s=supplyPosition(i,run.seed);g.position.set(baseX(s),baseY(s),-s);g.visible=!run.resources.used.has(i)&&Math.abs(s-run.s)<180;});
  this.hazards.forEach((g,i)=>{
   const h=run.director.event(i,run.choices)!;const d=h.s-run.s;
   g.visible=d<170&&d>-25&&(!run.director.triggered.has(i)||d<=0);
   const solid=this.solids[i],piece=this.rubble[i];
   const physical=g.visible&&!/Storm|water|surge/.test(h.kind);
   if(!physical){
    if(solid.isEnabled())solid.setEnabled(false);
    if(piece.active){piece.body.setEnabled(false);piece.mesh.visible=piece.active=false;}
   }
   const fracture=this.fractures.get(i);
   if(!g.visible){if(fracture)fracture.group.visible=false;return;}
   const x=baseX(h.s)+(h.lane*3)+(run.choices.first==='flooded'?branchOffset(h.s,850,1450,38):0)+(run.choices.second==='coast'?branchOffset(h.s,1650,2250,42):0);
   const t=Math.max(0,Math.min(1,(125-d)/65-h.delay));
   const alt=this.alternates.get(i);
   if(alt){
    const falling=h.kind==='Falling concrete structures';
    for(const child of g.children)child.visible=child===alt?falling:!falling;
   }
   if(fracture){
    fracture.group.visible=t>.08&&d> -25&&(!alt||alt.visible);
    fracture.group.position.set(x,baseY(h.s),-h.s);
    if(fracture.group.visible){
     for(let kind=0;kind<2;kind++){
      const isGlass=kind===1,mesh=isGlass?fracture.glass:fracture.concrete;
      for(let j=0;j<mesh.count;j++){
       const n=i*71+j*13+(isGlass?97:0),u=Math.max(0,Math.min(1,(t-.08-j%4*.025)/.82));
       const pose=this.fragmentPose,spread=1+u*5;
       pose.position.set((seeded(n)-.5)*spread*2,Math.max(.08,(4+seeded(n+1)*4)*(1-u*u)),
        (seeded(n+2)-.5)*spread*2);
       pose.rotation.set(u*5+n,u*3+n*.4,u*4);
       if(isGlass)pose.scale.set(.12+seeded(n+3)*.16,.025,.18+seeded(n+4)*.2);
       else pose.scale.set(.18+seeded(n+3)*.35,.12+seeded(n+4)*.22,.22+seeded(n+5)*.36);
       pose.updateMatrix();mesh.setMatrixAt(j,pose.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
     }
    }
   }
   if(h.kind.includes('water')||h.kind.includes('surge')){g.position.set(x,baseY(h.s)-0.2+(1-t)*-0.6,-h.s);g.rotation.z=0;}
   else if(h.kind.includes('Storm')){g.position.set(x,baseY(h.s),-h.s);g.rotation.z=0;}
   else if(h.kind.includes('container')||h.kind.includes('crane')){g.position.set(x+h.lane*(1-t)*6,baseY(h.s),-h.s);g.rotation.z=0;}
   else{g.position.set(x,baseY(h.s)+(1-t)*9,-h.s);g.rotation.z=(1-t)*0.65;}
   if(physical){
    if(!solid.isEnabled()){solid.setTranslation(g.position,true);solid.setRotation(g.quaternion,true);solid.setEnabled(true);}
    solid.setNextKinematicTranslation(g.position);solid.setNextKinematicRotation(g.quaternion);
    if(!piece.active&&t>.65&&d>0){
     piece.active=piece.mesh.visible=true;piece.body.setEnabled(true);
     piece.body.setTranslation({x:x+h.lane*1.3,y:baseY(h.s)+3,z:-h.s+2},true);
     piece.body.setRotation({x:0,y:0,z:0,w:1},true);
     piece.body.setLinvel({x:0,y:-2,z:0},true);piece.body.setAngvel({x:1,y:0,z:.5},true);
    }
    if(piece.active){piece.mesh.position.copy(piece.body.translation());piece.mesh.quaternion.copy(piece.body.rotation());}
   }
  });
 }
 reset(){this.solids.forEach(body=>body.setEnabled(false));this.rubble.forEach(p=>{p.active=p.mesh.visible=false;p.body.setEnabled(false);});this.gateLift=0;this.gate.position.y=0;this.gateBody.setEnabled(true);this.serviceBody.setEnabled(true);}
}

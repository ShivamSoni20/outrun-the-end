import * as T from 'three';
import {Part} from '../gameplay/systems';

export class PartRelease {
 private pieces:{object:T.Object3D;origin:T.Vector3;velocity:T.Vector3;age:number}[]=[];
 constructor(private scene:T.Scene){}
 begin(car:T.Object3D,part:Part){
  if(part==='doors')return;
  car.updateMatrixWorld(true);
  const names=part==='struts'?['Strut_L','Strut_R']:part==='battery'?['Battery']:['Turbo'];
  for(const name of names){const node=car.getObjectByName(name);if(!node)continue;
   const object=node.clone(true),origin=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3();
   node.matrixWorld.decompose(origin,q,scale);object.position.copy(origin);object.quaternion.copy(q);object.scale.copy(scale);
   const backward=new T.Vector3(0,0,7).applyQuaternion(car.quaternion);backward.y=2;
   this.scene.add(object);this.pieces.push({object,origin,velocity:backward,age:0});
  }
 }
 update(dt:number){
  for(const p of [...this.pieces]){p.age+=dt;p.object.position.copy(p.origin).addScaledVector(p.velocity,p.age);p.object.position.y-=4.9*p.age*p.age;p.object.rotateX(dt*3);
   if(p.age>1.1){this.scene.remove(p.object);this.pieces.splice(this.pieces.indexOf(p),1);}
  }
 }
 clear(){for(const p of this.pieces)this.scene.remove(p.object);this.pieces=[];}
}

export class VehicleEffects {
 private group=new T.Group();private smoke:T.Mesh[]=[];private sparks:T.Mesh[]=[];
 private cracks=new T.Group();
 private hood:T.Object3D|undefined;private bumper:T.Object3D|undefined;
 private hoodRotation=new T.Euler();private bumperPosition=new T.Vector3();
 constructor(car:T.Object3D){
  this.hood=car.getObjectByName('Hood');this.bumper=car.getObjectByName('Bumper');
  if(this.hood)this.hoodRotation.copy(this.hood.rotation);
  if(this.bumper)this.bumperPosition.copy(this.bumper.position);
  car.add(this.group);this.group.add(this.cracks);
  const crackMat=new T.MeshBasicMaterial({color:0xb6c5c5,transparent:true,opacity:0.7});
  for(let i=0;i<6;i++){
   const line=new T.Mesh(new T.PlaneGeometry(0.19,0.012),crackMat);
   line.position.set(-0.42+i*0.12,1.23,-0.94);line.rotation.z=i*0.47;line.rotation.x=-0.5;this.cracks.add(line);
  }
  const smokeMat=new T.MeshBasicMaterial({color:0x43505a,transparent:true,opacity:0.28,depthWrite:false});
  const sparkMat=new T.MeshBasicMaterial({color:0xffad38});
  const smokeGeo=new T.IcosahedronGeometry(1,1),sparkGeo=new T.BoxGeometry(0.025,0.025,0.22);
  for(let i=0;i<12;i++){const m=new T.Mesh(smokeGeo,smokeMat);this.group.add(m);this.smoke.push(m);}
  for(let i=0;i<10;i++){const m=new T.Mesh(sparkGeo,sparkMat);this.group.add(m);this.sparks.push(m);}
 }
 update(hp:number,time:number,reduced:boolean){
  if(this.hood){this.hood.rotation.copy(this.hoodRotation);if(hp<=60){this.hood.rotation.x+=0.035;this.hood.rotation.z+=0.025;}}
  if(this.bumper){this.bumper.position.copy(this.bumperPosition);if(hp<=40){this.bumper.position.z-=0.12;this.bumper.position.y-=0.05;}}
  this.cracks.visible=hp<=60;
  this.smoke.forEach((m,i)=>{m.visible=hp<=20||hp<=40&&i<5;const t=(time*0.5+i/12)%1;m.position.set(Math.sin(i*8)*0.5+t*0.3,0.95+t*1.7,-1.5+t*1.9);m.scale.setScalar(0.05+t*0.32);});
  this.sparks.forEach((m,i)=>{m.visible=hp<=20&&!reduced;const t=(time*2+i/10)%1;m.position.set(Math.sin(i*9)*t,0.6+t*(1-t)*2,-1.9+t*1.4);m.rotation.y=i;});
 }
}

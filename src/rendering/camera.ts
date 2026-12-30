import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {Run} from '../core/rules';
import {CarPhysics} from '../vehicle/physics';
import {World} from '../world/world';

export type CameraMode='chase'|'hood'|'rear';
export class CameraRig {
 mode:CameraMode='chase';garageView=0;inspection=0;transition=0;distance=6.4;showcase=false;compare=false;
 private roll=0;
 private velocity=new T.Vector3();private desired=new T.Vector3();private aim=new T.Vector3();
 private origin=new T.Vector3();private rayDir=new T.Vector3();private look=new T.Vector3();
 private up=new T.Vector3(0,1,0);private forward=new T.Vector3();private right=new T.Vector3();
 private previousPhase='';private lastCar=new T.Vector3();private orbit=0;private landing=0;
 private resultAge=0;private resultStart=new T.Vector3();
 constructor(readonly camera:T.PerspectiveCamera,private world:World){}
 get elapsed(){return this.resultAge;}
 get arriving(){return this.resultAge<9;}
 skip(){this.resultAge=9;}
 sensitivity=1;
 snap(){this.previousPhase='';}
 cycle(){this.snap();this.mode=this.mode==='chase'?'hood':this.mode==='hood'?'rear':'chase';return this.mode;}
 reset(){this.mode='chase';this.compare=false;this.velocity.set(0,0,0);this.previousPhase='';this.orbit=0;this.landing=0;this.resultAge=0;}
 land(speed:number){this.landing=Math.min(1,Math.max(this.landing,Math.abs(speed)/10));}
 update(dt:number,run:Run,car:T.Object3D,chassis:CarPhysics,reduced:boolean,shake:number){
  const pos=car.position,yaw=car.rotation.y,speed=Math.abs(chassis.speed);
  this.forward.set(-Math.sin(yaw),0,-Math.cos(yaw));this.right.set(Math.cos(yaw),0,-Math.sin(yaw));
  let fov=60;
  if(run.phase==='garage'||run.phase==='results'){
   if(run.phase==='results'&&!reduced)this.orbit+=dt*.20;
   this.transition=reduced?0:T.MathUtils.damp(this.transition,0,6,dt);
   const distance=run.phase==='garage'?this.distance:6.4;
   if(this.showcase&&!reduced&&run.phase==='garage')this.inspection+=dt*.24;
   const angle=run.phase==='garage'?[.72,2.35,1.55][this.garageView]+this.inspection+this.transition:1.9+this.orbit;
   this.desired.copy(pos).addScaledVector(this.forward,Math.cos(angle)*distance).addScaledVector(this.right,Math.sin(angle)*distance);
   this.desired.y=pos.y+2.15;
   // Offset the subject into the right half of the garage composition.
   this.aim.copy(pos);this.aim.y+=.78;
   if(run.phase==='results'&&run.record){
    if(this.previousPhase!=='results'){this.resultAge=0;this.resultStart.copy(this.camera.position);if(this.resultStart.distanceTo(pos)>25)this.resultStart.copy(pos).add(new T.Vector3(0,3,8));}
    this.resultAge+=dt;
    const t=T.MathUtils.smoothstep(this.resultAge,0,9);
    if(!reduced&&t<1){
     this.desired.copy(pos).addScaledVector(this.forward,-6+t*8).addScaledVector(this.right,3+t*5);
     this.desired.y=pos.y+2.5+Math.sin(t*Math.PI)*7;
     this.desired.lerpVectors(this.resultStart,this.desired,t);
     this.aim.addScaledVector(this.forward,Math.sin(t*Math.PI)*12).addScaledVector(this.right,-t*2);
    }
   }
   if(run.phase==='garage'||run.phase==='results'&&(!this.arriving||reduced)){
    this.rayDir.subVectors(this.aim,this.desired).normalize();
    this.right.crossVectors(this.rayDir,this.up).normalize();this.aim.addScaledVector(this.right,this.camera.aspect<1?0:-1.55);
    if(run.phase==='garage'&&this.camera.aspect<1){
     this.aim.y+=1.4;
     fov=82;
    }
   }
  }else if(this.mode==='hood'){
   this.desired.copy(pos).addScaledVector(this.forward,1.2);this.desired.y+=1.18;
   this.aim.copy(pos).addScaledVector(this.forward,15);this.aim.y+=1.05;fov=68;
  }else{
   const reverse=this.mode==='rear';
   this.desired.copy(pos).addScaledVector(this.forward,reverse?6.5:-6.9-speed*.035)
    .addScaledVector(this.right,reverse?0:-chassis.steering*(.45+speed*.009));
   this.desired.y+=reverse?2.5:2.7+speed*.013;
   this.aim.copy(pos).addScaledVector(this.forward,reverse?-6:7+speed*.18)
    .addScaledVector(this.right,-chassis.steering*.45);
   this.aim.y+=1.0;fov=run.turboTime>0?85:T.MathUtils.lerp(60,83,T.MathUtils.clamp(speed/90,0,1));
   this.origin.copy(pos);this.origin.y+=1.15;this.rayDir.subVectors(this.desired,this.origin);
   const length=this.rayDir.length();this.rayDir.normalize();
   const hit=this.world.physics.castRay(new R.Ray(this.origin,this.rayDir),length,true,undefined,undefined,undefined,chassis.body);
   if(hit)this.desired.copy(this.origin).addScaledVector(this.rayDir,Math.max(.5,hit.timeOfImpact-.22));
  }
  const changed=this.previousPhase!==run.phase||this.lastCar.distanceToSquared(pos)>900;
  if(changed||reduced){this.camera.position.copy(this.desired);this.velocity.set(0,0,0);this.look.copy(this.aim);}
  else{
   // Analytic critically damped spring, stable across variable render rates.
   if(run.phase==='driving'){this.rayDir.subVectors(pos,this.lastCar);this.camera.position.add(this.rayDir);this.look.add(this.rayDir);}
   const omega=run.phase==='garage'?5:10*this.sensitivity,e=Math.exp(-omega*dt);
   for(const axis of ['x','y','z'] as const){
    const x=this.camera.position[axis]-this.desired[axis],v=this.velocity[axis],q=(v+omega*x)*dt;
    this.camera.position[axis]=this.desired[axis]+(x+q)*e;this.velocity[axis]=(v-omega*q)*e;
   }
   this.look.lerp(this.aim,1-Math.exp(-dt*10));
  }
  if(run.phase==='driving'&&this.mode!=='hood'){
   this.rayDir.subVectors(this.camera.position,this.origin);
   const length=this.rayDir.length();this.rayDir.normalize();
   const hit=this.world.physics.castRay(new R.Ray(this.origin,this.rayDir),length,true,undefined,undefined,undefined,chassis.body);
   if(hit){this.camera.position.copy(this.origin).addScaledVector(this.rayDir,Math.max(.2,hit.timeOfImpact-.25));this.velocity.setScalar(0);}
   this.camera.position.y=Math.max(this.camera.position.y,pos.y+1.65);
  }
  this.camera.lookAt(this.look);
  if(!reduced&&run.phase==='driving'&&this.mode==='chase'){
   this.camera.rotateX(-this.landing*.035*shake);
   this.camera.rotateZ(Math.sin(this.landing*12)*this.landing*.008*shake);
  }
  this.landing*=Math.exp(-dt*9);
  this.roll=reduced||changed||run.phase!=='driving'?0:T.MathUtils.damp(this.roll,-chassis.steering*.009*shake,7,dt);
  this.camera.rotateZ(this.roll);
  this.camera.fov=T.MathUtils.damp(this.camera.fov,fov,5,dt);this.camera.updateProjectionMatrix();
  this.previousPhase=run.phase;this.lastCar.copy(pos);
 }
}

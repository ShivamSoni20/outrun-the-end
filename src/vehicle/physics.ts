import {driveForce,resistance} from './drivetrain';
import {surface,traction,field} from '../world/ground';
function wheel(){return {contact:false,normal:new T.Vector3(),lastTravel:0,lastAngle:0,travel:0,velocity:0,spin:0,previous:0,angle:0,grip:1,surface:'DRY_ASPHALT' as keyof typeof traction};}
import R from '@dimforge/rapier3d-compat';
import * as T from 'three';
import {Run,heading,roadY,routeX} from '../core/rules';
import {World} from '../world/world';
import {Input} from './input';
import {navigationX,pathHeading,baseX} from '../world/routes';
import {hazards} from '../gameplay/systems';
export function recoveryStation(s:number){
 let t=Math.max(5,s-14);
 if(t>=350&&t<=402)t=340;
 while(hazards.some(h=>Math.abs(h.s-t)<14))t-=5;
 return Math.max(5,t);
}
export class CarPhysics {
 wheels=Array.from({length:4},wheel);radius=.38;sport=false;trackHalf=.82;axles=[-1.35,1.35];grip=1;pitch=0;
 previousYaw=0;spin=0;previousSpin=0;epoch=0;
 private history:{s:number,x:number,y:number,yaw:number,route:string}[]=[];
 private stable=0;
 private ray=new R.Ray({x:0,y:0,z:0},{x:0,y:-1,z:0});

 body:R.RigidBody; yaw=0; steering=0; speed=0; grounded=0; jumped=false; previous=new T.Vector3(); current=new T.Vector3(); safe=5; impact=0;
 constructor(public world:World){this.body=world.physics.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,0.9,-5).setLinearDamping(.015).setCcdEnabled(true).enabledRotations(false,true,false));world.physics.createCollider(R.ColliderDesc.cuboid(0.82,0.25,1.9).setTranslation(0,0.55,0).setMass(1150).setFriction(0).setRestitution(0),this.body);this.reset();}
 reset(s=5,bypass=false){this.yaw=heading(s,bypass);this.body.setTranslation({x:routeX(s,bypass),y:roadY(s)+0.02,z:-s},true);this.body.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),this.yaw),true);this.body.setLinvel({x:0,y:0,z:0},true);this.body.setAngvel({x:0,y:0,z:0},true);this.previous.copy(this.body.translation());this.current.copy(this.previous);this.speed=0;this.steering=0;this.jumped=false;this.wheels=Array.from({length:4},wheel);this.grip=1;this.pitch=0;this.safe=s;this.history=[];this.previousYaw=this.yaw;this.previousSpin=this.spin=0;this.epoch++;this.grounded=0;this.stable=0;}
 private pose(s:number,run:Run){
  const xAt=(t:number)=>t<660?routeX(t,run.route==='bypass'):navigationX(t,run.choices,run.gate);
  return {s,x:xAt(s),y:roadY(s)+.02,yaw:-Math.atan2(xAt(s+.2)-xAt(s-.2),.4),route:[run.route,run.choices.first,run.choices.second,run.gate,run.choices.service].join('/')};
 }
 recover(run:Run){
  const limit=recoveryStation(run.s-(run.turboTime>0?14:0)),fallback=this.pose(limit,run);
  const candidates=this.history.slice().reverse().filter(p=>p.route===fallback.route&&p.s<=limit&&p.s>=limit-15);
  for(let t=limit;t>=5;t-=4)if(!(t>350&&t<403)&&!hazards.some(h=>Math.abs(h.s-t)<14))candidates.push(this.pose(t,run));
  const pose=candidates.find(p=>{
   const ray=new R.Ray({x:p.x,y:p.y+1,z:-p.s},{x:0,y:-1,z:0});
   const support=this.world.physics.castRay(ray,1.25,true,undefined,undefined,undefined,this.body);
   return support&&support.timeOfImpact>.8&&!this.world.physics.intersectionWithShape({x:p.x,y:p.y+.8,z:-p.s},new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,p.yaw),new R.Cuboid(1,.64,2.2),undefined,undefined,undefined,this.body);
  });
  if(!pose)return;
  if(!run.command({type:'recover'}))return;
  run.turboTime=0;this.reset(pose.s);this.previousYaw=this.yaw=pose.yaw;
  this.body.setTranslation({x:pose.x,y:pose.y,z:-pose.s},true);
  this.body.setRotation(new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,this.yaw),true);
  this.current.copy(this.body.translation());this.previousYaw=this.yaw;this.previousSpin=this.spin;this.previous.copy(this.current);
  run.context(pose.s,pose.x,0);run.tell('Back on road · 3 seconds lost');
 }
 step(dt:number,input:Input,run:Run){this.previousYaw=this.yaw;this.previousSpin=this.spin;this.previous.copy(this.current);const pos=this.body.translation();const s=-pos.z;const velocity=this.body.linvel();const forward=new T.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw));const lateral=new T.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw));this.speed=velocity.x*forward.x+velocity.z*forward.z;
 const turn=(input.down('KeyA','ArrowLeft')?1:0)-(input.down('KeyD','ArrowRight')?1:0);this.steering=T.MathUtils.damp(this.steering,turn,turn?8:12,dt);const drift=input.down('Space');const steerRate=(1.52/(1+Math.abs(this.speed)*.047+this.speed*this.speed*.00054))*(run.struts?1:0.85);if(Math.abs(this.speed)>0.8)this.yaw+=this.steering*this.grip*steerRate*dt*Math.sign(this.speed)*(this.grounded?1:0.2);
 const bypass=run.route==='bypass';if(bypass&&s>310&&s<475&&!turn){const look=8;const desired=-Math.atan2(routeX(s+look,true)-pos.x,look);this.yaw=T.MathUtils.damp(this.yaw,desired,12,dt);}else if(run.decided&&!bypass&&s>335&&s<450&&!turn){const targetX=routeX(s);const desired=heading(s)-Math.atan2((targetX-pos.x)*0.8,Math.max(12,Math.abs(this.speed)));this.yaw=T.MathUtils.damp(this.yaw,desired,7,dt);}
 if(run.mode==='full'&&s>660&&!turn&&Math.abs(pos.x-navigationX(s,run.choices,run.gate))<6){
  const branch=(run.choices.first==='flooded'&&s>=850&&s<=1450)||(run.choices.second==='coast'&&s>=1650&&s<=2250)||(run.gate==='bypass'&&s>=2370&&s<=2580)||(run.choices.service&&s>=3090&&s<=3300);
  if(branch){const desired=-Math.atan2(navigationX(s+8,run.choices,run.gate)-pos.x,8);this.yaw=T.MathUtils.damp(this.yaw,desired,12,dt);}
  else {
   // Returning the steering to neutral follows the road's tangent while retaining the chosen lane.
   const tangent=-Math.atan2(navigationX(s+0.2,run.choices,run.gate)-navigationX(s-0.2,run.choices,run.gate),0.4);
   this.yaw=T.MathUtils.damp(this.yaw,tangent,5,dt);
  }
 }
 this.body.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),this.yaw),true);this.body.setAngvel({x:0,y:0,z:0},true);
 this.grounded=0;let spring=0,index=0,total=0;for(const x of [-this.trackHalf,this.trackHalf])for(const z of this.axles){const ray=this.ray;
 ray.origin.x=pos.x+x*Math.cos(this.yaw)+z*Math.sin(this.yaw);
 ray.origin.y=pos.y+.85;ray.origin.z=pos.z+z*Math.cos(this.yaw)-x*Math.sin(this.yaw);
 const hit=this.world.physics.castRayAndGetNormal(ray,1.3,true,undefined,undefined,undefined,this.body);
 const w=this.wheels[index++];w.lastTravel=w.travel;w.lastAngle=w.angle;w.contact=!!hit;w.angle=z<0?this.steering*Math.min(.52,Math.atan2(2.65*steerRate,Math.max(1,Math.abs(this.speed)))):0;
 const travel=hit?T.MathUtils.clamp(.85-hit.timeOfImpact,-.12,.075):-.12;
 w.velocity=(travel-w.travel)/dt;
 w.travel=T.MathUtils.damp(w.travel,travel,hit?90:24,dt);
 if(hit){
  w.normal.copy(hit.normal);this.grounded++;
  w.surface=this.world.ground.has(hit.collider.handle)?surface(baseX(-ray.origin.z)-ray.origin.x):
   (run.choices.first==='flooded'&&s>850&&s<1450||s>2850?'WET_ASPHALT':'DRY_ASPHALT');
  w.grip=traction[w.surface];total+=w.grip;
  spring+=Math.max(0,(1.06-hit.timeOfImpact)*15000-velocity.y*1700+T.MathUtils.clamp(w.velocity,-1,1)*180);
 }}
 if(this.grounded)this.grip=T.MathUtils.damp(this.grip,total/this.grounded,12,dt);
  this.body.resetForces(true);if(this.grounded)this.body.addForce({x:0,y:spring,z:0},true);
 let acceleration=0;if(input.down('KeyW','ArrowUp'))acceleration=driveForce(this.speed,this.sport)*(run.hp<=20?0.85:run.hp<=40?0.9:run.hp<=60?0.95:1);if(input.down('KeyS','ArrowDown'))acceleration=this.speed>0.5?-13.4:-4.8;
 if(run.mode==='full'&&run.choices.first==='flooded'&&s>850&&s<1450&&acceleration>0)acceleration*=0.82;
 const boosting=run.turbo&&input.down('ShiftLeft','ShiftRight')&&run.boost>0&&acceleration>0;if(boosting){acceleration+=8;run.boost=Math.max(0,run.boost-dt*0.16);}else if(run.turbo)run.boost=Math.min(1,run.boost+dt*0.065);
 if(run.turboTime>0)acceleration+=42;
 const wet=run.mode==='full'&&((run.choices.first==='flooded'&&s>=850&&s<=1450)||s>2850);
 this.pitch=T.MathUtils.damp(this.pitch,acceleration<0&&this.speed>1?-.025:acceleration>0?.012:0,7,dt);
 acceleration*=this.grip;
 const drag=resistance(this.speed,this.grip);
 const limit=run.turboTime>0?100:boosting?95:this.sport?90.3:65;
 // Lifting off above a limit must never instantly truncate the velocity.
 if(this.speed>=limit&&acceleration>0)acceleration=0;
 const net=acceleration-drag-(drift?this.speed*.42:0);
 let speed=Math.max(-10,this.speed+net*dt);
 if(!this.grounded)speed=this.speed;
 const slip=velocity.x*lateral.x+velocity.z*lateral.z;const grip=Math.exp(-(drift?1.8:wet?9*run.resources.wetGrip:9*this.grip)*dt);forward.set(-Math.sin(this.yaw),0,-Math.cos(this.yaw));lateral.set(Math.cos(this.yaw),0,-Math.sin(this.yaw));
 const wind=run.mode==='full'?(run.choices.second==='coast'&&s>1650&&s<2250?2.5:s>2850&&s<3300?1.5:0)*Math.sin(s/85)*dt:0;
 this.body.setLinvel({x:forward.x*speed+lateral.x*(slip*grip+wind),y:velocity.y,z:forward.z*speed+lateral.z*(slip*grip+wind)},true);
 if(run.route==='jump'&&!this.jumped&&s>=359&&s<390){this.jumped=true;this.body.setLinvel({x:forward.x*Math.max(22,speed),y:7.3,z:forward.z*Math.max(22,speed)},true);}
 this.world.physics.timestep=dt;this.world.physics.step();this.current.copy(this.body.translation());this.impact=0;
 const distance=(this.current.x-pos.x)*forward.x+(this.current.z-pos.z)*forward.z;
 this.spin+=distance/this.radius;
 // Outside tires travel a longer arc than inside tires.
 const yawStep=Math.atan2(Math.sin(this.yaw-this.previousYaw),Math.cos(this.yaw-this.previousYaw));
 for(let i=0;i<this.wheels.length;i++){
  const w=this.wheels[i];
  const arc=distance+(i<2?-1:1)*this.trackHalf*yawStep;
  w.previous=w.spin;w.spin+=arc/this.radius*(drift&&i%2===1?1.04:1);
 }
 const chassisCollider=this.body.collider(0);
 this.world.physics.contactPairsWith(chassisCollider,other=>{
  this.world.physics.contactPair(chassisCollider,other,manifold=>{
   if(!manifold.numContacts())return;const n=manifold.normal();
   const obstacle=other.parent();
   if(Math.abs(n.y)>0.65&&(!obstacle||obstacle.isFixed()))return;
   const v=obstacle?.linvel()??{x:0,y:0,z:0};
   const impact=Math.abs((velocity.x-v.x)*n.x+(velocity.y-v.y)*n.y+(velocity.z-v.z)*n.z)*(obstacle?.isDynamic()?.42:1);
   this.impact+=run.hit(impact,other.handle);
  });
 });
 const pose=this.pose(s,run),offset=Math.abs(pos.x-pose.x);
 const off=field(s)&&pos.x<baseX(s)-9&&pos.x>baseX(s)-70;
 if(off){pose.x=pos.x;pose.y=pos.y;pose.yaw=this.yaw;}
 const stable=this.grounded===4&&Math.abs(velocity.y)<1&&Math.abs(pos.y-pose.y)<.2&&(offset<2.8||off)&&this.speed>1&&Math.cos(this.yaw-pose.yaw)>.9&&!this.impact;
 this.stable=stable?this.stable+dt:0;
 if(this.stable>.25&&!(s>350&&s<403)&&!hazards.some(h=>Math.abs(h.s-s)<14)&&s-(this.history.at(-1)?.s??0)>4){
  this.history.push(pose);if(this.history.length>16)this.history.shift();
 }
 if(pos.y<-4.8||!Number.isFinite(pos.y))this.recover(run);
 }
}

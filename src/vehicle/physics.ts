import R from '@dimforge/rapier3d-compat';
import * as T from 'three';
import {Run,heading,roadY,routeX} from '../core/rules';
import {World} from '../world/world';
import {Input} from './input';
export class CarPhysics {
 body:R.RigidBody; yaw=0; steering=0; speed=0; grounded=0; jumped=false; previous=new T.Vector3(); current=new T.Vector3(); safe=5; impact=0;
 constructor(public world:World){this.body=world.physics.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,0.9,-5).setLinearDamping(0.1).setCcdEnabled(true).enabledRotations(false,true,false));world.physics.createCollider(R.ColliderDesc.cuboid(0.82,0.25,1.9).setTranslation(0,0.55,0).setMass(1150).setFriction(0).setRestitution(0),this.body);this.reset();}
 reset(s=5,bypass=false){this.yaw=heading(s,bypass);this.body.setTranslation({x:routeX(s,bypass),y:roadY(s)+0.02,z:-s},true);this.body.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),this.yaw),true);this.body.setLinvel({x:0,y:0,z:0},true);this.body.setAngvel({x:0,y:0,z:0},true);this.previous.copy(this.body.translation());this.current.copy(this.previous);this.speed=0;this.steering=0;this.jumped=false;this.safe=s;}
 recover(run:Run){if(run.recover())this.reset(run.decided?455:this.safe,run.route==='bypass');}
 step(dt:number,input:Input,run:Run){this.previous.copy(this.current);const pos=this.body.translation();const s=-pos.z;const velocity=this.body.linvel();const forward=new T.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw));const lateral=new T.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw));this.speed=velocity.x*forward.x+velocity.z*forward.z;
 const turn=(input.down('KeyA','ArrowLeft')?1:0)-(input.down('KeyD','ArrowRight')?1:0);this.steering=T.MathUtils.damp(this.steering,turn,7,dt);const drift=input.down('Space');const steerRate=(1.3/(1+Math.abs(this.speed)*0.045))*(run.struts?1:0.85);if(Math.abs(this.speed)>0.8)this.yaw+=this.steering*steerRate*dt*Math.sign(this.speed)*(this.grounded?1:0.2);
 const bypass=run.route==='bypass';if(bypass&&s>310&&s<475&&!turn){const look=8;const desired=-Math.atan2(routeX(s+look,true)-pos.x,look);this.yaw=T.MathUtils.damp(this.yaw,desired,12,dt);}else if(run.decided&&!bypass&&s>335&&s<450&&!turn){const targetX=routeX(s);const desired=heading(s)-Math.atan2((targetX-pos.x)*0.8,Math.max(12,Math.abs(this.speed)));this.yaw=T.MathUtils.damp(this.yaw,desired,7,dt);}
 this.body.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),this.yaw),true);this.body.setAngvel({x:0,y:0,z:0},true);
 this.grounded=0;let spring=0;for(const x of [-0.82,0.82])for(const z of [-1.35,1.35]){const v=new T.Vector3(x,0.85,z).applyAxisAngle(new T.Vector3(0,1,0),this.yaw).add(new T.Vector3(pos.x,pos.y,pos.z));const ray=new R.Ray(v,{x:0,y:-1,z:0});const hit=this.world.physics.castRay(ray,1.3,true,undefined,undefined,undefined,this.body);if(hit){this.grounded++;spring+=Math.max(0,(1.06-hit.timeOfImpact)*15000-velocity.y*1700);}}
 this.body.resetForces(true);if(this.grounded)this.body.addForce({x:0,y:spring,z:0},true);
 let acceleration=0;if(input.down('KeyW','ArrowUp'))acceleration=11*(run.hp<=20?0.85:run.hp<=40?0.9:run.hp<=60?0.95:1);if(input.down('KeyS','ArrowDown'))acceleration=this.speed>0.5?-23:-6;
 const boosting=input.down('ShiftLeft','ShiftRight')&&run.boost>0&&acceleration>0;if(boosting){acceleration+=8;run.boost=Math.max(0,run.boost-dt*0.16);}else run.boost=Math.min(1,run.boost+dt*0.065);
 const drag=this.speed*0.035+this.speed*Math.abs(this.speed)*0.0035;let speed=T.MathUtils.clamp(this.speed+(acceleration-drag-(drift?this.speed*0.5:0))*dt,-8,55.6);if(!this.grounded)speed=this.speed;
 const slip=velocity.x*lateral.x+velocity.z*lateral.z;const grip=Math.exp(-(drift?1.8:9)*dt);forward.set(-Math.sin(this.yaw),0,-Math.cos(this.yaw));lateral.set(Math.cos(this.yaw),0,-Math.sin(this.yaw));this.body.setLinvel({x:forward.x*speed+lateral.x*slip*grip,y:velocity.y,z:forward.z*speed+lateral.z*slip*grip},true);
 if(run.route==='jump'&&!this.jumped&&s>=359){this.jumped=true;this.body.setLinvel({x:forward.x*Math.max(22,speed),y:7.3,z:forward.z*Math.max(22,speed)},true);}
 this.world.physics.timestep=dt;this.world.physics.step();this.current.copy(this.body.translation());const after=this.body.linvel();const dv=Math.hypot(after.x-velocity.x,after.z-velocity.z);this.impact=run.hit(dv,1);
 if(this.grounded>=3&&s<305&&Math.abs(pos.x-routeX(s))<4)this.safe=Math.max(5,s-5);
 if(pos.y<-8||Math.abs(pos.x-routeX(s,bypass))>55)this.recover(run);
 }
}



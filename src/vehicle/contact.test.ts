import R from '@dimforge/rapier3d-compat';
import {beforeAll,it,expect} from 'vitest';
import {CarPhysics} from './physics';
import {Run} from '../core/rules';
import type {World} from '../world/world';
import type {Input} from './input';
import {buildGround,elevation} from '../world/ground';
import {baseX} from '../world/routes';
import {Scene} from 'three';

beforeAll(async()=>{await R.init()});
const idle={down:()=>false} as unknown as Input;
function setup(){
 const physics=new R.World({x:0,y:-9.81,z:0});
 const world={physics,surfaces:{asphalt:{normalMap:null}},scene:new Scene(),plantings:[],ground:new Set<number>()} as unknown as World;
 const car=new CarPhysics(world),run=new Run('full');
 run.start();run.throttle();
 return {physics,world,car,run};
}
function crash(speed:number,fall=false,movable=false){
 const {physics,car,run}=setup();
 try{
  physics.createCollider(R.ColliderDesc.cuboid(6,.2,100).setTranslation(0,-.2,-25));
  const body=physics.createRigidBody((movable?R.RigidBodyDesc.dynamic():R.RigidBodyDesc.kinematicVelocityBased()).setTranslation(.3,fall?2:.5,fall?-5:-8));
  physics.createCollider(R.ColliderDesc.cuboid(.6,.4,.5).setMass(90),body);
  if(fall)body.setLinvel({x:0,y:-speed,z:0},true);
  else car.body.setLinvel({x:0,y:0,z:-speed},true);
  let hits=0;
  for(let i=0;i<20;i++){
   run.advance(1/60,5);car.step(1/60,idle,run);if(car.impact)hits++;
  }
  return {damage:100-run.hp,hits,z:body.translation().z};
 }finally{physics.free()}
}
it('responds to relative speed once per sustained contact',()=>{
 const low=crash(6),high=crash(21);
 expect(high.damage).toBeGreaterThan(low.damage);expect(high.hits).toBe(1);
});
it('detects a descending slab over a stationary car',()=>expect(crash(15,true).damage).toBeGreaterThan(0));
it('pushes movable rubble',()=>expect(crash(20,false,true).z).toBeLessThan(-8.1));
it('supports ground beyond 55 m and returns from below the world',()=>{
 const {physics,world,car,run}=setup();
 try{
  buildGround(world);
  physics.createCollider(R.ColliderDesc.cuboid(6,.2,100).setTranslation(0,-.2,-90));
  const x=baseX(90)-59;
  car.body.setTranslation({x,y:elevation(90,59)+.02,z:-90},true);
  run.context(90,x,0);const epoch=car.epoch;
  for(let i=0;i<60;i++)car.step(1/60,idle,run);
  expect(car.epoch).toBe(epoch);expect(car.grounded).toBeGreaterThan(2);
  car.body.setTranslation({x,y:-9,z:-90},true);car.step(1/60,idle,run);
  expect(car.epoch).toBe(epoch+1);expect(run.seconds).toBe(177);
  expect(car.current.z).toBeGreaterThan(-90);
 }finally{physics.free()}
});
it('keeps all four extended meadow sections drivable at the tide line',()=>{
 const {physics,world,car,run}=setup();
 try{
  buildGround(world);
  for(const s of [263,473,1458,2590]){
   const x=baseX(s)-75;
   car.reset(s);
   car.body.setTranslation({x,y:elevation(s,75)+.02,z:-s},true);
   run.context(s,x,0);
   const epoch=car.epoch;
   for(let i=0;i<60;i++)car.step(1/60,idle,run);
   expect(car.epoch).toBe(epoch);
   expect(car.grounded).toBeGreaterThan(2);
   expect(car.wheels.some(w=>w.contact&&w.surface==='SHALLOW_WATER')).toBe(true);
  }
 }finally{physics.free()}
});

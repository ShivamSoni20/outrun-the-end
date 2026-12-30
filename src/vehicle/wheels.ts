import * as T from 'three';
export const names=['Wheel_FL','Wheel_RL','Wheel_FR','Wheel_RR'];
export function rigWheels(car:T.Object3D){
 car.updateMatrixWorld(true);
 return names.map(name=>{
  const wheel=car.getObjectByName(name)!;
  const radius=new T.Box3().setFromObject(wheel,true).getSize(new T.Vector3()).y/2;
  const suspension=new T.Group(),steer=new T.Group(),roll=new T.Group();
  suspension.name=name+'_Suspension';steer.name=name+'_Steering';roll.name=name+'_Rolling';
  wheel.getWorldPosition(suspension.position);car.worldToLocal(suspension.position);
  car.add(suspension);suspension.add(steer);steer.add(roll);roll.attach(wheel);
  const rest=suspension.position.clone();
  return {radius,rest,steer,roll,suspension,update(angle:number,spin:number,travel:number){
   suspension.position.y=rest.y+travel;
   steer.rotation.y=name.startsWith('Wheel_F')?angle:0;roll.rotation.x=-spin;
  }};
 });
}

import {it,expect} from 'vitest';
import * as T from 'three';
import {rigWheels,names} from './wheels';
import {elevation,traction} from '../world/ground';
it('measures radius and preserves the steering axle throughout forward and reverse rolling',()=>{
 const car=new T.Group();
 for(const name of names){
  const mesh=new T.Mesh(new T.CylinderGeometry(.38,.38,.24,32).rotateZ(Math.PI/2));
  mesh.name=name;mesh.position.set(.82,.38,-1.35);car.add(mesh);
 }
 const [w]=rigWheels(car);expect(w.radius).toBeCloseTo(.38);
 for(const angle of [-.3,.3])for(const speed of [-10,0,10,30,60,100,130]){
  w.update(angle,speed/3.6/w.radius,0);car.updateMatrixWorld();
  const axle=new T.Vector3(1,0,0).transformDirection(w.roll.matrixWorld);
  expect(axle.y).toBeCloseTo(0);expect(axle.z).toBeCloseTo(-Math.sin(angle));
  expect(w.roll.rotation.x).toBeCloseTo(-speed/3.6/.38);
 }
 w.update(0,0,0);expect(w.suspension.position.equals(w.rest)).toBe(true);
});
it('matches asphalt height and limits grass grip',()=>{
 expect(elevation(120,6)).toBe(0);expect(traction.GRASS).toBeLessThan(traction.DRY_ASPHALT);
});

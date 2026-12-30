import {it,expect} from 'vitest';
import {driveForce,resistance,gearFor} from './drivetrain';
it('uses real distance and power to distinguish acceleration, drag and speed',()=>{
 const times=[];
 for(const sport of [false,true]){
  let speed=0,t=0;
  while(t<15&&speed<100/3.6){
   speed=(speed+(driveForce(speed,sport)-resistance(speed,1))/60)/(1+.015/60);
   t+=1/60;
  }
  expect(t).toBeGreaterThan(3);expect(t).toBeLessThan(5);times.push(t);
 }
 expect(times[1]).toBeLessThan(times[0]);
 expect(resistance(40,.74)).toBeGreaterThan(resistance(40,1));
 expect(gearFor(72)).toBe(6);
});

import {expect,it} from 'vitest';
import {Run} from './rules';
import {recoveryStation} from '../vehicle/physics';
import {hazards} from '../gameplay/systems';
it('requires release between recoveries',()=>{
 const run=new Run('full');run.start();run.throttle();
 for(let i=0;i<240;i++)if(run.holdRecovery(true,1/60))run.recover();
 expect(run.seconds).toBe(177);run.holdRecovery(false,1/60);
 for(let i=0;i<60;i++)if(run.holdRecovery(true,1/60))run.recover();
 expect(run.seconds).toBe(174);
});
it.each([310,370,378,450,850,1450,1650,2250,2390,2570,3090,3300,...hazards.map(h=>h.s)])('recovers behind %i',station=>{
 for(const s of [station-1,station+1]){
  const t=recoveryStation(s);expect(t).toBeLessThan(s);
  expect(t<350||t>402).toBe(true);
  expect(hazards.every(h=>Math.abs(t-h.s)>=14)).toBe(true);
 }
});
it.each([30,60,75,90,120,144])('preserves fixed ticks at %i Hz',hz=>{
 const r=new Run();r.start();r.throttle();let remainder=0;
 for(let i=0;i<hz*3;i++){
  remainder+=1/hz;
  while(remainder+1e-9>=1/60){r.advance(1/60,310);remainder-=1/60;}
 }
 expect(r.tick).toBe(180);expect(r.seconds).toBeCloseTo(177.9);
});

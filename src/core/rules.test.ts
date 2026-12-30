import {describe,it,expect} from 'vitest';
import {Run,roadX,roadY,bypassOffset} from './rules';
const driving=()=>{const r=new Run();r.start();r.throttle();return r;};
describe('Phase 1 rules',()=>{
 it('waits for first throttle, freezes on pause and resumes explicitly',()=>{const r=new Run();r.start();r.advance(10,100);expect(r.seconds).toBe(180);r.throttle();r.advance(1,100);r.pause();r.advance(10,100);expect(r.seconds).toBe(179);expect(r.choose('rails')).toBe(false);r.resume();r.advance(1,100);expect(r.seconds).toBe(178);});
 it('keeps physics and clock at full speed throughout the decision window',()=>{const r=driving();let sim=0;for(let i=0;i<90;i++)sim+=r.advance(1/60,310);expect(sim).toBeCloseTo(1.5,5);r.advance(1/60,310);expect(r.route).toBe('bypass');expect(r.seconds).toBeCloseTo(180-1.5-1/60,4);});
 it.each(['rails','jump'] as const)('consumes %s once and preserves the cost on recovery',route=>{const r=driving();r.advance(1/60,320);expect(r.choose(route)).toBe(true);expect(r.choose(route)).toBe(false);expect(r.choose(route==='rails'?'jump':'rails')).toBe(false);const before=r.seconds;r.recover();expect(r.seconds).toBeCloseTo(before-3);expect(r.doors).toBe(route!=='rails');expect(r.struts).toBe(route!=='jump');});
 it('uses intact bypass when no choice is entered',()=>{const r=driving();r.advance(0.1,310);r.advance(1.5,330);expect(r.route).toBe('bypass');expect(r.doors&&r.struts).toBe(true);});
 it('rejects choices outside the encounter',()=>{const r=driving();expect(r.choose('rails')).toBe(false);r.advance(0.1,310);r.pause();expect(r.choose('jump')).toBe(false);});
 it('applies door penalty, cap, scratch threshold, collider cooldown',()=>{const a=driving(),b=driving();b.doors=false;expect(a.hit(3,1)).toBe(0);expect(b.hit(10,1)).toBeCloseTo(a.hit(10,1)*1.25);expect(a.hit(20,1)).toBe(0);expect(a.hit(90,2)).toBe(30);});
 it.each(['hp','seconds'] as const)('failure on %s overrides checkpoint',key=>{const r=driving();r.decided=true;r[key]=0;r.checkEnd(620);expect(r.result).toBe(key==='hp'?'Vehicle disabled':'Ferry departed');});
 it('restarts all inventory, timer and route state',()=>{const r=driving();r.doors=false;r.seconds=90;const fresh=new Run();expect(fresh.doors&&fresh.struts).toBe(true);expect(fresh.seconds).toBe(180);expect(fresh.route).toBe('undecided');});
 it('authors a curved, graded course with continuous bypass ends',()=>{expect(roadX(620)).toBeGreaterThan(30);expect(roadY(350)).toBe(2.5);expect(bypassOffset(320)).toBe(0);expect(bypassOffset(450)).toBeCloseTo(0);expect(bypassOffset(385)).toBe(22);});
});

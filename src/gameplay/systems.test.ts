import {describe,it,expect} from 'vitest';
import {Run} from '../core/rules';
import {Inventory,Passengers,Resources,DisasterDirector,stops,patterns,score,compare,ending,supplyPosition,readRecords,saveRecord,condition,rating} from './systems';
import {distanceTable,remainingDistance,pathX,checkpoints,FINISH,safePosition,baseX,branchX,branchSurfaceBounds} from '../world/routes';
const driving=(seed=0)=>{const r=new Run('full',seed);r.start();r.throttle();return r;};

describe('Phase 2 inventory and decisions',()=>{
 it.each([0,1,2])('validates every inventory mask with seed %i',seed=>{
  for(let mask=0;mask<16;mask++){
   const r=driving(seed);const parts=['doors','struts','battery','turbo'] as const;
   parts.forEach((p,i)=>{if(mask&(1<<i))r.inventory.spend(p);});
   expect(r.inventory.intact).toBe(4-parts.filter((_,i)=>mask&(1<<i)).length);
   for(const p of parts)expect(r.command({type:'spend',part:p})).toBe(false);
   const before={...r.inventory.flags};r.command({type:'recover'});expect(r.inventory.flags).toEqual(before);
   r.context(2360,pathX(2360,r.choices),20);r.updateSystems(1/60);
   if(r.battery){expect(r.command({type:'spend',part:'battery'})).toBe(true);expect(r.command({type:'spend',part:'battery'})).toBe(false);}
   else {expect(r.command({type:'gate',kind:'bypass'})).toBe(true);}
   r.context(2860,pathX(2860,r.choices),20);r.updateSystems(1/60);
   expect(r.command({type:'spend',part:'turbo'})).toBe(!(mask&8));
   expect(r.command({type:'spend',part:'turbo'})).toBe(false);
  }
 });
 it('rejects paused and incompatible sacrifices',()=>{const r=driving();r.context(310,0,10);r.advance(1/60,310);r.pause();expect(r.action('Q')).toBe(false);expect(r.doors).toBe(true);});
 it('Elias opens the gate without spending battery',()=>{const r=driving();r.passengers.aboard.push('Elias');r.context(2360,0,0);r.updateSystems(1/60);expect(r.gate).toBe('open');expect(r.battery).toBe(true);});
 it('turbo ends after three seconds and never recharges',()=>{const r=driving();r.context(2860,0,0);r.updateSystems(1/60);r.action('Q');expect(r.turboTime).toBe(3);for(let i=0;i<181;i++)r.updateSystems(1/60);expect(r.turboTime).toBe(0);expect(r.turbo).toBe(false);});
});
describe('boarding and supplies',()=>{
 it('requires range, low speed, continuous hold and an available seat',()=>{
  const p=new Passengers();const s=stops[0];expect(p.update(2,s.s+9,s.x,0,true,50).boarded).toBeNull();
  expect(p.update(2,s.s,s.x,10/3.6,true,50).boarded).toBeNull();
  p.update(0.8,s.s,s.x,0,true,50);p.update(0.1,s.s+9,s.x,0,true,50);
  expect(p.update(0.5,s.s,s.x,0,true,50).boarded).toBeNull();
  expect(p.update(0.7,s.s,s.x,0,true,50)).toEqual({hp:75,boarded:'Maya'});
  expect(p.update(2,s.s,s.x,0,true,75).boarded).toBeNull();
  for(const stop of stops.slice(1,3))expect(p.update(1.2,stop.s,stop.x,0,true,75).boarded).toBe(stop.name);
  expect(p.update(2,stops[3].s,stops[3].x,0,true,75).boarded).toBeNull();expect(p.aboard).toHaveLength(3);
 });
 it('supports every three-person combination',()=>{
  for(let skip=0;skip<4;skip++){const p=new Passengers();stops.forEach((s,i)=>{if(i!==skip)p.update(1.2,s.s,s.x,0,true,100);});expect(p.aboard).toHaveLength(3);expect(p.aboard).not.toContain(stops[skip].name);}
 });
 it('consumes each supply once and caps repairs and wet grip',()=>{
  const r=new Resources();expect(r.collect(0,'repair',95)).toEqual({hp:100,ok:true});expect(r.collect(0,'grip',100).ok).toBe(false);
  r.wetGrip=0.99;expect(r.collect(1,'grip',80).ok).toBe(true);expect(r.wetGrip).toBe(1);expect(r.collect(2,'repair',10).ok).toBe(false);
 });
 it('validates supply lane and seeded position through the command handler',()=>{const r=driving(1);const s=supplyPosition(0,1);r.hp=70;r.context(s,pathX(s,r.choices)-3,0);expect(r.command({type:'supply',index:0,kind:'repair'})).toBe(true);expect(r.hp).toBe(90);expect(r.command({type:'supply',index:0,kind:'repair'})).toBe(false);expect(r.command({type:'supply',index:99,kind:'repair'})).toBe(false);});
});
describe('routes, disasters and endings',()=>{
 it('reports vehicle condition and performance rating',()=>{
  expect([100,80,60,40,20,0].map(condition)).toEqual(['Clean','Scuffed','Damaged','Heavy damage','Critical','Disabled']);
  expect([rating(3,4),rating(3,0),rating(2,4),rating(1,4),rating(0,4)]).toEqual(['S','A','B','C','D']);
 });
 it('keeps every route and seed completable for all 16 inventory masks',()=>{
  for(const first of [false,true])for(const second of [false,true])for(let seed=0;seed<3;seed++)for(let mask=0;mask<16;mask++){
   const r=driving(seed);(['doors','struts','battery','turbo'] as const).forEach((p,i)=>{if(mask&(1<<i))r.inventory.spend(p);});
   r.context(850,pathX(850,r.choices)+(first?3:0),20);r.updateSystems(1/60);
   r.context(1650,pathX(1650,r.choices)+(second?3:0),20);r.updateSystems(1/60);
   r.context(2360,pathX(2360,r.choices),20);r.updateSystems(1/60);r.command({type:'gate',kind:'bypass'});
   r.context(2860,pathX(2860,r.choices),20);r.updateSystems(1/60);
   for(const s of checkpoints){r.context(s,pathX(s,r.choices),0);r.updateSystems(1/60);}
   r.checkEnd(FINISH);expect(r.result).toBe('Solo crossing');
   expect(r.choices.first).toBe(first?'flooded':'expressway');expect(r.choices.second).toBe(second?'coast':'tunnel');
   expect(r.inventory.intact).toBe(4-(['doors','struts','battery','turbo'] as const).filter((_,i)=>mask&(1<<i)).length);
  }
 });
 it('measures all four connected routes and ordered safe checkpoints',()=>{
  for(const first of ['expressway','flooded'] as const)for(const second of ['tunnel','coast'] as const){
   const c={first,second};const table=distanceTable(c);expect(table[0]).toBeGreaterThan(3400);expect(table[0]).toBeLessThan(3600);
   expect(remainingDistance(FINISH,c)).toBe(0);expect(remainingDistance(100,c)).toBeGreaterThan(remainingDistance(200,c));
   expect(pathX(850,c)).toBeCloseTo(pathX(849.999,c),2);expect(pathX(2250,c)).toBeCloseTo(pathX(2250.001,c),2);
  }
  expect(safePosition(2460)).toBe(2280);expect(checkpoints.at(-1)).toBe(FINISH);
 });
 it('keeps the branch centre on a road throughout both junctions',()=>{
  for(const [index,start,end] of [[0,850,1450],[1,1650,2250]]){
   for(let s=start;s<=end;s++){
    const x=branchX(s,index),b=branchSurfaceBounds(s,x,5);
    expect(x<=baseX(s)+6||x>=b.left&&x<=b.right).toBe(true);
   }
  }
 });
 it('reproduces three different hazard and supply patterns',()=>{
  expect(patterns).toHaveLength(3);
  for(let seed=0;seed<3;seed++){const a=new DisasterDirector(seed),b=new DisasterDirector(seed);
   expect(a.event(2)).toEqual(b.event(2));expect(a.warning(900,100,true)?.s).toBe(1030);
   expect(a.crossing(1030,a.event(1)!.lane*3)).toBe(1);expect(a.crossing(1031,0)).toBe(-1);
  }
  expect(new DisasterDirector(0).event(0)?.lane).not.toBe(new DisasterDirector(1).event(0)?.lane);
 });
 it('requires ordered checkpoints for victory and prioritizes failure',()=>{
  const r=driving();r.checkEnd(FINISH);expect(r.phase).toBe('driving');
  for(const s of checkpoints.slice(0,-1)){r.context(s,pathX(s,r.choices),0);r.updateSystems(1/60);}
  r.checkEnd(FINISH);expect(r.result).toBe('Solo crossing');expect(r.record?.score).toBeGreaterThan(0);
  const fail=driving();fail.seconds=0;fail.checkEnd(FINISH);expect(fail.result).toBe('Ferry departed');expect(fail.record).toBeNull();
  const hp=driving();hp.hp=0;hp.checkEnd(FINISH);expect(hp.result).toBe('Vehicle disabled');
 });
 it('ranks rescues first, then parts, then whole seconds',()=>{
  expect(score(3,2,12.9)).toBe(32012);expect(ending(3)).toBe('Full cabin');expect(ending(1)).toBe('Shared escape');expect(ending(0)).toBe('Solo crossing');
  expect(compare({people:3,intact:0,seconds:0,score:0,seed:0,route:''},{people:2,intact:4,seconds:180,score:0,seed:0,route:''})).toBeLessThan(0);
 });
 it('handles invalid or unavailable record storage',()=>{const bad={getItem:()=>'{',setItem:()=>{throw Error();}};expect(readRecords(bad)).toEqual([]);expect(saveRecord(bad,{score:1,people:0,intact:1,seconds:0,seed:0,route:''})).toEqual([]);});
});

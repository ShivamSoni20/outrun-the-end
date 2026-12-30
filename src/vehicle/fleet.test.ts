import {expect,it} from 'vitest';
import * as T from 'three';
import {adapt,rescue} from './fleet';
import {contract} from './model';

it('validates vehicle nodes, isolates finishes and preserves bind pose over repeated travel',()=>{
 const scene=new T.Scene(),source=rescue();
 source.root.updateMatrixWorld(true);
 const wheel=source.root.getObjectByName('Wheel_FL')!;
 const bind=wheel.matrixWorld.clone();
 const a=adapt('a','A',source,scene),b=adapt('b','B',rescue(),scene);
 for(const n of contract)expect(a.car.getObjectByName(n)).toBeDefined();
 expect(source.size[2]).toBeGreaterThan(4);
 expect(source.size[2]).toBeLessThan(5);
 a.finishes.get('Body')![0].color.set('#ffffff');
 expect(b.finishes.get('Body')![0].color.getHexString()).toBe('ce3520');
 for(const rig of a.wheelRig){
  expect(rig.radius).toBeCloseTo(.34);
  for(let i=-1000;i<=1000;i++)rig.update(.3,i*.1,Math.sin(i)*.07);
  rig.update(0,0,0);
 }
 scene.updateMatrixWorld(true);
 expect(wheel.matrixWorld.elements).toEqual(bind.elements);
 source.root.remove(source.root.getObjectByName('Door_L')!);
 expect(()=>adapt('c','C',source,scene)).toThrow('Missing Door_L');
});

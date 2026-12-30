import {it,expect} from 'vitest';
import * as T from 'three';
import {roadSegment} from './segment';
import {routeX,roadY} from '../core/rules';
it('joins deck edges through grades, bends and the bypass',()=>{
 for(const bypass of [false,true])for(let s=4;s<650;s+=4){
  const span=roadSegment(s,4,bypass);
  for(const side of [-1,1]){
   const t=s+side*2;
   const end=new T.Vector3(0,0,-side*span.length/2).applyQuaternion(span.rotation).add(span.center);
   expect(end.distanceTo(new T.Vector3(routeX(t,bypass),roadY(t),-t))).toBeLessThan(1e-8);
  }
 }
});

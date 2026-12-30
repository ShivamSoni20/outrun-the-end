import {expect,it} from 'vitest';
import {roadY} from '../core/rules';
import {baseY} from './routes';
import {meadows,elevation} from './ground';
import kit from './azure.json';

it('leaves no abrupt change in grade at the bridge approaches',()=>{
 for(const s of [250,350,450,589]){
  const h=.01;
  const before=(roadY(s)-roadY(s-h))/h,after=(roadY(s+h)-roadY(s))/h;
  expect(Math.abs(after-before)).toBeLessThan(.0001);
 }
 expect(roadY(375)).toBeCloseTo(2.5);
});
it('keeps the meadow shoulder flush with the road at every terrain sample',()=>{
 for(const [a,b] of meadows){
  for(let s=a;s<=b;s+=2)expect(elevation(s,6)).toBeCloseTo(baseY(s),6);
  for(const s of [a,b])expect(elevation(s,35)).toBeCloseTo(baseY(s),6);
 }
});
it('loads valid Blender triangles for each street asset',()=>{
 for(const [vertices,indices] of Object.values(kit)){
  expect(vertices.length%3).toBe(0);
  expect(indices.length%3).toBe(0);
  expect(vertices.every(Number.isFinite)).toBe(true);
  expect(indices.length).toBeGreaterThan(0);
  expect(indices.every(i=>Number.isInteger(i)&&i>=0&&i<vertices.length/3)).toBe(true);
 }
});

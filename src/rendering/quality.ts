import * as T from 'three';

export const presets=['low','medium','high','ultra','auto'] as const;
export type Quality=typeof presets[number];
export function qualityFrom(value:unknown):Quality{return presets.includes(value as Quality)?value as Quality:'auto';}
export class QualityManager {
 preset:Quality='auto';private scale=1;private average=16.7;private elapsed=0;
 private active:Exclude<Quality,'auto'>='high';
 constructor(private renderer:T.WebGLRenderer,private sun:T.DirectionalLight){}
 set(preset:Quality){this.preset=preset;this.scale=1;this.elapsed=0;this.apply();}
 get low(){return (this.preset==='auto'?this.active:this.preset)==='low';}
 private apply(){
  const tier=this.preset==='auto'?this.active:this.preset;
  const limits={low:.85,medium:1,high:1.5,ultra:2};
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,limits[tier])*this.scale);
  this.renderer.setSize(innerWidth,innerHeight,false);
  // Retain a small shadow map on Low. Disabling the pass caused depth
  // compositing failures on the tested Intel WebGL implementation.
  this.renderer.shadowMap.enabled=true;
  const size=tier==='low'?512:tier==='ultra'||tier==='high'?2048:1024;
  if(this.sun.shadow.mapSize.x!==size){
   this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(size,size);
  }
  this.renderer.shadowMap.needsUpdate=true;
 }
 resize(){this.apply();}
 update(dt:number){
  if(this.preset!=='auto'||dt<=0)return;
  this.average=T.MathUtils.lerp(this.average,dt*1000,1-Math.exp(-dt*1.5));this.elapsed+=dt;
  if(this.elapsed<3)return;this.elapsed=0;
  const old=this.scale,prior=this.active;
  if(this.average>25)this.scale=Math.max(.65,this.scale-.1);
  else if(this.average<17.5)this.scale=Math.min(1,this.scale+.05);
  if(this.scale<=.8&&this.average>27)this.active=this.active==='high'?'medium':'low';
  if(this.scale>=.95&&this.average<17.5)this.active=this.active==='low'?'medium':'high';
  if(this.scale!==old||prior!==this.active)this.apply();
 }
 get resolution(){const v=this.renderer.getDrawingBufferSize(new T.Vector2());return [v.x,v.y];}
}

import * as T from 'three';
import {Run} from '../core/rules';
import {hazards} from '../gameplay/systems';
import {navigationX} from '../world/routes';
import {roadY} from '../core/rules';

export class WorldEffects {
 private shards:T.InstancedMesh;private dust:T.InstancedMesh;private spray:T.InstancedMesh;private sparks:T.InstancedMesh;
 private marks:T.Mesh;private markGeo:T.BufferGeometry;private markPos:Float32Array;
 private dummy=new T.Object3D();private previous=new T.Vector3();private havePrevious=false;
 private markIndex=0;private clock=0;private count=0;
 private sprayLife=new Float32Array(72);private sprayPos=new Float32Array(72*3);
 private sprayVel=new Float32Array(72*3);private cursor=0;
 private sparkLife=new Float32Array(48);private sparkPos=new Float32Array(48*3);
 private sparkVel=new Float32Array(48*3);private sparkCursor=0;
 private random=9301;
 private rand(){this.random=(this.random*1664525+1013904223)>>>0;return this.random/4294967296;}
 constructor(private scene:T.Scene){
  this.shards=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x92958c,roughness:.9}),96);
  this.dust=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xb0a794,transparent:true,opacity:.25,depthWrite:false}),32);
  this.spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xa5c1ce,transparent:true,opacity:.45,depthWrite:false}),72);
  this.sparks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffaf42}),48);
  for(const m of [this.shards,this.dust,this.spray,this.sparks]){m.count=0;m.frustumCulled=false;scene.add(m);}
  this.markPos=new Float32Array(180*2*4*3);this.markGeo=new T.BufferGeometry();
  this.markGeo.setAttribute('position',new T.BufferAttribute(this.markPos,3));
  const indices:number[]=[];for(let i=0;i<360;i++){const n=i*4;indices.push(n,n+1,n+2,n+1,n+3,n+2);}
  this.markGeo.setIndex(indices);this.markGeo.setDrawRange(0,0);
  this.marks=new T.Mesh(this.markGeo,new T.MeshBasicMaterial({color:0x242b2d,transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide}));
  this.marks.frustumCulled=false;scene.add(this.marks);
 }
 update(run:Run,pos:T.Vector3,yaw:number,dt:number,wet:number,drift:boolean,impact:number,reduced:boolean,soil=false){
  (this.spray.material as T.MeshBasicMaterial).color.setHex(soil?0x917350:0xa5c1ce);
  this.clock+=dt;let n=0,d=0;
  for(let i=0;i<hazards.length;i++){
   const h=hazards[i],age=(run.s-h.s+18)/24;
   if(age<0||age>2.2||h.kind.includes('Storm')||h.kind.includes('water'))continue;
   const x=navigationX(h.s,run.choices,run.gate)+run.director.event(i,run.choices)!.lane*3;
   for(let j=0;j<24&&n<96;j++){
    const t=Math.max(0,age-j*.009),a=j*2.399+i,spread=t*(1.2+j%5*.55);
    this.dummy.position.set(x+Math.cos(a)*spread,Math.max(.1,4+(j%4)*.7-4.9*t*t),-h.s+Math.sin(a)*spread);
    this.dummy.rotation.set(t*3+j,t*2,0);this.dummy.scale.setScalar((.06+j%4*.035)*(1-Math.min(.8,age*.24)));
    this.dummy.updateMatrix();this.shards.setMatrixAt(n++,this.dummy.matrix);
   }
   for(let j=0;j<8&&d<32;j++){
    const a=j*2.4,scale=.3+age*(.7+j%3*.2);
    this.dummy.position.set(x+Math.cos(a)*age*2,.25+age*.55,-h.s+Math.sin(a)*age*2);
    this.dummy.rotation.set(0,a,0);this.dummy.scale.set(scale*1.5,scale*.6,scale);
    this.dummy.updateMatrix();this.dust.setMatrixAt(d++,this.dummy.matrix);
   }
  }
  this.shards.count=n;this.dust.count=d;this.shards.instanceMatrix.needsUpdate=true;this.dust.instanceMatrix.needsUpdate=true;
  const moving=this.havePrevious&&this.previous.distanceToSquared(pos)<25;
  if(drift&&Math.abs(run.speed)>7&&moving&&dt>0){
   const rightX=Math.cos(yaw),rightZ=-Math.sin(yaw);
   for(const side of [-1,1]){
    const k=this.markIndex*12,ox=rightX*side*.8,oz=rightZ*side*.8,w=.13;
    const py=roadY(-this.previous.z)+.035,cy=roadY(-pos.z)+.035;
    this.markPos.set([this.previous.x+ox-rightX*w,py,this.previous.z+oz-rightZ*w,
     this.previous.x+ox+rightX*w,py,this.previous.z+oz+rightZ*w,
     pos.x+ox-rightX*w,cy,pos.z+oz-rightZ*w,
     pos.x+ox+rightX*w,cy,pos.z+oz+rightZ*w],k);
    this.markIndex=(this.markIndex+1)%360;this.count=Math.min(360,this.count+1);
   }
   this.markGeo.getAttribute('position').needsUpdate=true;this.markGeo.setDrawRange(0,this.count*6);
  }
  this.previous.copy(pos);this.havePrevious=true;
  if(!reduced&&dt>0&&(wet>.35||impact>0)&&Math.abs(run.speed)>3){
   for(let j=0;j<3;j++){
    const k=this.cursor++%72,p=k*3;this.sprayLife[k]=.25+this.rand()*.3;
    const side=k%2?1:-1;
    const lateral=side*(.82+.18*this.rand());
    this.sprayPos.set([pos.x+lateral*Math.cos(yaw)+1.3*Math.sin(yaw),pos.y+.08,pos.z+1.3*Math.cos(yaw)-lateral*Math.sin(yaw)],p);
    this.sprayVel.set([side*(1+this.rand()*3),.7+this.rand()*2.8,3+this.rand()*6],p);
   }
  }
  let m=0;
  for(let i=0;i<72;i++)if(this.sprayLife[i]>0){
   const p=i*3;this.sprayLife[i]-=dt;
   for(let a=0;a<3;a++)this.sprayPos[p+a]+=this.sprayVel[p+a]*dt;
   this.sprayVel[p+1]-=9.8*dt;
   this.dummy.position.set(this.sprayPos[p],this.sprayPos[p+1],this.sprayPos[p+2]);
   this.dummy.rotation.set(0,0,0);const k=Math.max(.01,this.sprayLife[i])*.10;
   this.dummy.scale.set(k,k,k*2);this.dummy.updateMatrix();this.spray.setMatrixAt(m++,this.dummy.matrix);
  }
  this.spray.count=m;this.spray.instanceMatrix.needsUpdate=true;
  if(impact>0&&!reduced){
   for(let j=0;j<20;j++){
    const k=this.sparkCursor++%48,p=k*3;this.sparkLife[k]=.22+this.rand()*.38;
    this.sparkPos.set([pos.x+(this.rand()-.5)*1.4,pos.y+.35,pos.z-.8],p);
    this.sparkVel.set([(this.rand()-.5)*7,1+this.rand()*4,2+this.rand()*6],p);
   }
  }
  let sparks=0;
  for(let i=0;i<48;i++)if(this.sparkLife[i]>0){
   const p=i*3;this.sparkLife[i]-=dt;
   for(let a=0;a<3;a++)this.sparkPos[p+a]+=this.sparkVel[p+a]*dt;
   this.sparkVel[p+1]-=9.8*dt;
   this.dummy.position.set(this.sparkPos[p],this.sparkPos[p+1],this.sparkPos[p+2]);
   this.dummy.rotation.set(i*.5,yaw,i*.7);
   const life=this.sparkLife[i];this.dummy.scale.set(.018,.018,Math.max(.01,life*.5));
   this.dummy.updateMatrix();this.sparks.setMatrixAt(sparks++,this.dummy.matrix);
  }
  this.sparks.count=sparks;this.sparks.instanceMatrix.needsUpdate=true;
 }
 reset(){this.havePrevious=false;this.markIndex=this.count=this.cursor=0;this.markGeo.setDrawRange(0,0);
  this.sprayLife.fill(0);this.sparkLife.fill(0);this.sparkCursor=0;
  this.shards.count=this.dust.count=this.spray.count=this.sparks.count=0;this.random=9301;}
}

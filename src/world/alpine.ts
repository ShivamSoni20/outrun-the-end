import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function landscapeMap(name:string){
 const tex=typeof document==='undefined'?new T.Texture():new T.TextureLoader().load(import.meta.env.BASE_URL+'terrain/'+name+'.jpg');
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
 // Use as a detail multiplier over the existing vertex palette.
 return tex;
}

export function evergreen(){
 let seed=173;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pieces:T.BufferGeometry[]=[];
 function part(g:T.BufferGeometry,pos:T.Vector3,q:T.Quaternion,scale:T.Vector3,color:number){
  const geo=g.index?g.toNonIndexed():g.clone();
  geo.applyMatrix4(new T.Matrix4().compose(pos,q,scale));
  const c=new T.Color(color),count=geo.getAttribute('position').count,colors=new Float32Array(count*3);
  for(let i=0;i<count;i++)c.toArray(colors,i*3);
  geo.setAttribute('color',new T.BufferAttribute(colors,3));pieces.push(geo);
 }
 const up=new T.Vector3(0,1,0),identity=new T.Quaternion();
 const twig=new T.CylinderGeometry(.48,1,1,5);
 const tuft=new T.IcosahedronGeometry(1,0);
 function branch(a:T.Vector3,b:T.Vector3,r:number){
  const d=b.clone().sub(a);
  part(twig,a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,d.clone().normalize()),
   new T.Vector3(r,d.length(),r),0x76573b);
 }
 branch(new T.Vector3(0,0,0),new T.Vector3(.016,.98,0),.018);
 for(let tier=0;tier<5;tier++){
  const h=.24+tier*.145,reach=.235*(1-tier*.16);
  for(let j=0;j<5;j++){
   const a=j*Math.PI*2/5+tier*2.4,r=reach*(.82+random()*.28);
   const base=new T.Vector3(0,h+.035,0),tip=new T.Vector3(Math.cos(a)*r,h,Math.sin(a)*r);
   branch(base,tip,.006*(1-tier*.12));
   const dir=tip.clone().sub(base).normalize();
   const q=new T.Quaternion().setFromUnitVectors(up,dir);
   part(tuft,base.clone().lerp(tip,.67),q,new T.Vector3(r*.31,r*.68,r*.31),
    [0x254a35,0x315b40,0x40684a][Math.floor(random()*3)]);
  }
 }
 part(tuft,new T.Vector3(.014,.94,0),identity,new T.Vector3(.031,.09,.031),0x4b7050);
 const geo=mergeGeometries(pieces)!;
 for(const p of pieces)p.dispose();
 return {geo,mat:new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true})};
}

export function distantEvergreen(){
 const positions:number[]=[],indices:number[]=[],colors:number[]=[];
 const palette=[0x31543b,0x284735,0x456649];
 for(let tier=0;tier<5;tier++){
  const y=.22+tier*.15,r=.235*(1-tier*.16),base=positions.length/3;
  const c=new T.Color(palette[tier%3]);
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4+tier*.72,rad=r*(.82+.18*Math.cos(j*2.7+tier));
   positions.push(Math.cos(a)*rad,y+.035*(j%2),Math.sin(a)*rad);
   colors.push(c.r,c.g,c.b);
  }
  positions.push(0,Math.min(1,y+.27),0,0,y,0);
  colors.push(c.r,c.g,c.b,c.r,c.g,c.b);
  for(let j=0;j<8;j++){
   const k=base+j,n=base+(j+1)%8;
   indices.push(k,n,base+8,n,k,base+9);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();return g;
}

import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function landscapeMap(name:string){
 const tex=typeof document==='undefined'?new T.Texture():new T.TextureLoader().load(import.meta.env.BASE_URL+'terrain/'+name+'.jpg');
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
 // Use as a detail multiplier over the existing vertex palette.
 return tex;
}

// Needle silhouettes are baked once into a mipmapped bough texture. Each
// branch fans out in 3D from the central trunk, including the far canopy.
export function evergreen(){
 let seed=173;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const c=document.createElement('canvas');c.width=512;c.height=512;
 const ctx=c.getContext('2d')!;
 ctx.fillStyle='#866448';ctx.fillRect(0,0,18,512);
 function stroke(x:number,y:number,u:number,v:number,width:number,color:string){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 stroke(266,512,266,0,8,'#715338');
 for(let i=0;i<160;i++){
  const y=rand()*503,side=i%2?1:-1;
  const span=side*(20+204*Math.pow(y/512,.6))*(.6+.4*rand());
  const dy=-y*(.11+.18*rand());
  stroke(266,y,266+span,y+dy,5,'#32452a');
  for(let k=0;k<45;k++){
   const t=rand(),x=266+t*span,b=y+t*dy;
   stroke(x,b,x+side*(5+rand()*18),b-5-rand()*34,2+rand()*4,['#27462c','#426437','#527e46','#718d49'][Math.floor(rand()*4)]);
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 function canopy(tiers:number,arms:number){
  const g=new T.CylinderGeometry(.005,.018,.98,7,1,true).translate(0,.49,0);
  const uv=g.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setX(i,.01+uv.getX(i)*.016);
  const pieces:T.BufferGeometry[]=[g];
  for(let tier=0;tier<tiers;tier++)for(let j=0;j<arms;j++){
   const t=tier/tiers,a=tier*2.4+j*2*Math.PI/arms+rand()*.2;
   const h=.18+t*.81,r=(.25-.19*t)*(.8+rand()*.35);
   const branch=new T.PlaneGeometry(1,1,2,1);
   const p=branch.getAttribute('position'),uv=branch.getAttribute('uv');
   for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i)+.5;
    const out=r*(v+.05),side=r*u*1.34;
    p.setXYZ(i,out*Math.cos(a)-side*Math.sin(a),h+v*(.15*t-.096)-Math.abs(u)*r*.95,out*Math.sin(a)+side*Math.cos(a));
    uv.setX(i,.044+uv.getX(i)*.956);
   }
   branch.computeVertexNormals();pieces.push(branch);
  }
  const geo=mergeGeometries(pieces)!;pieces.forEach(p=>p.dispose());return geo;
 }
 const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.33,alphaToCoverage:true});
 return {geo:canopy(10,7),far:canopy(6,5),mat};
}

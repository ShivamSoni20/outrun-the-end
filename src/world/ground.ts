import {relief} from '../rendering/finishes';
import {landscapeMap} from './alpine';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {baseX,baseY} from './routes';
import type {World} from './world';
export const traction={DRY_ASPHALT:1,WET_ASPHALT:.89,GRASS:.74,DIRT:.76,GRAVEL:.68,MUD:.55,SAND:.62,SHALLOW_WATER:.52};
export const meadows=[[28,302],[466,846],[1454,1646],[2580,2844]];
export const field=(s:number)=>meadows.some(([a,b])=>s>=a&&s<=b);
export const opening=(s:number)=>meadows.some(([a,b])=>s>=a+8&&s<b-8);
export function surface(d:number){
 return d<7?'DIRT':d<9?'GRAVEL':d<40?'GRASS':d<45?'MUD':d<64?'GRASS':d<73?'SAND':'SHALLOW_WATER';
}
export function elevation(s:number,d:number){
 const segment=meadows.find(([a,b])=>s>=a&&s<=b);
 const fade=segment?T.MathUtils.smoothstep(Math.min(s-segment[0],segment[1]-s),0,18):0;
 const amplitude=T.MathUtils.smoothstep(d,6,18)*fade;
 return baseY(s)+amplitude*(1-T.MathUtils.smoothstep(d,55,72))*(1.1*Math.sin(s*.042+d*.09)+.48*Math.sin(s*.09+d*.13)+.16*Math.cos(d*.37)+.055*Math.sin(s*.7)) - Math.max(0,d-64)*.16;
}
export function buildGround(world:World){
 const material=new T.MeshStandardMaterial({vertexColors:true,map:landscapeMap('meadow'),...relief('soil'),normalScale:new T.Vector2(.36,.36),roughness:.94});
 const grass=new T.MeshLambertMaterial({side:T.DoubleSide,color:0xc1d48a,emissive:0x192513});
 const blade=new T.BufferGeometry();
 const tips:number[]=[];
 for(let j=0;j<8;j++){
  const x=.28*Math.cos(j*2.4),z=.25*Math.sin(j*2.4);
  tips.push(x-.014,0,z-.008*Math.sin(j),x+.014,0,z+.008*Math.sin(j),x+.078*Math.cos(j),.15+.018*j,z+.055*Math.sin(j));
 }
 blade.setAttribute('position',new T.Float32BufferAttribute(tips,3));blade.computeVertexNormals();
 grass.onBeforeCompile=shader=>{
  // Leaves transmit light. Bias both faces toward the canopy normal
  // so thin blades do not turn black when the camera faces the sun.
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
   '#include <normal_fragment_begin>\n normal=normalize(normal*.36+viewMatrix[1].xyz*.84);');
  shader.uniforms.vehicle={value:world.vehiclePosition};shader.uniforms.breeze={value:0};grass.userData.time=shader.uniforms.breeze;
  shader.vertexShader='uniform vec3 vehicle;uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vec2 delta=instanceMatrix[3].xz-vehicle.xz; float bend=1.-smoothstep(.4,2.45,length(delta)); transformed.xz+=delta*position.y*bend; transformed.y*=1.-.8*bend; transformed.x+=position.y*.32*sin(breeze+instanceMatrix[3].x*.7+instanceMatrix[3].z*.24);');
 };
 for(const [a,b] of meadows){
  const v:number[]=[],uv:number[]=[],idx:number[]=[],colors:number[]=[],poses:T.Matrix4[]=[];
  const palette={GRASS:0x70884a,DIRT:0x967250,GRAVEL:0x898071,MUD:0x69503e,SAND:0xd5b779,SHALLOW_WATER:0x426d74};
  for(let s=a;s<=b;s+=2)for(let d=6;d<=86;d++){
   const i=v.length/3,x=baseX(s)-d,y=elevation(s,d),noise=Math.sin(s*31+d*13)*43758.54%1;
   v.push(x,y,-s);uv.push(x/8,s/8);colors.push(...new T.Color(palette[surface(d)]).multiplyScalar(1.16+.17*noise+.12*Math.sin(d*.31+s*.12)+.06*Math.sin(d*.94-s*.68)).toArray());
   if(s<b&&d<86)idx.push(i,i+81,i+1,i+1,i+81,i+82);
   if(surface(d)==='GRASS')for(let j=0;j<3;j++){
    const u=s+.6*noise+j*.53,r=d+.48*Math.cos(s*d+j*2.1);
    poses.push(new T.Matrix4().makeRotationY(noise*6).scale(new T.Vector3(1,.85+noise*.45,1)).setPosition(baseX(u)-r,elevation(u,r)-.025,-u));
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
  // Split rendering into short sections. Keep a single continuous collision surface.
  for(let row=0;row<(b-a)/2;row+=24){
   const section=new T.BufferGeometry();
   for(const [key,attr] of Object.entries(g.attributes))section.setAttribute(key,attr);
   const first=row*80*6,last=Math.min(idx.length,(row+24)*80*6);
   section.setIndex(idx.slice(first,last));
   const bounds=new T.Box3();
   for(let i=row*81;i<Math.min((row+25)*81,v.length/3);i++)bounds.expandByPoint(new T.Vector3().fromArray(v,i*3));
   section.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
   const mesh=new T.Mesh(section,material);mesh.name='Meadow soil';mesh.receiveShadow=true;world.scene.add(mesh);
  }
  world.ground.add(world.physics.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(idx))).handle);
  const clusters=new Map<number,T.Matrix4[]>();
  for(const matrix of poses){
   const station=-matrix.elements[14];
   const key=Math.floor(station/32)*10+Math.floor((baseX(station)-matrix.elements[12])/20);
   if(!clusters.has(key))clusters.set(key,[]);
   clusters.get(key)!.push(matrix);
  }
  for(const [key,cluster] of clusters){
   // Distribute distance thinning across the whole sector.
   for(let i=cluster.length-1;i>0;i--){
    const j=(i*7919+key*31)%(i+1);
    [cluster[i],cluster[j]]=[cluster[j],cluster[i]];
   }
   const plants=new T.InstancedMesh(blade,grass,cluster.length);
   const station=Math.floor(key/10)*32+16;
   plants.name='Meadow blades';
   world.plantings.push({plants,station,x:baseX(station)-((key%10)*20+10),total:cluster.length});
  plants.onBeforeRender=()=>{if(grass.userData.time)grass.userData.time.value=world.windTime;};
  const tint=new T.Color();
  cluster.forEach((m,i)=>{
   plants.setMatrixAt(i,m);
   const x=m.elements[12],z=m.elements[14];
   const dry=.5+.25*Math.sin(x*.37+z*.23)+.25*Math.cos(z*.42);
   plants.setColorAt(i,tint.setHSL(.26-.12*dry,.32+.14*dry,.28+.17*dry));
  });plants.computeBoundingSphere();world.scene.add(plants);
  }
 }
}

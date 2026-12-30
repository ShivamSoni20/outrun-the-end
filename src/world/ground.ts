import {landscapeMap} from './alpine';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {baseX,baseY} from './routes';
import type {World} from './world';
export const traction={DRY_ASPHALT:1,WET_ASPHALT:.89,GRASS:.74,DIRT:.76,GRAVEL:.68,MUD:.55,SAND:.62,SHALLOW_WATER:.52};
export const meadows=[[40,240],[480,840],[1460,1640],[2600,2830]];
export const field=(s:number)=>meadows.some(([a,b])=>s>=a&&s<=b);
export const opening=(s:number)=>meadows.some(([a,b])=>s>=a+8&&s<b-8);
export function surface(d:number){
 return d<7?'DIRT':d<9?'GRAVEL':d<40?'GRASS':d<45?'MUD':d<64?'GRASS':d<73?'SAND':'SHALLOW_WATER';
}
export function elevation(s:number,d:number){
 const amplitude=Math.min(1,(d-6)/10);
 return baseY(s)+amplitude*(.48*Math.sin(s*.09+d*.13)+.16*Math.cos(d*.37)+.055*Math.sin(s*.7)) - Math.max(0,d-64)*.16;
}
export function buildGround(world:World){
 const material=new T.MeshStandardMaterial({vertexColors:true,map:landscapeMap('meadow'),roughness:.94});
 const grass=new T.MeshStandardMaterial({side:T.DoubleSide,color:0xffffff});
 const blade=new T.BufferGeometry();
 const tips:number[]=[];
 for(let j=0;j<8;j++){
  const x=.28*Math.cos(j*2.4),z=.25*Math.sin(j*2.4);
  tips.push(x-.045,0,z,x+.045,0,z,x+.12,.19+.02*j,z+.08);
 }
 blade.setAttribute('position',new T.Float32BufferAttribute(tips,3));blade.computeVertexNormals();
 grass.onBeforeCompile=shader=>{
  shader.uniforms.breeze={value:0};grass.userData.time=shader.uniforms.breeze;
  shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x+=position.y*.32*sin(breeze+instanceMatrix[3].x*.7+instanceMatrix[3].z*.24);');
 };
 for(const [a,b] of meadows){
  const v:number[]=[],uv:number[]=[],idx:number[]=[],colors:number[]=[],poses:T.Matrix4[]=[];
  const palette={GRASS:0x70884a,DIRT:0x967250,GRAVEL:0x898071,MUD:0x69503e,SAND:0xd5b779,SHALLOW_WATER:0x426d74};
  for(let s=a;s<=b;s+=2)for(let d=6;d<=86;d++){
   const i=v.length/3,x=baseX(s)-d,y=elevation(s,d),noise=Math.sin(s*31+d*13)*43758.54%1;
   v.push(x,y,-s);uv.push(x/8,s/8);colors.push(...new T.Color(palette[surface(d)]).multiplyScalar(1.55+.09*noise+.12*Math.sin(d*.31+s*.12)+.06*Math.sin(d*.94-s*.68)).toArray());
   if(s<b&&d<86)idx.push(i,i+81,i+1,i+1,i+81,i+82);
   if(surface(d)==='GRASS'&&noise>-.35){
    const u=s+.85*noise,r=d+.45*Math.cos(s*d);
    poses.push(new T.Matrix4().makeRotationY(noise*6).scale(new T.Vector3(1,.85+noise*.45,1)).setPosition(baseX(u)-r,elevation(u,r)-.025,-u));
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;world.scene.add(mesh);
  world.ground.add(world.physics.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(idx))).handle);
  const clusters=new Map<number,T.Matrix4[]>();
  for(const matrix of poses){
   const key=Math.floor(-matrix.elements[14]/48);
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
   world.plantings.push({plants,station:key*48+24,total:cluster.length});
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

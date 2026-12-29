import R from '@dimforge/rapier3d-compat';
import {baseX,baseY,branchX,branchSurfaceBounds} from '../src/world/routes.ts';
await R.init();const w=new R.World({x:0,y:-9.81,z:0});
function strip(start,end,xAt,width,active=()=>true){
 const v=[],idx=[];let previous=false;
 for(let s=start;s<=end;s+=2){const x=xAt(s),y=baseY(s),n=v.length/3;v.push(x-width/2,y,-s,x+width/2,y,-s);
  if(previous&&active(s))idx.push(n-2,n-1,n,n-1,n+1,n);previous=active(s);}
 w.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(idx)));
}
strip(660,3430,baseX,12);
{
 const v=[],idx=[];let previousWidth=0;
 for(let s=850;s<=1450;s+=2){
  const n=v.length/3,{left,right}=branchSurfaceBounds(s,branchX(s,0),5),width=right-left,y=baseY(s);
  v.push(left,y,-s,right,y,-s);
  if(n>0&&previousWidth>0)idx.push(n-2,n-1,n);
  if(n>0&&width>0)idx.push(n-1,n+1,n);
  previousWidth=width;
 }
 w.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(idx)));
}
w.step();const missing=[];
for(let s=850;s<=1100;s+=0.25)for(const dx of [-1,0,1]){
 const hit=w.castRay(new R.Ray({x:branchX(s,0)+dx,y:5,z:-s},{x:0,y:-1,z:0}),10,true);
 if(!hit)missing.push({s,dx});
}
console.log(JSON.stringify({missing:missing.slice(0,30),count:missing.length}));if(missing.length)process.exitCode=1;w.free();

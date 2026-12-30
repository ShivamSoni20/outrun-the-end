import * as T from 'three';

// Clone materials before tuning so light and damage changes stay on this car.
export function finishVehicle(root:T.Object3D){
 const copies=new Map<T.Material,T.Material>();
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  const finish=(m:T.Material)=>{
   let copy=copies.get(m);if(copy)return copy;
   if(m instanceof T.MeshStandardMaterial&&/yellow/i.test(m.name)){
    copy=new T.MeshPhysicalMaterial({color:m.color,metalness:.57,roughness:.235,clearcoat:1,
     clearcoatRoughness:.095,map:m.map,normalMap:m.normalMap,envMapIntensity:1.25});
   }else{
    copy=m.clone();
    if(copy instanceof T.MeshStandardMaterial){
     copy.envMapIntensity=1.1;
     if(/rubber|tyre|tire/i.test(copy.name)){copy.roughness=.87;copy.metalness=.02;}
     if(/alloy|rim|chrome/i.test(copy.name)){copy.roughness=.28;copy.metalness=.85;}
     if(/smoke|glass/i.test(copy.name)){copy.transparent=true;copy.roughness=.105;copy.envMapIntensity=1.65;copy.opacity=.66;copy.depthWrite=false;copy.color.setHex(0x536d80);}
    }
   }
   copy.name=m.name;copies.set(m,copy);return copy;
  };
  o.material=Array.isArray(o.material)?o.material.map(finish):finish(o.material);
 });
}
export class ContactShadow {
 readonly mesh:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
 constructor(scene:T.Scene){
  const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;
  const g=ctx.createRadialGradient(64,64,12,64,64,63);
  g.addColorStop(0,'rgba(0,0,0,.65)');g.addColorStop(.55,'rgba(0,0,0,.43)');g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(c);
  this.mesh=new T.Mesh(new T.PlaneGeometry(2.8,5.6),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  this.mesh.rotation.order='YXZ';this.mesh.rotation.x=-Math.PI/2;scene.add(this.mesh);
 }
 update(pos:T.Vector3,yaw:number,ground:number){this.mesh.position.set(pos.x,ground+.035,pos.z);this.mesh.rotation.y=yaw;}
}

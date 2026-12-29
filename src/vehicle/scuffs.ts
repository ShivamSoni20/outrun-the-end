import * as T from 'three';
export function addScuffs(car:T.Object3D){
 const group=new T.Group();const mat=new T.MeshStandardMaterial({color:0x594b34,roughness:0.9,side:T.DoubleSide});
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const scratch=new T.Mesh(new T.PlaneGeometry(0.18+i*0.025,0.012+i*0.002),mat);
  scratch.position.set(side*0.953,0.58+i*0.047,0.75-i*0.13);
  scratch.rotation.order='YXZ';scratch.rotation.y=side*Math.PI/2;scratch.rotation.z=0.12+i*0.03;group.add(scratch);
 }
 group.visible=false;car.add(group);return group;
}

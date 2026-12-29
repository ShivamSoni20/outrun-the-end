import * as T from 'three';
import {heading,roadX,roadY} from '../core/rules';

type Panel={mesh:T.Object3D;position:T.Vector3;rotation:T.Quaternion;scale:T.Vector3;end:T.Vector3;endRotation:T.Quaternion};

export class DoorDeployment {
 private panels:Panel[]=[];
 private elapsed=0;
 constructor(private scene:T.Scene){}
 begin(car:T.Object3D){
  this.clear();this.elapsed=0;car.updateMatrixWorld(true);
  for(const side of [-1,1]){
   const door=car.getObjectByName(side<0?'Door_L':'Door_R');if(!door)continue;
   const position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3();door.matrixWorld.decompose(position,rotation,scale);
   const mesh=door.clone(true);mesh.visible=true;mesh.position.copy(position);mesh.quaternion.copy(rotation);mesh.scale.copy(scale);this.scene.add(mesh);
   const end=new T.Vector3(roadX(374)+side*0.94,roadY(374)+0.015,-374);
   const endRotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),heading(374)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),side*Math.PI/2)).multiply(rotation);
   this.panels.push({mesh,position,rotation,scale,end,endRotation});
  }
 }
 update(dt:number){
  if(!this.panels.length)return;
  this.elapsed=Math.min(0.85,this.elapsed+dt);const t=this.elapsed/0.85;const ease=t*t*(3-2*t);
  for(const p of this.panels){p.mesh.position.lerpVectors(p.position,p.end,ease);p.mesh.position.y+=Math.sin(t*Math.PI)*0.7;p.mesh.quaternion.slerpQuaternions(p.rotation,p.endRotation,ease);p.mesh.scale.copy(p.scale);p.mesh.scale.z*=1+ease*4;}
  if(t>=1)this.clear();
 }
 clear(){for(const p of this.panels)this.scene.remove(p.mesh);this.panels=[];}
}

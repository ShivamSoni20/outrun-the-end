import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {box} from './model';

export async function italia(){
 const base=import.meta.env.BASE_URL;
 const decoder=new DRACOLoader().setDecoderPath(base+'draco/').setWorkerLimit(2);
 try{
  const {scene:root}=await new GLTFLoader().setDRACOLoader(decoder).loadAsync(base+'models/ferrari.glb');
  const get=(name:string)=>{
   const obj=root.getObjectByName(name);
   if(!obj)throw Error('Ferrari missing '+name);
   return obj;
  };
  const finish=(name:string,material:T.Material)=>{
   const mesh=get(name) as T.Mesh;
   if(!mesh.isMesh)throw Error('Missing mesh '+name);
   mesh.material=material;
  };
  const paint=new T.MeshPhysicalMaterial({color:0xd51c11,metalness:.52,roughness:.23,clearcoat:1,clearcoatRoughness:.09});
  paint.name='Body paint';
  const alloy=new T.MeshStandardMaterial({color:0x717983,metalness:.94,roughness:.24});alloy.name='Polished';
  const trim=new T.MeshStandardMaterial({color:0x191d22,roughness:.36,metalness:.54});trim.name='Piano black';
  const glass=new T.MeshPhysicalMaterial({color:0x536d80,roughness:.09,transparent:true,opacity:.47,depthWrite:false});glass.name='Smoke';
  finish('body',paint);finish('trim',trim);finish('glass',glass);
  finish('lights_red',new T.MeshStandardMaterial({color:0x920606,emissive:0xff1002}));
  for(const code of ['fl','fr','rl','rr']){
   finish('rim_'+code,alloy);
   get('wheel_'+code).name='Wheel_'+code.toUpperCase();
  }
  get('body').name='Body';get('glass').name='Glass';get('interior_dark').name='Interior';get('lights_red').name='BrakeLights';
  // The production shell is one mesh. Detachable side armour supplies the bridge rails.
  for(const side of [-1,1]){
   const suffix=side<0?'L':'R';
   box(root,'Door_'+suffix,[.085,.115,1.53],[side*.94,.19,.12],trim,.035);
   box(root,'Strut_'+suffix,[.065,.105,.32],[side*.94,.19,1.05],alloy,.022);
   box(root,'Lamp_'+suffix,[.15,.03,.07],[side*.7,.55,-1.88],new T.MeshStandardMaterial({color:0xffffff,emissive:0xffe6bb}),.012);
  }
  box(root,'Battery',[.32,.09,.26],[0,.25,1.98],trim,.025);
  box(root,'Turbo',[.54,.08,.16],[0,.33,2.04],trim,.024);
  box(root,'Hood',[1.32,.035,.13],[0,.19,-1.93],trim,.015);
  root.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true}});
  return {root,label:'Ferrari 458 Italia',size:new T.Box3().setFromObject(root,true).getSize(new T.Vector3()).toArray()};
 }finally{decoder.dispose()}
}

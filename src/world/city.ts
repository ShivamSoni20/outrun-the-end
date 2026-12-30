import {relief} from '../rendering/finishes';
import {evergreen,landscapeMap} from './alpine';
import {elevation,field,meadows} from './ground';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {World} from './world';
import {baseX,baseY,branchX,branchOffset,forks,FINISH} from './routes';
import kit from './azure.json';
function baked([positions,indices]:number[][]){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 return geometry;
}
import {facadeTexture} from '../rendering/materials';

const rnd=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
function terrainTexture(){
 const size=256,c=document.createElement('canvas');c.width=c.height=size;
 const ctx=c.getContext('2d')!,pixels=ctx.createImageData(size,size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const a=x/size*Math.PI*2,b=y/size*Math.PI*2;
  const strata=Math.sin(b*9+Math.sin(a*2)*1.8)*9+Math.sin(b*23+Math.sin(a*4))*4;
  const value=Math.max(0,Math.min(255,205+strata+Math.sin(a*5+b*3)*8+(rnd(x+y*size)-.5)*25));
  const i=(y*size+x)*4;pixels.data.set([value,value,value,255],i);
 }
 ctx.putImageData(pixels,0,0);const map=new T.CanvasTexture(c);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map;
}
function palmGeometry(){
 const trunk=new T.CylinderGeometry(.16,.29,6,7,5);
 const p=trunk.getAttribute('position');
 for(let i=0;i<p.count;i++){const y=p.getY(i)+3;p.setX(i,p.getX(i)+y*y*.012);p.setY(i,y);}
 trunk.computeVertexNormals();
 const verts:number[]=[],idx:number[]=[];
 // Each frond is a curved central blade with paired tapered leaflets.
 for(let f=0;f<11;f++){
  const a=f*Math.PI*2/11,dx=Math.cos(a),dz=Math.sin(a),length=2.2+rnd(f+22)*1.3;
  const at=(t:number,side:number,y:number)=>[.43+dx*length*t-dz*side,6+y,dz*length*t+dx*side];
  for(let j=0;j<9;j++){
   const t=j/9,u=(j+1)/9,curve=(v:number)=>Math.sin(v*Math.PI)*.8-v*v*.72,n=verts.length/3;
   verts.push(...at(t,-.035,curve(t)),...at(t,.035,curve(t)),...at(u,0,curve(u)));
   idx.push(n,n+1,n+2);
   for(const side of [-1,1]){
    const k=verts.length/3,w=Math.sin(t*Math.PI)*.52+.08;
    verts.push(...at(t,0,curve(t)),...at(u,0,curve(u)),...at(Math.min(1,u+.08),side*w,curve(u)-.16));
    idx.push(k,k+1,k+2);
   }
  }
 }
 const leaf=new T.BufferGeometry();leaf.setAttribute('position',new T.Float32BufferAttribute(verts,3));leaf.setIndex(idx);leaf.computeVertexNormals();
 return {trunk,leaf};
}
type Batch={mat:T.Material;matrices:T.Matrix4[];colors?:T.Color[]};
type Sector={group:T.Group;s:number};
export class CityWorld {
 private sectors:Sector[]=[];
 private detail:{mesh:T.InstancedMesh;batch:Batch;start:number;end:number}[]=[];
 private lastWindow=-Infinity;
 private cube=new T.BoxGeometry(1,1,1);
 private pole=new T.CylinderGeometry(1,1,1,7);
 private palm=palmGeometry();
 private fir=evergreen();
 private distantFir=this.fir.far;
 private cliffs=new T.MeshStandardMaterial({map:landscapeMap('rock'),vertexColors:true,roughness:1});
 private rock=new T.IcosahedronGeometry(1,1);
 private glazing=new T.MeshStandardMaterial({color:0xffffff,metalness:.66,roughness:.24});
 private steel=new T.MeshStandardMaterial({color:0x364653,roughness:.55,metalness:.65});
 private concrete=new T.MeshStandardMaterial({color:0x879497,roughness:.86});
 private light=new T.MeshStandardMaterial({color:0xffcf7b,emissive:0xff9e37,emissiveIntensity:1.6});
 private leafMat=new T.MeshStandardMaterial({color:0x486b4c,roughness:.9,side:T.DoubleSide});
 private bark=new T.MeshStandardMaterial({color:0x78644e,roughness:1});
 private terrain=new T.MeshStandardMaterial({vertexColors:true,map:terrainTexture(),roughness:1});
 private arcade=baked(kit.arcade);
 private glow=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 tint;varying float fade;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(1100./max(1.,-p.z),3.,130.);
    tint=color;fade=1.-smoothstep(28.,105.,-p.z);
   }`,
  vertexColors:true,
  fragmentShader:`varying vec3 tint;varying float fade;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float d=dot(p,p);
    gl_FragColor=vec4(tint,fade*(.17*exp(-19.*d)+.32*exp(-145.*d)));
   }`
 });
 private wagon=baked(kit.wagon);
 private trim=baked(kit.trim);
 private emergency=new T.MeshStandardMaterial({color:0xda301a,emissive:0xff2109,emissiveIntensity:2});
 private bench=baked(kit.bench);
 private facade:T.MeshStandardMaterial[];
 private signPlane=new T.PlaneGeometry(1,1);
 private shopSigns:T.MeshStandardMaterial[]=[];
 private cranes:T.Group[]=[];
 private wind={value:0};
 private windShader=false;
 constructor(private world:World,private water:T.Material){
  Object.assign(this.concrete,relief('limestone'));
  Object.assign(this.cliffs,relief('granite'));
  Object.assign(this.bark,relief('bark'));
  Object.assign(this.terrain,relief('soil'));
  Object.assign(this.glazing,relief('glass'));
  this.glazing.normalScale.set(.28,.28);
  this.cliffs.normalScale.set(.12,.12);
  this.concrete.normalScale.set(.25,.25);
  Object.assign(this.steel,relief('brushed'));this.steel.normalScale.set(.22,.22);
  this.facade=[0,1,2,3].map(k=>new T.MeshStandardMaterial({map:facadeTexture(k),...relief('facade',k),normalScale:new T.Vector2(.43,.43),roughness:k===0?.64:.88,metalness:k===0?.45:.08}));
  for(const name of ['AZURE MARKET','TIDELINE HOTEL','COVE CLINIC','HARBOR WORKS']){
   const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d')!;
   ctx.fillStyle='#213a46';ctx.fillRect(0,0,512,96);ctx.fillStyle='#eac887';
   ctx.font='bold 38px sans-serif';ctx.textAlign='center';ctx.fillText(name,256,61);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   this.shopSigns.push(new T.MeshStandardMaterial({map,emissive:0x80643a,emissiveMap:map,emissiveIntensity:.35}));
  }
  this.fir.mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\n normal=normalize(normal*.65+viewMatrix[1].xyz*.54);');
   shader.uniforms.treeWind=this.wind;
   shader.vertexShader='uniform float treeWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n transformed.x+=.016*position.y*position.y*sin(treeWind*1.4+instanceMatrix[3].x*.21+position.y*2.);');
  };
  this.leafMat.onBeforeCompile=shader=>{
   shader.uniforms.coastWind=this.wind;
   shader.vertexShader='uniform float coastWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n transformed.x += sin(coastWind*1.3 + instanceMatrix[3].z*.09 + position.y)*.055*max(position.y-5.5,0.);');
  };
  for(let s=20;s<FINISH+18;s+=220)this.sector(s);
  this.mountainRange(-275,0x354e49,4);
  this.mountainRange(-620,0x62747c,1);this.mountainRange(500,0x57675e,2);
  for(const [a,b] of meadows)this.shallows(a,b);
  this.waterRibbon(900,1410,()=>18,43,-.85);
  this.waterRibbon(967,1333,s=>branchOffset(s,850,1450,38),9.95,.048);
  this.waterRibbon(930,1370,()=>65,46,-.85);
  this.waterRibbon(1665,2240,()=>145,180,-1.4);
  this.bridge();this.harbour();
 }
 private shallows(a:number,b:number){
  if(!(this.water instanceof T.ShaderMaterial))return;
  const mat=this.water.clone();mat.uniforms=this.water.uniforms;
  mat.transparent=true;mat.depthWrite=false;
  mat.vertexShader='attribute float bed;varying float bedDepth;\n'+mat.vertexShader
   .replace('world=p.xyz;', 'bedDepth=p.y-bed;world=p.xyz;')
   .replace('abs(p.y)*.4','0.048');
  mat.fragmentShader='varying float bedDepth;\n'+mat.fragmentShader
   .replace('float depth=smoothstep(6.,world.y>-2.?34.:115.,shore);','float depth=smoothstep(0.,1.8,bedDepth);')
   .replace('shore-edge+sin(a+time)*.72+ripple','bedDepth*5.-.7+sin(a+time)*.42+ripple*.25')
   .replace('vec4(col,1.)','vec4(col,clamp(.36+depth*.61+foam*.24,0.,1.))');
  const v:number[]=[],bed:number[]=[],indices:number[]=[];
  for(let s=a;s<=b;s+=2)for(let d=66;d<=86;d++){
   const i=bed.length;
   v.push(baseX(s)-d,baseY(s)-1.44,-s);
   bed.push(elevation(s,d));
   if(s<b&&d<86)indices.push(i,i+21,i+1,i+1,i+21,i+22);
  }
  const g=new T.BufferGeometry();g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('bed',new T.Float32BufferAttribute(bed,1));
  const mesh=new T.Mesh(g,mat);mesh.name='Tidal shallows';this.world.scene.add(mesh);
 }
 private waterRibbon(start:number,end:number,offset:(s:number)=>number,width:number,y:number){
  const v:number[]=[],idx:number[]=[],cols=12,rows=Math.ceil((end-start)/4);
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const s=start+(end-start)*i/rows;v.push(baseX(s)+offset(s)+(j/cols-.5)*width,y,-s);
   if(i<rows&&j<cols){const k=i*(cols+1)+j,l=k+cols+1;idx.push(k,k+1,l,k+1,l+1,l);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
  if(y>0 && this.water instanceof T.ShaderMaterial){
   const film=this.water.clone();film.uniforms=this.water.uniforms;
   film.transparent=true;film.depthWrite=false;
   film.fragmentShader=film.fragmentShader.replace('vec4(col,1.)','vec4(col,.32+.28*fres)');
   this.world.scene.add(new T.Mesh(g,film));
  }else this.world.scene.add(new T.Mesh(g,this.water));
 }
 private sector(start:number){
  const group=new T.Group();this.world.scene.add(group);this.sectors.push({group,s:start+110});
  const batches=new Map<string,Batch>();
  const add=(key:string,geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,a:number,b:number,c:number,rot=0,color?:number)=>{
   let batch=batches.get(key);if(!batch){batch={mat,matrices:[],colors:[]};batches.set(key,batch);}
   const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(a,b,c);o.rotation.y=rot;o.updateMatrix();
   batch.matrices.push(o.matrix.clone());batch.colors!.push(new T.Color(color??0xffffff));
   geometries.set(key,geo);
  };
  const geometries=new Map<string,T.BufferGeometry>();
  const box=(mat:T.Material,key:string,x:number,y:number,z:number,a:number,b:number,c:number,rot=0,color?:number)=>
   add(key,this.cube,mat,x,y,z,a,b,c,rot,color);
  const end=Math.min(start+220,FINISH+18),palette=[0xb7c9d2,0xd5c3a9,0x91a9b5,0xd2ccc0];
  for(let s=start;s<end;s+=18){
   const x=baseX(s),y=baseY(s),n=s+41;
   // Shore palms sit outside the carriageway, with a clear ocean view.
   if(!field(s)&&(s<850||s>1450&&s<1650||s>2250&&s<2850||s>3300)){
    const px=x-10-rnd(n)*4,scale=.8+rnd(n+1)*.4;
    add('palm-trunk',this.palm.trunk,this.bark,px,y-.8,-s,scale,scale,scale,rnd(n)*6);
    add('palm-leaf',this.palm.leaf,this.leafMat,px,y-.8,-s,scale,scale,scale,rnd(n)*6);
   }
   // Bollards, reflective studs and service furniture.
   if(!field(s))box(this.steel,'steel',x-6.5,y+.7,-s,.13,1.4,.13);
   if(!field(s))box(this.light,'light',x-6.5,y+1.25,-s,.17,.16,.17);
   for(const side of [-1,1]){
    box(this.light,'light',x+side*5.65,y+.035,-s,.16,.055,.32);
    box(this.steel,'steel',x+side*4.8,y+.016,-s,.32,.022,.65);
   }
   if(!field(s)&&(s-start)%36===0){
    box(this.steel,'steel',x-7,y+3.1,-s,.14,6.2,.14);
    box(this.steel,'steel',x-6.3,y+6.1,-s,1.5,.13,.16);
    box(this.light,'light',x-5.7,y+6,-s,.85,.08,.28);
   }
   if(s<700&&(s<300||s>470)&&(s-start)%36===0){
    const k=Math.floor(rnd(n+2)*3),sx=x+23+rnd(n)*8,z=-s,h=4.6+rnd(n+3)*4,w=8+rnd(n+4)*4,d=10;
    box(this.facade[k],'facade'+k,sx,y-1.8+h/2,z,w,h,d);
    box(this.steel,'steel',sx,y-1.8+h+.15,z,w+.5,.3,d+.5);
    // Recessed glazing, deep balcony returns and bays that project toward the street.
    const inset=sx-w*.5;
    const floors=2+Math.floor(rnd(n+12)*5);
    const bottom=y+h-1.8;
    for(let floor=0;floor<floors;floor++){
     const level=bottom+floor*3.16;
     const setback=floor>=floors-1?1.15:0;
     box(this.facade[0],'facade0',sx+setback,level+1.5,z,w-setback*2,3.1,d-.5);
     box(this.concrete,'concrete',sx+setback-.55,level,z,w+1.36-setback*2,.22,d+.25);
     for(const off of [-4.55,-1.54,1.54,4.55]){
      box(this.steel,'steel',inset+setback*2-.31,level+1.56,z+off,.65,3.12,.2);
     }
     for(const off of [-3.05,0,3.05]){
      box(this.facade[0],'facade0',inset+setback*2-.1,level+1.6,z+off,.13,2.48,2.66);
      box(this.concrete,'concrete',inset+setback*2-.3,level+.37,z+off,.67,.14,2.78);
     }
     box(this.steel,'steel',inset+setback*2-1.17,level+1,z,.09,.11,9.8);
     for(const off of [-4.8,0,4.8])box(this.steel,'steel',inset+setback*2-1.17,level+.52,z+off,.09,1,.09);
    }
    box(this.concrete,'concrete',sx+.9,bottom+floors*3.16,z,w-1.35,.34,d);
    // Street-facing arcade, illuminated transoms and projecting sunshades.
    const face=sx-w/2;
    for(let j=-2;j<=2;j++){
     box(this.concrete,'concrete',face-.19,y+1.34,z+j*2.36,.44,3.42,.28);
     if(j<2)box(this.steel,'steel',face-.08,y+2.45,z+j*2.36+1.18,.2,.13,2.22);
    }
    box(this.steel,'steel',face-.72,y+2.73,z,1.7,.16,10.4);
    box(this.light,'light',face-1.48,y+2.61,z,.09,.07,9.8);
    box(this.concrete,'concrete',sx,y+h-1.76,z,w+.45,.24,d+.45);
    box(this.steel,'steel',sx+1,bottom+floors*3.16+.79,z,2.5,1.24,3);
    box(this.concrete,'concrete',sx,y-1.5,z,w+1,.55,d+1);
    box(this.light,'light',sx,y+.7,z+d/2+.06,w*.65,.07,.08);
    add('shop'+k,this.signPlane,this.shopSigns[k],sx,y+1.7,z+d/2+.08,w*.8,1.05,1);
    box(this.steel,'steel',sx,y+1.05,z+d/2+.7,w*.9,.14,1.5);
   }
   if(s>935&&s<1370&&(s-start)%36===0){
    const sx=branchX(s,0)+17,z=-s,h=5+rnd(n+9)*5,k=1+Math.floor(rnd(n+3)*3);
    box(this.facade[k],'facade'+k,sx,y-1+h/2,z,8,h,11);
    box(this.concrete,'concrete',sx,y-1.2,z,9,.45,12);
    box(this.steel,'steel',sx,y-1+h+.1,z,8.5,.25,11.5);
    box(this.steel,'steel',sx,y+1,z+5.8,7,.18,1.8);
    add('shop'+k,this.signPlane,this.shopSigns[k],sx,y+1.7,z+5.6,6,1,1);
    for(const side of [-1,1]){
     box(this.steel,'steel',branchX(s,0)+side*5.2,y+.55,z,.1,1.1,.1);
     box(this.light,'light',branchX(s,0)+side*5.2,y+1,z,.16,.13,.16);
    }
   }
  }
  for(let t=start;t<end;t+=6){
   const s=t+3,y=baseY(s),z=-s;
   const x=baseX(s)+branchOffset(s,850,1450,38)+branchOffset(s,1650,2250,42)+branchOffset(s,2390,2570,13);
   if(s>300&&s<480||s>2840&&s<3310)continue;
   const edge=(at:number)=>baseX(at)+branchOffset(at,850,1450,38)+branchOffset(at,1650,2250,42)+branchOffset(at,2390,2570,13);
   const angle=-Math.atan2(edge(s+2)-edge(s-2),4);
   box(this.concrete,'concrete',x+7.67,y+.11,z,.32,.21,6.06/Math.cos(angle),angle,0xcbd1cd);
   for(const dz of [-2,0,2])box(this.steel,'steel',edge(s-dz)+10.5,y+.065,z+dz,5.4,.009,.022,angle);
   box(this.concrete,'concrete',x+11,y-1.94,z,7,4,6.25/Math.cos(angle),angle);
   if((t-start)%24!==0||Math.abs(s-110)<15)continue;
   box(this.steel,'steel',x+8,y+2.9,z,.14,5.8,.14);
   box(this.light,'light',x+7.6,y+5.7,z,1.25,.12,.32);
   box(this.steel,'steel',x+8,y+.46,z-2,.65,.92,.8);
   if(s>1640&&s<2250)continue;
   const k=s>2250?3:Math.floor(rnd(t)*3),h=k===3?8:12+Math.floor(rnd(t+1)*7)*3;
   box(this.facade[k],'facade'+k,x+19,y+h/2-1,z,11,h+2,17,angle);
   box(this.steel,'steel',x+19,y+h,z,11.5,.45,17.5,angle);
   box(this.concrete,'concrete',x+18,y+h+1,z,4,2,5);
   for(let j=3;j<h;j+=k===1?3:6){
    box(this.concrete,'concrete',x+13,y+j,z,2,.18,16,angle);
    box(this.steel,'steel',x+12.15,y+j+.7,z,.1,.15,16,angle);
   }
   const accent=[0xb45232,0x155460,0x314458,0x823e2e][k];
   const front=x+12.94;
   add('shop-frame',this.arcade,this.concrete,front,y+.09,z,1,1,1,angle,accent);
   add('street-seat',this.bench,this.steel,x+8.9,y+.08,z+3,1,1,1,angle,0xbd9065);
   box(this.glazing,'glazing',front,y+1.42,z,.14,2.68,11.8,angle,0x254455);
   add('shop'+k,this.signPlane,this.shopSigns[k],x+10.78,y+3.23,z,5,.87,1,angle-Math.PI/2);
   for(const dz of [-4.3,-2.9,2.9,4.3]){
    box(this.light,'light',front-.17+Math.sin(angle)*dz,y+1.93,z+Math.cos(angle)*dz,.04,.065,1.1,angle);
   }
   box(this.steel,'steel',x+12.4,y+3,z,3,.25,14,angle);
   box(this.light,'light',x+11,y+2.85,z,.14,.09,12,angle);
   for(const dz of [-5,0,5])box(this.concrete,'concrete',x+11.5,y+1.5,z+dz,.4,3,.4);
   if(rnd(t+7)<.4){
    add('wagon',this.wagon,this.glazing,x+9.5,y+.06,z,1,1,1,angle,0xc4d6de);
    add('trim',this.trim,this.steel,x+9.5,y+.06,z,1,1,1,angle,0x575c68);
    for(const side of [-1,1]){
     box(this.emergency,'response',x+9.5+side*.68+Math.sin(angle)*2.25,y+.86,z+Math.cos(angle)*2.25,.34,.13,.06,angle);
    }
    box(this.emergency,'response',x+9.5,y+1.67,z,.94,.15,.27,angle);
   }
  }
  const industrial=start>=2220&&start<2860,coast=start>=1450&&start<2220;
  if(start<=110&&end>110){
   const x=baseX(110)+17,z=-110;
   box(this.facade[1],'facade1',x,6.2,z,8,15,12);
   box(this.concrete,'concrete',x,-.7,z,9,1.1,13);
   box(this.steel,'steel',x,13.8,z,8.6,.35,12.5);
   for(let floor=1;floor<4;floor++)box(this.concrete,'concrete',x,-1+floor*3.7,z,8.3,.18,12.3);
  }
  const count=industrial?5:coast?3:8;
  for(let i=0;i<count;i++){
   const s=start+12+(end-start-24)*rnd(start+i*33),n=start*3+i*17;
   const x=baseX(s)+65+rnd(n+1)*95,y=-1.8,z=-s,kind=industrial?3:(i+Math.floor(start/220))%4;
   const w=industrial?18+rnd(n+2)*12:10+rnd(n+2)*12,d=12+rnd(n+3)*12;
   const h=industrial?5+rnd(n+4)*5:12+rnd(n+4)*(start<850?48:34);
   const key='facade'+kind;
   box(this.facade[kind],key,x,y+h/2,z,w,h,d,0,palette[Math.floor(rnd(n+5)*4)]);
   box(this.concrete,'concrete',x,y+.4,z,w+1,.8,d+1);
   box(this.steel,'steel',x,y+h+.18,z,w+.4,.36,d+.4);
   if(h>15){
    box(this.facade[kind],key,x,y+h+2,z,w*.64,4,d*.65);
    box(this.steel,'steel',x,y+h+4.1,z,w*.68,.3,d*.7);
   }
   box(this.concrete,'concrete',x+w*.22,y+h+1,z-d*.22,2.2,1.6,3);
   if(i%3===0)add('poles',this.pole,this.steel,x,y+h+5,z,.09,5,.09);
   if(kind===1||kind===2){
    for(let floor=4;floor<h-1;floor+=3.65){
     box(this.concrete,'concrete',x-w/2-.66,y+floor,z,1.5,.2,d*.82);
     box(this.steel,'steel',x-w/2-1.32,y+floor+.93,z,.09,.11,d*.82);
     for(const side of [-1,1])box(this.steel,'steel',x-w/2-1.32,y+floor+.49,z+side*d*.395,.09,.94,.09);
    }
   }
   // Projecting window frames and recessed panes on the street-facing elevation.
   if(!industrial){
    const face=x-w/2;
    const bays=Math.max(3,Math.floor(d/3.1)),spacing=d/bays;
    for(let floor=1;floor<Math.floor(h/3.5);floor++){
     const level=y+floor*3.5;
     for(let bay=0;bay<bays;bay++){
      const zc=z-d/2+(bay+.5)*spacing;
      const tint=rnd(n+floor*61+bay*7)>.83?0x9e8865:
       [0x294659,0x3f5969,0x506673][(floor+bay+kind)%3];
      box(this.steel,'steel',face-.09,level+1.32,zc,.18,2.58,spacing-.22);
      box(this.glazing,'glazing',face-.195,level+1.32,zc,.06,2.29,spacing-.49,0,tint);
      if(kind!==0)box(this.concrete,'concrete',face-.27,level+.09,zc,.51,.13,spacing-.1);
     }
    }
   }
   for(let unit=0;unit<3;unit++){
    const ux=x-w*.22+unit*w*.19;
    box(this.steel,'steel',ux,y+h+.55,z+d*.22,1.35,.72,2.2);
    box(this.concrete,'concrete',ux,y+h+.94,z+d*.22,1.43,.12,2.27);
   }
   // Horizontal ledges break up the facade at the scale of each building.
   if(kind===1||kind===2)for(let j=1;j<4;j++)
    box(this.concrete,'concrete',x,y+h*j/4,z,w+.25,.12,d+.25);
  }
  if(industrial){
   for(let i=0;i<12;i++){
    const s=start+12+i*16,x=baseX(s)+57+(i%3)*5;
    box(this.facade[3],'facade3',x,.25+Math.floor(i%2)*1.9,-s,2.6,2.3,6,0,[0x9b5843,0x507983,0x9a8b64][i%3]);
   }
   const crane=new T.Group();const s=start+100;crane.position.set(baseX(s)+55,0,-s);
   const upright=new T.Mesh(new T.BoxGeometry(1,18,1),this.steel);upright.position.y=8;crane.add(upright);
   const arm=new T.Mesh(new T.BoxGeometry(18,.8,.8),this.light);arm.position.set(-6,16,0);arm.rotation.z=.12;crane.add(arm);
   const cable=new T.Mesh(new T.CylinderGeometry(.06,.06,10,5),this.steel);cable.position.set(-13,10,0);crane.add(cable);
   group.add(crane);this.cranes.push(crane);
  }
  // Paint on separated branches follows their own centreline.
  for(const [index,f] of forks.entries())for(let s=Math.max(start,f.start+12);s<Math.min(end,f.end-12);s+=8){
   if(branchOffset(s,f.start,f.end,f.offset)<12)continue;
   const x=branchX(s,index),y=baseY(s);
   box(this.light,'light',x,y+.035,-s,.12,.025,2.8);
   for(const side of [-1,1])box(this.light,'light',x+side*4.5,y+.04,-s,.12,.035,.3);
  }
  // Foam flecks follow the shallow-water edge without adding collisions.
  for(let s=start;s<end;s+=9){
   const x=baseX(s)-37-rnd(s)*3;
   box(this.concrete,'concrete',x,-4.65,-s,.18+rnd(s+1)*.6,.025,1+rnd(s+2)*2);
  }
  for(let s=start;s<end;s+=7){
   const x=baseX(s)-23-rnd(s+8)*12,y=baseY(s)-3.3;
   add('shore-rock',this.rock,this.concrete,x,y,-s,1+rnd(s)*2,.5+rnd(s+2)*1.2,1+rnd(s+3)*2,rnd(s)*6,0x797c73);
  }
  // Windbreaks grow in uneven stands above the tidal flats.
  for(let station=start;station<end;station+=38){
   if(!field(station)||rnd(station+22)<.23)continue;
   const depth=29+29*rnd(station+48);
   for(let j=0;j<12;j++){
    const k=station*13+j*17,s=station+rnd(k)*31;
    if(!field(s))continue;
    const d=depth+12*(rnd(k+2)-.5),x=baseX(s)-d,y=elevation(s,d);
    const h=4+9*rnd(k+3),w=h*(.76+.4*rnd(k+7));
    if(d>27)this.world.fixedBox([.18,h*.32,.18],new T.Vector3(x,y+h*.32,-s));
    add('fir',this.fir.geo,this.fir.mat,x,y-.22,-s,w,h,w,rnd(k)*6,[0xffffff,0xcadcbc,0xe4e2ba][j%3]);
    add('distant-fir',this.distantFir,this.fir.mat,x,y-.22,-s,w,h,w,rnd(k)*6,[0xffffff,0xcadcbc,0xe4e2ba][j%3]);
   }
  }
  for(const [key,batch] of batches){
   const mesh=new T.InstancedMesh(geometries.get(key)!,batch.mat,batch.matrices.length);
   batch.matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,batch.colors![i]);});
   mesh.name=key;
   if(['shop-frame','street-seat','wagon','trim','response'].includes(key)){
    mesh.computeBoundingSphere();
    this.detail.push({mesh,batch,start,end});
   }
   if(key.startsWith('facade'))mesh.renderOrder=-2;
   mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }
  // One additive point batch per sector for lamp halos.
  const lights:number[]=[],hues:number[]=[];
  for(const key of ['light','response']){
   for(const m of batches.get(key)?.matrices??[]){
    const e=m.elements;
    if(e[13]<1.5||e[13]>7||Math.abs(e[0])<.5)continue;
    lights.push(e[12]-.15,e[13]+.06,e[14]+.25);
    hues.push(1,key==='response'?.08:.64,key==='response'?.025:.26);
   }
  }
  if(lights.length){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(lights,3));
   g.setAttribute('color',new T.Float32BufferAttribute(hues,3));
   const halos=new T.Points(g,this.glow);halos.name='halos';group.add(halos);
  }
  this.land(start,end,group);
  group.updateMatrixWorld(true);
  group.traverse(o=>{o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false;});
 }
 private land(start:number,end:number,group:T.Group){
  // A sloping shore and inland shelf stay below all driving surfaces.
  const v:number[]=[],colors:number[]=[],uv:number[]=[],idx:number[]=[];
  const offsets=[-65,-38,-20,-9,6,25,70,160,270],heights=[-7,-5.3,-2.1,-.7,-.7,-1.5,-1.8,-2.5,-4];
  const palette=[0x344c51,0x56635c,0x8a806c,0x737b67,0x697164,0x666e61,0x626a60,0x5c655c,0x535d55];
  const rows=Math.ceil((end-start)/8);
  for(let i=0;i<=rows;i++){
   const s=start+(end-start)*i/rows;
   offsets.forEach((off,j)=>{
    const n=rnd(s*3+j*11)-.5,weight=j===3||j===4?0:1;
    const flood=s>890&&s<1410&&off>6,coast=s>1650&&s<2250&&off>55;
    v.push(baseX(s)+off+n*3*weight,baseY(s)+heights[j]+n*.7*weight-(flood?2:0)-(coast?5:0),-s);
    uv.push((baseX(s)+off)/28,s/28);
    const c=new T.Color(palette[j]).multiplyScalar(.85+rnd(s+j)*.23);colors.push(c.r,c.g,c.b);
    if(i<rows&&j<offsets.length-1){const k=i*offsets.length+j,l=k+offsets.length;idx.push(k,k+1,l,k+1,l+1,l);}
   });
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const land=new T.Mesh(g,this.terrain);land.receiveShadow=true;group.add(land);
 }
 private mountainRange(offset:number,colour:number,seed:number){
  const v:number[]=[],c:number[]=[],uv:number[]=[],idx:number[]=[],rows=360,cols=28;
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const s=-500+i*15,t=j/cols,shape=Math.sin(t*Math.PI)**1.5;
   const ridge=.48+.22*Math.sin(s*.008+seed)+.15*Math.sin(s*.021+seed*3)+.1*Math.sin(s*.046);
   const spurs=Math.sin(s*.064+9*t+Math.sin(t*14))*9+Math.sin(s*.138+t*22)*4;
   const y=-9+shape*((seed===4?18:65)+ridge*(seed===4?102:220)+spurs+(rnd(i*31+j*13)-.5)*12);
   v.push(offset+(t-.5)*240+Math.sin(s*.006)*38,y,-s);
   uv.push((offset+(t-.5)*240)/48,(s+y*.3)/48);
   const col=new T.Color(colour).lerp(new T.Color(0xe2e2d9),T.MathUtils.smoothstep(y+spurs*1.6,142,213)).multiplyScalar(.84+rnd(i*23+j)*.19);
   c.push(col.r*1.9,col.g*1.9,col.b*1.9);
   if(i<rows&&j<cols){const k=i*(cols+1)+j,l=k+cols+1;idx.push(k,k+1,l,k+1,l+1,l);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  // Share the full ridge normals and UVs across independently culled spans.
  for(let row=0;row<rows;row+=60){
   const section=new T.BufferGeometry();
   for(const [key,attr] of Object.entries(g.attributes))section.setAttribute(key,attr);
   section.setIndex(idx.slice(row*cols*6,(row+60)*cols*6));
   const bounds=new T.Box3(),p=new T.Vector3();
   for(let j=row*(cols+1);j<(row+61)*(cols+1);j++)bounds.expandByPoint(p.fromArray(v,j*3));
   section.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
   const m=new T.Mesh(section,this.cliffs);m.name='Ridge';m.renderOrder=960;this.world.scene.add(m);
  }
 }
 private bridge(){
  const group=new T.Group();group.name='Suspension bridge';
  const matrices:T.Matrix4[]=[];
  const box=(x:number,y:number,z:number,a:number,b:number,c:number)=>{
   const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(a,b,c);o.updateMatrix();matrices.push(o.matrix.clone());
  };
  const truss=baked(kit.truss);
  for(const s of [2900,3090]){
   const frame=new T.Mesh(truss,this.steel);
   frame.position.set(baseX(s),baseY(s),-s);frame.castShadow=true;group.add(frame);
   const x=baseX(s),y=baseY(s);
   for(const side of [-1,1]){
    box(x+side*7,y+5,-s,1.05,23,1.3);
    box(x+side*7,y-5,-s,2.5,5,3.4);
   }
   box(x,y+15.5,-s,15,1,1.4);box(x,y+11.8,-s,14,.45,1.1);
  }
  const cableMat=this.steel;
  for(const side of [-1,1]){
   const spans=[[2770,2900,3,16],[2900,3090,16,16],[3090,3240,16,3]];
   for(const [a,b,ha,hb] of spans){
    const point=(s:number,t:number)=>new T.Vector3(baseX(s)+side*7,baseY(s)+ha+(hb-ha)*t-Math.sin(t*Math.PI)*(ha===hb?10:2),-s);
    const pts:T.Vector3[]=[];
    for(let j=0;j<=16;j++){const t=j/16;pts.push(point(a+(b-a)*t,t));}
    const cable=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.13,6,false),cableMat);group.add(cable);
    for(let s=a+10;s<b;s+=10){
     const p=point(s,(s-a)/(b-a)),bottom=baseY(s)+.45;
     box(p.x,(p.y+bottom)/2,p.z,.075,Math.max(.1,p.y-bottom),.075);
    }
   }
  }
  const mesh=new T.InstancedMesh(this.cube,this.steel,matrices.length);
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=true;group.add(mesh);this.world.scene.add(group);
 }
 private harbour(){
  const group=new T.Group(),s=3448;group.position.set(baseX(FINISH)-24,-4,-s);
  const hull=new T.Mesh(new T.BoxGeometry(59,4,13),this.steel);hull.position.y=2;group.add(hull);
  const stripe=new T.Mesh(new T.BoxGeometry(58,.42,13.1),this.concrete);stripe.position.y=2.4;group.add(stripe);
  const deckPaint=new T.Mesh(new T.BoxGeometry(10,.04,12),this.concrete);
  deckPaint.position.set(24,4,0);group.add(deckPaint);
  for(const side of [-1,1]){
   const stripe=new T.Mesh(new T.BoxGeometry(.14,.04,11),this.light);
   stripe.position.set(24+side*3.2,4.04,0);group.add(stripe);
  }
  for(let deck=0;deck<3;deck++){
   const body=new T.Mesh(new T.BoxGeometry(42-deck*5,2.1,11-deck*.7),this.facade[0]);
   body.position.set(-3,5+deck*2.7,0);body.scale.y=1.2;group.add(body);
   const lip=new T.Mesh(new T.BoxGeometry(43-deck*5,.22,11.5-deck*.7),this.concrete);
   lip.position.set(-3,6.3+deck*2.7,0);group.add(lip);
  }
  const mast=new T.Mesh(new T.CylinderGeometry(.12,.18,8,8),this.light);mast.position.set(-4,15,0);group.add(mast);
  for(const side of [-1,1]){
   const rail=new T.Mesh(new T.BoxGeometry(55,.12,.12),this.concrete);rail.position.set(0,5.2,side*6.4);group.add(rail);
   for(let i=0;i<15;i++){
    const post=new T.Mesh(new T.BoxGeometry(.08,1.1,.08),this.concrete);post.position.set(-27+i*3.8,4.65,side*6.4);group.add(post);
   }
  }
  for(const side of [-1,1])for(let i=0;i<5;i++){
   const boat=new T.Mesh(new T.CapsuleGeometry(.55,2.2,3,7),this.light);
   boat.rotation.z=Math.PI/2;boat.position.set(-18+i*7,4.3,side*6.2);group.add(boat);
  }
  const ramp=new T.Mesh(new T.BoxGeometry(9,.24,14),this.concrete);
  ramp.geometry.translate(0,-.12,7);ramp.position.set(baseX(FINISH),0,-3441.5);ramp.name='Boarding ramp';this.world.scene.add(ramp);
  for(const side of [-1,1]){
   const lamp=new T.Mesh(new T.BoxGeometry(.18,.1,13),this.light);lamp.position.set(side*4.2,.05,7);ramp.add(lamp);
  }
  // The ferry is static, so combine its fittings by material in local space.
  const batches=new Map<T.Material,T.Mesh[]>();
  for(const child of group.children)if(child instanceof T.Mesh&&!Array.isArray(child.material)){
   const list=batches.get(child.material)??[];list.push(child);batches.set(child.material,list);
  }
  for(const [material,meshes] of batches){
   const parts=meshes.map(mesh=>{
    mesh.updateMatrix();const g=mesh.geometry.clone().applyMatrix4(mesh.matrix);
    if(!g.index)return g;const flat=g.toNonIndexed();g.dispose();return flat;
   });
   const combined=mergeGeometries(parts);
   if(combined){
    for(const mesh of meshes){group.remove(mesh);mesh.geometry.dispose();}
    group.add(new T.Mesh(combined,material));
   }
   parts.forEach(g=>g.dispose());
  }
  group.name='Evacuation ferry';this.world.scene.add(group);
 }
 update(s:number,time:number,reduced:boolean,low=false){
  // Retain the chase camera and shadow frustum behind the driver.
  const windowStart=Math.floor(s/12)*12;
  if(windowStart!==this.lastWindow){
   this.lastWindow=windowStart;
   for(const {mesh,batch,start,end} of this.detail){
    if(start>windowStart+345||end<windowStart-120)continue;
    let count=0;
    for(let i=0;i<batch.matrices.length;i++){
     const m=batch.matrices[i];
     if(-m.elements[14]<windowStart-67)continue;
     mesh.setMatrixAt(count,m);mesh.setColorAt(count,batch.colors![i]);count++;
    }
    mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   }
  }
  for(const c of this.sectors){
   c.group.visible=c.s>s-150&&c.s<s+(low?320:540);
   if(!c.group.visible)continue;
   const nearby=Math.abs(c.s-s)<215;
   const shadowRange=Math.abs(c.s-s)<165;
   const closeRange=Math.abs(c.s-s)<265;
   const mask=Number(nearby)+Number(shadowRange)*2+Number(closeRange)*4+Number(low)*8;
   if(c.group.userData.mask===mask)continue;
   c.group.userData.mask=mask;
   const close=!low&&Math.abs(c.s-s)<165;
   for(const mesh of c.group.children){
    if(mesh instanceof T.InstancedMesh)mesh.castShadow=shadowRange&&mesh.name!=='light'&&mesh.name!=='distant-fir';
    if(mesh.name==='glazing'||mesh.name.startsWith('shop')&&mesh.name!=='shop-frame')mesh.visible=closeRange;
    if(['street-seat','shop-frame','wagon','trim','response','halos'].includes(mesh.name))mesh.visible=nearby;
    if(mesh.name==='fir')mesh.visible=close;
    if(mesh.name==='distant-fir')mesh.visible=!close;
   }
  }
  this.emergency.emissiveIntensity=reduced?1.6:1.3+3.4*Math.pow(.5+.5*Math.sin(time*6.5),4);
  this.wind.value=reduced?0:time;
  for(let i=0;i<this.cranes.length;i++)this.cranes[i].rotation.y=reduced?0:Math.sin(time*.12+i)*.09;
 }
}

import * as T from 'three';
import {relief} from './finishes';

// All textures are generated locally and shared by every road section.
function noise(seed:number){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function canvas(size:number){const c=document.createElement('canvas');c.width=c.height=size;return c;}
function texture(c:HTMLCanvasElement,colour=false){
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
 if(colour)t.colorSpace=T.SRGBColorSpace;return t;
}
export function roadUV(g:T.BufferGeometry){
 const p=g.getAttribute('position'),uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)/7;uv[i*2+1]=-p.getZ(i)/7;}
 g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;
}
export class SurfaceLibrary {
 private rain={value:new T.Vector2()};
 readonly asphalt:T.MeshStandardMaterial;
 readonly concrete:T.MeshStandardMaterial;
 private textures:T.Texture[]=[];
 constructor(){
  const size=512,r=noise(73291),colour=canvas(size),height=canvas(size),rough=canvas(size);
  const cc=colour.getContext('2d')!,hc=height.getContext('2d')!,rc=rough.getContext('2d')!;
  const ci=cc.createImageData(size,size),hi=hc.createImageData(size,size),ri=rc.createImageData(size,size);
  for(let i=0;i<size*size;i++){
   const grain=r(),u=i%size/size*Math.PI*2,t=i/size/size*Math.PI*2;
   const wear=Math.sin(3*u+.25*Math.sin(t))*3+Math.cos(t*4+u)*2;
   const grit=r()>.965?32:0;
   const v=31+grain*25+grit+wear,h=90+grain*68+grit;
   ci.data.set([v*0.87,v*0.99,v*1.08,255],i*4);
   hi.data.set([h,h,h,255],i*4);const x=i%size,y=Math.floor(i/size);
   const pool=Math.sin(u*2+Math.cos(t*3))+Math.cos(t*4+Math.sin(u)*2)+Math.sin((u+t)*2);
   const q=135+grain*65-75*Math.min(1,Math.max(0,pool-1.12));ri.data.set([q,q,q,255],i*4);
  }
  cc.putImageData(ci,0,0);hc.putImageData(hi,0,0);rc.putImageData(ri,0,0);
  // Patches and branching cracks wrap within the tile.
  for(let i=0;i<9;i++){
   const x=35+r()*410,y=35+r()*410,w=12+r()*43,h=8+r()*25;
   cc.fillStyle='rgba(18,25,29,.32)';cc.fillRect(x,y,w,h);
   rc.fillStyle='#a0a0a0';rc.fillRect(x,y,w,h);
  }
  for(let i=0;i<15;i++){
   let x=55+r()*400,y=55+r()*400;
   const points:[[number,number],...[number,number][]]=[[x,y]];
   for(let j=0;j<6;j++){x+=(r()-.45)*12;y+=(r()-.4)*10;points.push([x,y]);}
   for(const [ctx,stroke] of [[cc,'#20282b'],[hc,'#444444']] as const){
    ctx.strokeStyle=stroke;ctx.lineWidth=0.8+r()*1.2;ctx.beginPath();
    points.forEach(([a,b],j)=>j?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.stroke();
   }
  }
  for(let i=0;i<7;i++){
   rc.fillStyle='rgba(90,90,90,.18)';rc.beginPath();
   rc.ellipse(90+r()*330,90+r()*330,8+r()*22,20+r()*60,r()*.3,0,Math.PI*2);rc.fill();
  }
  const data=hc.getImageData(0,0,size,size).data,normal=canvas(size),nc=normal.getContext('2d')!,ni=nc.createImageData(size,size);
  const at=(x:number,y:number)=>data[(((y+size)%size)*size+(x+size)%size)*4];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const dx=(at(x-1,y)-at(x+1,y))/100,dy=(at(x,y-1)-at(x,y+1))/100,l=Math.hypot(dx,dy,1);
   ni.data.set([(dx/l*.5+.5)*255,(dy/l*.5+.5)*255,(1/l*.5+.5)*255,255],(y*size+x)*4);
  }nc.putImageData(ni,0,0);
  const map=texture(colour,true),norm=texture(normal),roughMap=texture(rough);this.textures.push(map,norm,roughMap);
  this.asphalt=new T.MeshStandardMaterial({map,normalMap:norm,normalScale:new T.Vector2(.32,.32),
   roughnessMap:roughMap,roughness:.82,metalness:.08});
  this.asphalt.onBeforeCompile=shader=>{
   shader.uniforms.rain=this.rain;
   shader.fragmentShader='uniform vec2 rain;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(rain.y>.28 && length(vViewPosition)<26.){
     vec2 cell=vNormalMapUv*44.;
     vec2 id=floor(cell);
     float phase=fract(dot(id,vec2(.3151,.7549))+rain.x*1.75);
     vec2 delta=fract(cell)-.5;
     float ring=1.-smoothstep(.01,.065,abs(length(delta)-phase*.46));
     normal=normalize(normal+vec3(delta.x,delta.y,0.)*ring*(1.-phase)*rain.y*.82);
    }`);
  };
  this.concrete=new T.MeshStandardMaterial({color:0x73838a,roughness:.86,...relief('concrete'),normalScale:new T.Vector2(.42,.42)});
 }
 wet(amount:number,time=0){this.rain.value.set(time,amount);this.asphalt.roughness=.94-amount*.53;this.asphalt.metalness=.06+amount*.12;}
 dispose(){this.asphalt.dispose();this.concrete.dispose();this.textures.forEach(t=>t.dispose());}
}

export function facadeTexture(kind:number){
 const c=canvas(256),ctx=c.getContext('2d')!,r=noise(1987+kind*91);
 const palettes=[['#304c60','#52768a','#d5b987'],['#777f80','#405969','#d5b287'],['#53656e','#334b5b','#b6a783'],['#756c62','#414f57','#dfba80']];
 const [base,glass,lit]=palettes[kind%4];ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
 const cols=kind===0?8:6,rows=kind===3?8:12,cw=256/cols,ch=256/rows;
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const xx=x*cw,yy=y*ch;ctx.fillStyle=r()<.14?lit:glass;
  ctx.globalAlpha=.7+r()*.3;ctx.fillRect(xx+2,yy+2,cw-4,ch-5);ctx.globalAlpha=1;
  ctx.fillStyle='rgba(215,227,228,.23)';ctx.fillRect(xx+2,yy+2,cw-4,1);
  ctx.fillStyle='rgba(13,25,34,.5)';ctx.fillRect(xx,yy+ch-3,cw,2);
 }
 return texture(c,true);
}

// An original equirectangular studio/coast map gives paint and wet surfaces a
// consistent horizon to reflect. PMREM filters it once at startup.
export function reflectionEnvironment(renderer:T.WebGLRenderer){
 const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d')!;
 const g=ctx.createLinearGradient(0,0,0,256);g.addColorStop(0,'#344d66');g.addColorStop(.38,'#a6b9c6');
 g.addColorStop(.49,'#ffe0a2');g.addColorStop(.52,'#697c88');g.addColorStop(1,'#24343d');
 ctx.fillStyle=g;ctx.fillRect(0,0,512,256);
 const sun=ctx.createRadialGradient(110,105,1,110,105,29);sun.addColorStop(0,'#fff9dd');sun.addColorStop(.15,'#ffe2a3');sun.addColorStop(1,'rgba(255,210,145,0)');
 ctx.fillStyle=sun;ctx.fillRect(75,70,70,70);
 const r=noise(45);for(let x=0;x<512;x+=5){ctx.fillStyle='rgba(43,60,72,.6)';ctx.fillRect(x,130-r()*12,4,12+r()*8);}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;
 const pmrem=new T.PMREMGenerator(renderer),target=pmrem.fromEquirectangular(tex);tex.dispose();pmrem.dispose();return target;
}

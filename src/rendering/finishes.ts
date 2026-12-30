import * as T from 'three';

// All tiles wrap. Roughness and normal gradients come from the same relief.
export type Finish='limestone'|'concrete'|'brushed'|'soil'|'granite'|'bark'|'glass'|'liner'|'facade';
export function relief(kind:Finish,variant=0){
 const n=256,count=n*n,field=new Float32Array(count);
 const rough=new Uint8Array(count*4),normal=new Uint8Array(count*4);
 let seed=101+variant;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 for(let i=0;i<count;i++){
  const u=i%n/n,v=Math.floor(i/n)/n,a=u*2*Math.PI,b=v*2*Math.PI;
  const grain=rand()-.5,wave=Math.sin(a*3+Math.sin(b*5))*Math.cos(b*2);
  let h=0,r=.92;
  switch(kind){
   case 'limestone':h=.16*grain+.11*wave+.07*Math.sin(b*12+wave);break;
   case 'concrete':h=.22*grain+(rand()<.027?-.38:0)+.12*wave;break;
   case 'brushed':h=.065*grain+.13*Math.sin(b*61+a);r=.69+.18*wave;break;
   case 'soil':h=.56*grain+.31*Math.sin(a*23+Math.sin(17*b))+wave;break;
   case 'granite':h=.35*grain+.28*Math.sin(a*4+b*5+5*wave)+.18*Math.sin(a*17+b*19);break;
   case 'bark':h=.23*grain+.48*Math.sin(a*15+Math.sin(b*2)+wave);break;
   case 'glass':h=.09*wave;r=.68+.07*Math.cos(a*7);break;
   case 'liner':h=.1*grain+(u*6%1<.025||v*4%1<.02?-.32:0);break;
   case 'facade':{
    const x=(u*(variant===0?8:6))%1,y=(v*(variant===3?8:12))%1;
    const pane=x>.045&&x<.95&&y>.09&&y<.91;
    h=pane?-.22:.15+.13*grain;r=pane?.42+.1*wave:.97;break;
   }
  }
  field[i]=h;rough[i*4+1]=Math.min(255,Math.max(0,Math.round(255*(r+grain*.1))));rough[i*4+3]=255;
 }
 const at=(x:number,y:number)=>field[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=at(x-1,y)-at(x+1,y),dy=at(x,y+1)-at(x,y-1),l=Math.hypot(dx,dy,1),i=4*(x+n*y);
  normal[i]=128+127*dx/l;normal[i+1]=128+127*dy/l;normal[i+2]=128+127/l;normal[i+3]=255;
 }
 function tile(data:Uint8Array){
  const t=new T.DataTexture(data,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
 }
 return {normalMap:tile(normal),roughnessMap:tile(rough)};
}

// Keep the grade inside the existing display transform to avoid a second
// full-resolution color buffer. ShaderChunk is shared by Three renderers.
export function filmGrade(renderer:T.WebGLRenderer){
 const token='vec3 CustomToneMapping( vec3 color ) { return color; }';
 const code=T.ShaderChunk.tonemapping_pars_fragment;
 if(code.includes(token))T.ShaderChunk.tonemapping_pars_fragment=code.replace(token,`
 vec3 CustomToneMapping(vec3 c){
  vec3 rgb=ACESFilmicToneMapping(c);
  float l=dot(rgb,vec3(.2126,.7152,.0722));
  vec3 tint=mix(vec3(.92,1.005,1.07),vec3(1.055,1.015,.951),smoothstep(.08,.77,l));
  return clamp(mix(vec3(l),rgb,1.065)*tint*(.955+.09*l),0.,1.);
 }`);
 renderer.toneMapping=T.CustomToneMapping;
}

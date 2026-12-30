import * as T from 'three';
import {Run} from '../core/rules';

const noiseGLSL=`
 uniform sampler2D weatherNoise;
 float noise(vec2 p){
  vec2 f=fract(p);
  return texture2D(weatherNoise,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
 }
 float fbm(vec2 p){return noise(p)*.57+noise(p*2.03+7.1)*.28+noise(p*4.11+19.3)*.15;}
`;
const finish=`#include <tonemapping_fragment>
 #include <colorspace_fragment>`;
export function weatherLevel(seconds:number,progress:number){
 const elapsed=T.MathUtils.clamp((180-seconds)/180,0,1);
 return T.MathUtils.smoothstep(Math.max(elapsed,progress/3400*.88),.12,.92);
}
export class Atmosphere {
 readonly sky:T.Mesh<T.SphereGeometry,T.ShaderMaterial>;
 readonly ocean:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
 private rain:T.LineSegments<T.BufferGeometry,T.ShaderMaterial>;
 private lastThunder=-1;
 private noise=new T.DataTexture(new Uint8Array(256*256),256,256,T.RedFormat);
 private sunDirection=new T.Vector3(-.78,.25,-.57).normalize();
 private skyMat:T.ShaderMaterial;
 private waterMat:T.ShaderMaterial;
 private rainMat:T.ShaderMaterial;
 constructor(private scene:T.Scene,private sun:T.DirectionalLight){
  // Bake periodic weather noise instead of hashing each sky and water pixel.
  const bytes=this.noise.image.data!;
  for(let i=0;i<bytes.length;i++){
   const v=Math.sin(i%256*127.1+Math.floor(i/256)*311.7)*43758.5453;
   bytes[i]=Math.floor(256*(v-Math.floor(v)));
  }
  this.noise.wrapS=this.noise.wrapT=T.RepeatWrapping;
  this.noise.minFilter=this.noise.magFilter=T.LinearFilter;this.noise.needsUpdate=true;
  this.skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{
   time:{value:0},storm:{value:0},weatherNoise:{value:this.noise},sunDir:{value:this.sunDirection}
  },vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float time;uniform float storm;uniform vec3 sunDir;varying vec3 dir;
   ${noiseGLSL}
   void main(){
    vec3 d=normalize(dir);float h=max(d.y,0.);
    vec3 col=mix(vec3(.82,.57,.33),vec3(.115,.25,.39),smoothstep(0.,.65,h));
    col=mix(col,vec3(.14,.21,.29),storm*.75);
    float sun=max(dot(d,sunDir),0.);
    col+=vec3(1.,.72,.39)*(pow(sun,110.)*.28+pow(sun,1600.)*2.);
    vec2 p=d.xz/(max(d.y,.015)+.19)*2.3;
    vec2 drift=p+vec2(time*.012,0.);
    float cloud=fbm(drift)*.82+.18*fbm(drift*3.8);
    float lining=max(0.,fbm(drift+sunDir.xz*.08)-cloud);
    col+=vec3(1.,.63,.27)*pow(sun,12.)*.32*(1.-storm);
    float bank=smoothstep(.04,.16,h)*(1.-smoothstep(.5,.85,h));
    float cover=smoothstep(.43-storm*.18,.74-storm*.08,cloud)*bank;
    vec3 cloudCol=mix(vec3(.62,.61,.56),vec3(.12,.17,.23),storm*.86+cloud*.12);
    cloudCol+=vec3(1.,.84,.66)*lining*1.8*(1.-storm);
    col=mix(col,cloudCol,cover*.9);
    gl_FragColor=vec4(col,1.);
    ${finish}
   }`});
  this.sky=new T.Mesh(new T.SphereGeometry(1250,32,16),this.skyMat);
  this.sky.renderOrder=1000;this.sky.name='Atmosphere';this.sky.frustumCulled=false;scene.add(this.sky);
  this.waterMat=new T.ShaderMaterial({uniforms:{time:{value:0},storm:{value:0},weatherNoise:{value:this.noise},sunDir:{value:this.sunDirection}},
  vertexShader:`uniform float time;uniform float storm;varying vec3 world;
   void main(){vec4 p=modelMatrix*vec4(position,1.);
    p.y+=(sin(p.x*.032+time*.7)+sin(p.z*.047+p.x*.018-time*.5))*min(.22+storm*.28,abs(p.y)*.4);
    world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`uniform float time;uniform float storm;uniform vec3 sunDir;varying vec3 world;
   ${noiseGLSL}
   void main(){
    float s=-world.z;
    float axis=22.*(1.-cos(max(0.,s-50.)/180.));
    float shore=abs(world.x-axis);
    if(world.y>-2.)shore=abs(world.x-axis-(s<1500.?38.*pow(max(0.,sin(3.14159*(s-850.)/600.)),2.):42.*pow(max(0.,sin(3.14159*(s-1650.)/600.)),2.)));
    float depth=smoothstep(6.,world.y>-2.?34.:115.,shore);
    float ripple=noise(world.xz*1.7+vec2(time,-time*.65));
    float a=ripple*.47+world.x*.17+world.z*.08+time*.8;
    float b=ripple*.68+world.z*.31-world.x*.10-time*1.1;
    float c=world.x*.72+world.z*.38+time*1.5;
    vec3 n=normalize(vec3(cos(a)*.12+cos(c)*.045,1.,cos(b)*.15+sin(c)*.045));
    vec3 v=normalize(cameraPosition-world);
    float fres=pow(1.-clamp(dot(n,v),0.,1.),4.);
    float light=pow(max(dot(reflect(-sunDir,n),v),0.),100.);
    vec3 col=mix(vec3(.035,.29,.26),vec3(.006,.056,.103),depth)*(.87+.13*sin(a));
    vec3 r=reflect(-v,n);
    float cloud=noise(r.xz*4./max(.12,r.y+.15)+time*.035);
    vec3 sky=mix(vec3(.78,.65,.49),vec3(.17,.36,.55),smoothstep(0.,.52,r.y));
    sky=mix(sky,vec3(.19,.25,.31),storm*.76+cloud*.2);
    col=mix(col,sky,.17+fres*.75)+vec3(1.,.68,.34)*light*(1.-storm*.65);
    float edge=world.y>-2.?6.8:37.;
    float foam=1.-smoothstep(.15,2.5,abs(shore-edge+sin(a+time)*.72+ripple));
    col=mix(col,vec3(.77,.87,.86),foam*smoothstep(.29,.72,ripple)*.83);
    float dist=length(cameraPosition-world);
    col=mix(col,vec3(.34,.42,.46),smoothstep(350.,1600.,dist)*.88);
    gl_FragColor=vec4(col,1.);
    ${finish}
   }`});
  const geo=new T.PlaneGeometry(4200,4200,90,90);geo.rotateX(-Math.PI/2);
  this.ocean=new T.Mesh(geo,this.waterMat);this.ocean.renderOrder=990;this.ocean.name='Coastal water';this.ocean.position.y=-5;scene.add(this.ocean);
  const count=850,positions=new Float32Array(count*6),seeds=new Float32Array(count*2);
  let n=812;const rand=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};
  for(let i=0;i<count;i++){const x=(rand()-.5)*42,y=rand()*18,z=(rand()-.5)*55;
   positions.set([x,y,z,x,y,z],i*6);seeds.set([rand(),rand()],i*2);}
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(positions,3));
  const end=new Float32Array(count*2);for(let i=0;i<count;i++){end[i*2]=0;end[i*2+1]=1;}
  rg.setAttribute('tip',new T.BufferAttribute(end,1));
  this.rainMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},strength:{value:0}},
   vertexShader:`uniform float time;uniform float strength;attribute float tip;varying float alpha;
    void main(){vec3 p=position;p.y=mod(p.y-time*(9.+strength*6.),18.);
     p.x=mod(p.x+time*(2.+strength*5.)+21.,42.)-21.;
     p+=vec3(-.18,.65,0.)*tip;alpha=strength*(.12+.13*tip);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.66,.78,.86,alpha);
    ${finish}
   }`});
  this.rain=new T.LineSegments(rg,this.rainMat);this.rain.frustumCulled=false;scene.add(this.rain);
 }
 update(run:Run,position:T.Vector3,reduced:boolean,onThunder:()=>void,low=false){
  const time=180-run.seconds,storm=weatherLevel(run.seconds,run.s);
  this.sky.position.copy(position);this.ocean.position.x=position.x-350;this.ocean.position.z=position.z-250;
  const indoors=run.choices.second==='tunnel'&&run.s>=1800&&run.s<=2082;
  this.rain.geometry.setDrawRange(0,low?800:1700);this.rain.position.copy(position);this.rain.visible=storm>.26&&!reduced&&run.phase!=='garage'&&!indoors;
  for(const m of [this.skyMat,this.waterMat]){m.uniforms.time.value=reduced?0:time;m.uniforms.storm.value=storm;}
  this.rainMat.uniforms.time.value=time;this.rainMat.uniforms.strength.value=T.MathUtils.smoothstep(storm,.26,.65);

  this.sun.intensity=indoors?.52:3.95-storm*2.55;this.sun.color.setHex(0xffd39a).lerp(new T.Color(0xb6c9df),storm*.7);
  const fog=this.scene.fog as T.FogExp2;if(fog)fog.density=.00165+storm*.00245;if(fog)fog.color.setHex(0x9aaab1).lerp(new T.Color(0x526779),storm);
  // A broad, low-intensity illumination pulse precedes the delayed thunder.
  const cycle=Math.floor((time-75)/22),age=(time-75)-cycle*22;
  const pulse=cycle>=0&&!reduced?Math.max(0,1-Math.abs(age-.35)/.5):0;
  this.sun.intensity+=pulse*.65;
  if(cycle>=0&&age>2&&cycle!==this.lastThunder&&run.phase==='driving'){
   this.lastThunder=cycle;onThunder();
  }
  if(time<75)this.lastThunder=-1;
  return storm;
 }
 reset(){this.lastThunder=-1;}
 dispose(){this.noise.dispose();this.sky.geometry.dispose();this.ocean.geometry.dispose();this.rain.geometry.dispose();
  this.skyMat.dispose();this.waterMat.dispose();this.rainMat.dispose();}
}

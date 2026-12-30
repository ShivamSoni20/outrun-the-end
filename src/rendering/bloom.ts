import * as T from 'three';

// The Ultra preset adds an image-space bloom pass to the local lamp halos.
// Read the resolved frame, filter highlights at quarter resolution, then
// composite the soft light over the original multisampled scene.
export class Bloom {
 private size=new T.Vector2();
 private frame?:T.FramebufferTexture;
 private target=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 private camera=new T.Camera();
 private geometry=new T.PlaneGeometry(2,2);
 private vertex='varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}';
 private bright=new T.ShaderMaterial({
  depthWrite:false,depthTest:false,uniforms:{source:{value:null}},vertexShader:this.vertex,
  fragmentShader:`varying vec2 st;uniform sampler2D source;
  void main(){
   vec2 px=1./vec2(textureSize(source,0));
   vec3 sum=vec3(0.);
   for(int i=0;i<4;i++){
    vec2 offset=vec2(float(i%2),float(i/2))*2.-1.;
    vec3 c=texture2D(source,st+px*offset).rgb;
    sum+=c*smoothstep(.78,.99,max(c.r,max(c.g,c.b)));
   }
   gl_FragColor=vec4(sum*.25,1.);
  }`
 });
 private blur=new T.ShaderMaterial({
  depthWrite:false,depthTest:false,transparent:true,blending:T.AdditiveBlending,
  uniforms:{source:{value:this.target.texture}},vertexShader:this.vertex,
  fragmentShader:`varying vec2 st;uniform sampler2D source;
  void main(){
   vec2 px=1./vec2(textureSize(source,0));
   vec3 glow=vec3(0.);
   for(int i=0;i<12;i++){
    float t=float(i)+.5,a=t*2.39996;
    glow+=texture2D(source,st+vec2(cos(a),sin(a))*px*t*.32).rgb;
   }
   gl_FragColor=vec4(glow*.010,1.);
  }`
 });
 private quad=new T.Mesh(this.geometry,this.bright);
 draw(renderer:T.WebGLRenderer){
  const {x,y}=renderer.getDrawingBufferSize(this.size);
  if(!this.frame||this.frame.image.width!==x||this.frame.image.height!==y){
   this.frame?.dispose();this.frame=new T.FramebufferTexture(x,y);
   this.frame.minFilter=this.frame.magFilter=T.LinearFilter;
   this.bright.uniforms.source.value=this.frame;
   this.target.setSize(Math.max(1,x>>2),Math.max(1,y>>2));
  }
  const clear=renderer.autoClear;
  try{
   renderer.copyFramebufferToTexture(this.frame);
   renderer.autoClear=false;
   renderer.setRenderTarget(this.target);
   this.quad.material=this.bright;renderer.render(this.quad,this.camera);
   renderer.setRenderTarget(null);
   this.quad.material=this.blur;renderer.render(this.quad,this.camera);
  }finally{renderer.autoClear=clear;renderer.setRenderTarget(null)}
 }
 dispose(){this.frame?.dispose();this.target.dispose();this.geometry.dispose();this.bright.dispose();this.blur.dispose()}
}

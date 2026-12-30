import {baseX} from './world/routes';
import {Traffic} from './world/traffic';
import {italia} from './vehicle/italia';
import {adapt,rescue} from './vehicle/fleet';
import {garage} from './vehicle/garage';
import './garage.css';
import './style.css';
import './presentation.css';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {assets} from './data/assets';
import {Run,roadY} from './core/rules';
import {World} from './world/world';
import {ExpeditionWorld} from './world/expedition';
import {CityWorld} from './world/city';
import {saveRecord,hazards} from './gameplay/systems';
import {CarPhysics} from './vehicle/physics';
import {DoorDeployment} from './vehicle/deployment';
import {PartRelease} from './vehicle/effects';

import {Input} from './vehicle/input';
import {loadVehicle} from './vehicle/model';
import {ContactShadow} from './vehicle/finish';
import {Sound} from './audio/engine';
import {Bloom} from './rendering/bloom';
import {filmGrade} from './rendering/finishes';
import {Atmosphere} from './rendering/atmosphere';
import {reflectionEnvironment} from './rendering/materials';
import {CameraRig} from './rendering/camera';
import {QualityManager,qualityFrom} from './rendering/quality';
import {WorldEffects} from './rendering/effects';
import {mount,el,updateUI,showRecords} from './ui/ui';

import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
mount();
async function boot(){
 await R.init();el('load-status').textContent='Building Port Azure…';
 const renderer=new T.WebGLRenderer({canvas:el('game') as HTMLCanvasElement,antialias:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;filmGrade(renderer);renderer.toneMappingExposure=1;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const world=new World(),traffic=new Traffic(world),expedition=new ExpeditionWorld(world,0);
 const atmosphere=new Atmosphere(world.scene,world.sun),city=new CityWorld(world,atmosphere.ocean.material),environment=reflectionEnvironment(renderer);
 const generator=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
 const studio=generator.fromScene(room,.04);room.dispose();
 let sunset:T.WebGLRenderTarget|undefined;
 try{
  const hdr=await new HDRLoader().loadAsync(import.meta.env.BASE_URL+'venice_sunset_1k.hdr');
  sunset=generator.fromEquirectangular(hdr);hdr.dispose();
 }catch{console.warn('Using generated sky reflections')}
 generator.dispose();
 world.scene.environment=studio.texture;
 const loaded=await loadVehicle(assets.vehicleUrl);
 if(assets.forward==='+Z'&&loaded.label.includes('supplied')){
  loaded.root.rotation.y=Math.PI;
  for(const [a,b] of [['Door_L','Door_R'],['Strut_L','Strut_R'],['Lamp_L','Lamp_R'],['Wheel_FL','Wheel_FR'],['Wheel_RL','Wheel_RR']]){
   const left=loaded.root.getObjectByName(a)!,right=loaded.root.getObjectByName(b)!;left.name=b;right.name=a;
  }
 }
 const second=await italia().then(model=>adapt('458','Ferrari 458 Italia',model,world.scene))
  .catch(error=>{console.warn('Ferrari unavailable',error);return adapt('ranger','Ranger',rescue(),world.scene)});
 const fleet=[adapt('vx8','VX-8',loaded,world.scene),second];
 let {car,cleanCar,scuffs,damageFX,wheelRig}=fleet[0],vehicle=fleet[0];
 const release=new PartRelease(world.scene);
 const shadow=new ContactShadow(world.scene),roadFX=new WorldEffects(world.scene);
 const chassis=new CarPhysics(world),deployment=new DoorDeployment(world.scene),input=new Input(),sound=new Sound();
 const headlights=new T.SpotLight(0xffe4aa,35,32,.42,.7,1.4);
 headlights.position.set(0,.9,-2.2);headlights.target.position.set(0,0,-18);car.add(headlights,headlights.target);
 const camera=new T.PerspectiveCamera(60,1,.12,1650),rig=new CameraRig(camera,world);
 const bloom=new Bloom();
 const quality=new QualityManager(renderer,world.sun);
 let run=new Run('full'),savedRun:Run|null=null,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,shake=.5;
 let epoch=0,scale=1;let accumulator=0,simAccumulator=0,last=performance.now(),railAge=0,frame=0,fxTime=0;
 let stopped=false,skidTime=0,lastPassengers=0,lastResult=false,lastCountdown=30,impact=0,storm=0,perfVisible=false;
 const heardHazards=new Set<number>();
 let frameAverage=16.7,perfAge=0,frameIndex=0;
 const frameTimes=new Float32Array(120);
 const ramp=world.scene.getObjectByName('Boarding ramp')!;
 let debug:T.LineSegments|undefined;
 const closeGarage=garage(fleet,rig,()=>run.phase==='garage',v=>{
  car.visible=cleanCar.visible=false;vehicle=v;
  ({car,cleanCar,scuffs,damageFX,wheelRig}=v);
  car.visible=true;car.add(headlights,headlights.target);chassis.radius=wheelRig[0].radius;
  el('compare-car').textContent='COMPARE CLEAN '+v.name;
  chassis.sport=v.id==='458';
  chassis.trackHalf=v.id!=='vx8'?Math.abs(wheelRig[0].rest.x):.82;
  chassis.axles=v.id==='458'?[wheelRig[0].rest.z,wheelRig[1].rest.z]:[-1.35,1.35];
  el('asset').textContent=v.loaded.label;document.body.dataset.vehicle=v.name;
 });
 try{
  const settings=JSON.parse(localStorage.getItem('outrun.settings.v1')??'{}');
  sound.muted=settings.muted===true;sound.volume=T.MathUtils.clamp(settings.volume??.7,0,1);
  reduced=settings.reduced??reduced;shake=T.MathUtils.clamp(settings.shake??.5,0,1);
  rig.sensitivity=Number(settings.response)||1;quality.set(qualityFrom(settings.quality));
 }catch{quality.set('auto');}
 const save=()=>{try{localStorage.setItem('outrun.settings.v1',JSON.stringify({muted:sound.muted,volume:sound.volume,reduced,shake,response:rig.sensitivity,quality:quality.preset}));}catch{}};
 const resize=()=>{quality.resize();camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};
 resize();window.addEventListener('resize',resize);
 const mute=()=>{el('mute').textContent=sound.muted?'SOUND OFF':'SOUND ON';el('mute').setAttribute('aria-label',sound.muted?'Unmute sound':'Mute sound');};
 const cameraLabel=()=>{el('camera').textContent='CAM · '+rig.mode.toUpperCase();};
 (el('reduced') as HTMLInputElement).checked=reduced;(el('quality') as HTMLSelectElement).value=quality.preset;
 (el('volume') as HTMLInputElement).value=String(Math.round(sound.volume*100));
 (el('shake') as HTMLInputElement).value=String(Math.round(shake*100));mute();cameraLabel();
 el('mute').onclick=()=>{sound.start();sound.muted=!sound.muted;sound.applyVolume();mute();save();};
 el('reduced').onchange=()=>{reduced=(el('reduced') as HTMLInputElement).checked;save();};
 el('quality').onchange=()=>{quality.set(qualityFrom((el('quality') as HTMLSelectElement).value));save();};
 el('volume').oninput=()=>{sound.volume=Number((el('volume') as HTMLInputElement).value)/100;sound.applyVolume();save();};
 el('shake').oninput=()=>{shake=Number((el('shake') as HTMLInputElement).value)/100;save();};
 const response=el('response') as HTMLInputElement;response.value=String(rig.sensitivity*100);
 response.oninput=()=>{rig.sensitivity=Number(response.value)/100;save();};
 el('skip').onclick=()=>rig.skip();
 el('game').addEventListener('webglcontextlost',event=>{event.preventDefault();pause();el('loading').classList.remove('hidden');el('load-status').textContent='Graphics interrupted · waiting for restoration';});
 el('game').addEventListener('webglcontextrestored',()=>el('loading').classList.add('hidden'));
 el('camera').onclick=()=>{rig.cycle();cameraLabel();};
 el('garage-view').onclick=()=>{rig.inspection=0;rig.showcase=false;rig.garageView=(rig.garageView+1)%3;rig.reset();el('garage-view').textContent=['GARAGE · FRONT','GARAGE · REAR','GARAGE · SIDE'][rig.garageView];};
 el('compare-car').onclick=()=>{rig.compare=!rig.compare;el('compare-car').textContent=rig.compare?'SHOW FINAL '+vehicle.name:'COMPARE CLEAN '+vehicle.name;};
 const pause=()=>{run.pause();input.clear();accumulator=simAccumulator=0;sound.update(0,false);};
 el('pause').onclick=pause;el('resume').onclick=()=>{run.resume();input.clear();last=performance.now();sound.start();};
 el('start').onclick=()=>{run.start();sound.start();input.clear();el('caption').textContent='W / ↑ to accelerate · Hold R to recover (−3 s)';};
 const restart=(seed=run.seed)=>{
  release.clear();deployment.clear();traffic.reset();world.reset();expedition.reset();atmosphere.reset();roadFX.reset();rig.reset();
  run=new Run('full',seed);savedRun=null;chassis.reset();input.clear();railAge=fxTime=skidTime=impact=0;
  accumulator=simAccumulator=0;lastPassengers=0;lastResult=false;lastCountdown=30;
  heardHazards.clear();
  car.visible=true;cleanCar.visible=false;cameraLabel();el('compare-car').textContent='COMPARE CLEAN '+vehicle.name;
  for(const n of ['Door_L','Door_R','Strut_L','Strut_R'])car.getObjectByName(n)!.visible=true;
  showRecords();sound.update(0,false);
 };
 document.querySelectorAll<HTMLButtonElement>('.retry').forEach(b=>b.onclick=()=>restart());
 el('new-route').onclick=()=>restart((run.seed+1)%3);el('cycle-route').onclick=()=>restart((run.seed+1)%3);
 window.addEventListener('blur',pause);
 const visibility=()=>{if(document.hidden)pause();else last=performance.now();};document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pagehide',e=>{if(e.persisted)pause();else dispose();});

 function visual(dt:number,alpha:number){
  const active=run.phase==='driving',step=active?dt:0;fxTime+=step;
  damageFX.update(run.hp,fxTime,reduced);scuffs.visible=run.hp<=80;
  car.position.lerpVectors(chassis.previous,chassis.current,alpha);const delta=chassis.yaw-chassis.previousYaw;
  car.rotation.y=chassis.previousYaw+alpha*Math.atan2(Math.sin(delta),Math.cos(delta));
  car.rotation.z=reduced?0:-chassis.steering*Math.min(Math.abs(chassis.speed)*.002,.035);
  const arrivalTime=run.record?(reduced?9:rig.elapsed):0;
  ramp.rotation.x=-1.1*T.MathUtils.smoothstep(arrivalTime,6,9);
  if(run.record){
   const u=T.MathUtils.smoothstep(arrivalTime,0,5.8);
   car.position.lerp(new T.Vector3(baseX(3400),.02,-3447),u);
   car.rotation.y*=1-u;
  }

  car.visible=!(run.phase==='results'&&rig.compare);cleanCar.visible=!car.visible;
  car.rotation.order='YXZ';car.rotation.x=reduced?0:chassis.pitch;
  if(cleanCar.visible){cleanCar.position.copy(car.position);cleanCar.quaternion.copy(car.quaternion);}
  wheelRig.forEach((rig,i)=>{
   const w=chassis.wheels[i];
   rig.update(T.MathUtils.lerp(w.lastAngle,w.angle,alpha),T.MathUtils.lerp(w.previous,w.spin,alpha)+47*T.MathUtils.smoothstep(arrivalTime,0,5.8)/rig.radius,T.MathUtils.lerp(w.lastTravel,w.travel,alpha)+car.rotation.x*rig.rest.z-car.rotation.z*rig.rest.x);
  });
  const {nodes,brakes}=vehicle;
  nodes.Door_L.visible=nodes.Door_R.visible=run.doors;
  nodes.Strut_L.visible=nodes.Strut_R.visible=run.struts;
  nodes.Battery.visible=run.battery;nodes.Turbo.visible=run.turbo;
  nodes.Lamp_L.visible=run.battery&&run.hp>59;nodes.Lamp_R.visible=run.battery;
  headlights.intensity=run.battery?(run.s>1650&&run.s<2250&&run.choices.second!=='coast'?100:35):0;
  const braking=input.down('KeyS','ArrowDown');
  for(const m of brakes)m.emissiveIntensity=braking?3:.5;
  if(active&&input.down('Space')&&Math.abs(chassis.speed)>8){
   skidTime-=dt;if(skidTime<=0){sound.effect('skid');skidTime=.35;}
  }
  release.update(step);deployment.update(step);
  if(world.rails.children.length){railAge=Math.min(1,railAge+step*1.2);world.rails.children.forEach(o=>o.scale.z=railAge);}
  const s=-car.position.z;world.vehiclePosition.copy(car.position);world.update(s,step,quality.low,reduced);expedition.update(run,step,reduced,quality.low);
  storm=atmosphere.update(run,car.position,reduced,()=>sound.effect('thunder'),quality.low);
  const indoors=s<20;
  world.scene.environment=indoors?studio.texture:(sunset??environment).texture;
  world.scene.environmentIntensity=indoors?1.12:1.12-storm*.48;
  world.surfaces.wet(storm,reduced?0:fxTime);city.update(s,fxTime,reduced,quality.low);
  shadow.update(car.position,car.rotation.y,chassis.grip<.8?car.position.y-.02:roadY(s));
  const wet=Math.max(chassis.grip<.8?.55:0,storm,run.choices.first==='flooded'&&s>850&&s<1450?.7:0);
  const inSurf=chassis.wheels.some(w=>w.contact&&w.surface==='SHALLOW_WATER');
  roadFX.update(run,car.position,chassis.yaw,step,inSurf?1:wet,input.down('Space'),impact,reduced,chassis.grip<.8&&!inSurf);impact=0;
  rig.update(dt,run,car,chassis,reduced,shake);
  if(run.passengers.aboard.length>lastPassengers){sound.effect('rescue');lastPassengers=run.passengers.aboard.length;}
  if(active&&run.seconds<=lastCountdown&&run.seconds>0){sound.effect('countdown');lastCountdown=Math.max(0,lastCountdown-10);}
  if(run.phase==='results'&&!lastResult){sound.effect(run.record?'horn':'failure');lastResult=true;}
  if(run.record&&savedRun!==run){savedRun=run;try{saveRecord(localStorage,run.record);}catch{}showRecords();}
  sound.update(chassis.speed,active,input.down('KeyW','ArrowUp')?1:0,storm,run.turboTime>0,1-chassis.grip);
  if(import.meta.env.DEV){
   if(input.take('F4')){
    if(!debug){
     debug=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x57ffac,depthTest:false}));
     debug.frustumCulled=false;debug.renderOrder=100;debug.visible=false;world.scene.add(debug);
    }
    debug.visible=!debug.visible;
   }
   if(debug?.visible){
    const lines=world.physics.debugRender();debug.geometry.dispose();
    debug.geometry=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(lines.vertices,3));
   }
  }
  updateUI(run,chassis.speed,chassis.yaw);
  const arrival=!!run.record&&!reduced&&rig.arriving;
  el('skip').classList.toggle('hidden',!arrival);document.body.classList.toggle('arrival',arrival);
  renderer.render(world.scene,camera);
  if(quality.preset==='ultra'){
   renderer.info.autoReset=false;
   try{bloom.draw(renderer)}finally{renderer.info.autoReset=true}
  }
 }
 function animate(now:number){
  if(stopped)return;frame=requestAnimationFrame(animate);
  const raw=Math.max(0,(now-last)/1000),real=Math.min(.1,raw);last=now;
  frameTimes[frameIndex++%frameTimes.length]=raw*1000;
  frameAverage=T.MathUtils.lerp(frameAverage,raw*1000,.06);quality.update(raw);perfAge+=raw;
  if(import.meta.env.DEV&&perfVisible&&perfAge>.5){
   perfAge=0;const info=renderer.info;
   el('perf').textContent=`${(1000/frameAverage).toFixed(1)} FPS · ${frameAverage.toFixed(1)} ms
 ${info.render.calls} calls · ${info.render.triangles} triangles
 ${info.memory.geometries} geometries · ${info.memory.textures} textures
 ${world.physics.bodies.len()} bodies · ${quality.resolution.join(' × ')} px`;
  }
  if(input.take('Escape')){if(run.phase==='paused'){run.resume();input.clear();}else pause();}
  if(input.take('KeyC')){rig.cycle();cameraLabel();}
  if(import.meta.env.DEV&&input.take('F3')){perfVisible=!perfVisible;el('perf').classList.toggle('hidden',!perfVisible);}
  if(run.phase==='armed'&&input.down('KeyW','ArrowUp'))run.throttle();
  if(run.phase==='driving'){
   accumulator+=real;let steps=0;
   while(accumulator+1e-9>=1/60&&steps++<6&&run.phase==='driving'){
    const pos=chassis.body.translation();run.context(-pos.z,pos.x,chassis.speed);
    const dt=run.advance(1/60,-pos.z);
    if(input.take('KeyQ')){
     const zone=run.zone;if(run.action('Q')){
      if(zone==='opening'){deployment.begin(car);world.deployRails();}
      else if(zone==='gate')release.begin(car,'battery');else if(zone==='turbo')release.begin(car,'turbo');
      sound.effect('transform');
     }
    }
    if(input.take('KeyE')){const zone=run.zone;if(run.action('E')){if(zone==='opening')release.begin(car,'struts');sound.effect('transform');}}
    if(run.phase==='driving'){
     run.command({type:'passengers',held:input.down('KeyF')});
     const previousHp=run.hp;run.updateSystems(dt);
     if(run.hp<previousHp){impact=previousHp-run.hp;sound.effect('impact');}
     for(let i=0;i<hazards.length;i++){
      if(!heardHazards.has(i)&&run.s>=hazards[i].s-85&&run.s<hazards[i].s){
       heardHazards.add(i);sound.effect(hazards[i].kind.includes('Storm')?'thunder':'collapse');
      }
     }
     if(run.holdRecovery(input.down('KeyR'),1/60))chassis.recover(run);
     scale=dt*60;simAccumulator+=dt;
     while(simAccumulator+1e-9>=1/60&&run.phase==='driving'){
      const wasAirborne=chassis.grounded===0,vertical=chassis.body.linvel().y;
      traffic.step(-chassis.current.z,1/60);chassis.step(1/60,input,run);simAccumulator=Math.max(0,simAccumulator-1/60);
      if(wasAirborne&&chassis.grounded>0&&vertical< -3)rig.land(vertical);
      if(chassis.impact>0){impact=chassis.impact;sound.effect('impact');el('caption').textContent=`Impact · −${Math.ceil(impact)} condition`;}
     }
    }
    accumulator=Math.max(0,accumulator-1/60);
   }
  }else{accumulator=simAccumulator=0;input.pressed.clear();}
  if(epoch!==chassis.epoch){epoch=chassis.epoch;rig.snap();}
  visual(real,run.phase==='driving'?Math.min(1,(simAccumulator+accumulator*scale)*60):1);
 }
 function dispose(){
  stopped=true;cancelAnimationFrame(frame);closeGarage();input.dispose();sound.dispose();window.removeEventListener('resize',resize);
  window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',visibility);
  release.clear();deployment.clear();atmosphere.dispose();world.dispose();environment.dispose();studio.dispose();sunset?.dispose();bloom.dispose();renderer.dispose();
 }
 const diagnostics=()=>({poseEpoch:chassis.epoch,phase:run.phase,seconds:run.seconds,hp:run.hp,route:run.route,mode:run.mode,seed:run.seed,
  choices:run.choices,zone:run.zone,gate:run.gate,passengers:run.passengers.aboard,
  boarding:{holding:run.passengers.holding,elapsed:run.passengers.elapsed,lateral:run.lateral,s:run.s,speed:run.speed},
  parts:run.inventory.flags,record:run.record,resources:{used:[...run.resources.used],wetGrip:run.resources.wetGrip},
  turboTime:run.turboTime,distance:run.distance,doors:run.doors,struts:run.struts,progress:run.progress,
  wheels:chassis.wheels,radius:chassis.radius,position:chassis.body.translation(),speed:chassis.speed,steering:chassis.steering,yaw:chassis.yaw,grounded:chassis.grounded,
  traffic:traffic.snapshot(),bodies:world.physics.bodies.len(),colliders:world.physics.colliders.len(),objects:world.scene.children.length,
  model:vehicle.loaded.label,dimensions:vehicle.loaded.size,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
  geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,storm,quality:quality.preset,camera:rig.mode,
  avgFrameMs:frameAverage,p95:[...frameTimes].filter(t=>t>0).sort((a,b)=>a-b)[Math.floor(Math.max(0,Math.min(frameIndex,120)-1)*.95)]??0,
  inputs:[...input.keys,...input.pointers.values()]});
 // Mutating fixtures remain absent from production builds.
 // Compile route materials while the loading overlay is still visible.
 // The garage alone does not draw water, debris or the storm shaders.
 restart();
 el('load-status').textContent='Preparing road and weather shaders…';
 await renderer.compileAsync(world.scene,camera);
 last=performance.now();
 Object.assign(window,{outrun:{snapshot:diagnostics,...(import.meta.env.MODE==='test'?{
  profileScene:()=>{
   const totals=new Map<string,number>();
   const draw=renderer.renderBufferDirect;
   renderer.renderBufferDirect=function(cam,scene,geo,mat,obj,group){
    const count=(geo.index?.count??geo.attributes.position.count)/3*(obj instanceof T.InstancedMesh?obj.count:1);
    const name=(obj.name||geo.type)+' '+mat.type;
    totals.set(name,(totals.get(name)??0)+count);
    return draw.call(this,cam,scene,geo,mat,obj,group);
   };
   try{renderer.render(world.scene,camera);}finally{renderer.renderBufferDirect=draw;}
   return [...totals].sort((a,b)=>b[1]-a[1]).slice(0,18);
  },
  inspectWheel:(speed:number,sign:number,side:boolean)=>{
   rig.garageView=2;
   const wheel=wheelRig[0];wheel.update(sign*.3,speed/3.6/wheel.radius,0);
   const centre=wheel.suspension.getWorldPosition(new T.Vector3());
   camera.position.copy(centre).add(new T.Vector3(-1.55,.28,side?0:-1.4));
   camera.lookAt(centre);renderer.render(world.scene,camera);
   return renderer.domElement.toDataURL('image/jpeg',.9);
  },
  fixture:(s:number)=>{if(run.mode!=='opening')run=new Run('opening');run.start();run.throttle();chassis.reset(s);run.progress=s;},
  fullFixture:(s:number,seed=0)=>{run=new Run('full',seed);run.start();run.throttle();
   if(s>=450){run.decision=true;run.decided=true;run.route='bypass';}
   chassis.reset(s);run.progress=s;run.context(s,chassis.body.translation().x,0);},
  move:(s:number,dx=0)=>{chassis.reset(s);const p=chassis.body.translation();chassis.body.setTranslation({x:p.x+dx,y:p.y,z:p.z},true);chassis.previous.copy(chassis.body.translation());chassis.current.copy(chassis.previous);run.context(s,p.x+dx,0);},
  set:(values:Partial<Run>)=>Object.assign(run,values),restart
 }:{} )}});
 el('loading').classList.add('hidden');visual(1,0);frame=requestAnimationFrame(animate);
}
boot().catch(e=>{
 el('load-status').textContent=`Could not start: ${e instanceof Error?e.message:String(e)}. Use a WebGL 2 browser with hardware acceleration enabled.`;
 const retry=document.createElement('button');retry.textContent='Retry loading';retry.onclick=()=>location.reload();
 el('loading').append(retry);console.error(e);
});

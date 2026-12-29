import './style.css';
import {assets} from './data/assets';
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {Run,roadX,roadY} from './core/rules';
import {World} from './world/world';
import {CarPhysics} from './vehicle/physics';
import {DoorDeployment} from './vehicle/deployment';
import {addScuffs} from './vehicle/scuffs';
import {Input} from './vehicle/input';
import {loadVehicle} from './vehicle/model';
import {Sound} from './audio/engine';
import {mount,el,updateUI} from './ui/ui';
mount();
async function boot(){
 await R.init();el('load-status').textContent='Building the coast road…';
 const renderer=new T.WebGLRenderer({canvas:el('game') as HTMLCanvasElement,antialias:true,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=0.85;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const world=new World();const pmrem=new T.PMREMGenerator(renderer);const envScene=new RoomEnvironment();const env=pmrem.fromScene(envScene,0.04);world.scene.environment=env.texture;envScene.dispose();pmrem.dispose();
 const loaded=await loadVehicle(assets.vehicleUrl);const car=new T.Group();car.add(loaded.root);if(assets.forward==='+Z'&&loaded.label.includes('supplied')){loaded.root.rotation.y=Math.PI;for(const [a,b] of [['Door_L','Door_R'],['Strut_L','Strut_R'],['Lamp_L','Lamp_R'],['Wheel_FL','Wheel_FR'],['Wheel_RL','Wheel_RR']]){const left=loaded.root.getObjectByName(a)!;const right=loaded.root.getObjectByName(b)!;left.name=b;right.name=a;}}world.scene.add(car);el('asset').textContent=loaded.label;const scuffs=addScuffs(car);let skidTime=0;const chassis=new CarPhysics(world);const deployment=new DoorDeployment(world.scene);const input=new Input();const sound=new Sound();let run=new Run();let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let quality='high';
 try{const settings=JSON.parse(localStorage.getItem('outrun.settings.v1')??'{}');sound.muted=settings.muted===true;reduced=settings.reduced??reduced;quality=settings.quality==='low'?'low':'high';}catch{/* Storage is optional. */}
 const save=()=>{try{localStorage.setItem('outrun.settings.v1',JSON.stringify({muted:sound.muted,reduced,quality}));}catch{/* Storage is optional. */}};
 const camera=new T.PerspectiveCamera(52,1,0.1,1600);const desired=new T.Vector3();const target=new T.Vector3();let accumulator=0,simAccumulator=0,last=performance.now(),wheelSpin=0,railAge=0,frame=0;let stopped=false,landing=0,wasAirborne=false,lastVertical=0;const frameTimes:number[]=[];
 const resize=()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='low'?1:1.5));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};resize();window.addEventListener('resize',resize);
 const mute=()=>{el('mute').textContent=sound.muted?'SOUND OFF':'SOUND ON';el('mute').setAttribute('aria-label',sound.muted?'Unmute sound':'Mute sound');};mute();
 (el('reduced') as HTMLInputElement).checked=reduced;(el('quality') as HTMLSelectElement).value=quality;
 el('mute').onclick=()=>{sound.start();sound.muted=!sound.muted;mute();save();};el('reduced').onchange=()=>{reduced=(el('reduced') as HTMLInputElement).checked;save();};el('quality').onchange=()=>{quality=(el('quality') as HTMLSelectElement).value;renderer.shadowMap.enabled=quality!=='low';resize();save();};
 const pause=()=>{run.pause();input.clear();accumulator=0;simAccumulator=0;sound.update(0,false);};el('pause').onclick=pause;el('resume').onclick=()=>{run.resume();input.clear();last=performance.now();sound.start();};el('start').onclick=()=>{run.start();sound.start();input.clear();el('caption').textContent='W / ↑ to accelerate · Hold R to recover (−3 s)';};
 const wheelNames=['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR'];const baseRotations=new Map<string,T.Euler>();for(const n of wheelNames)baseRotations.set(n,car.getObjectByName(n)!.rotation.clone());
 const restart=()=>{deployment.clear();world.reset();run=new Run();chassis.reset();input.clear();wheelSpin=0;railAge=0;skidTime=0;accumulator=0;simAccumulator=0;landing=0;wasAirborne=false;lastVertical=0;camera.position.set(6,3.2,11);for(const n of ['Door_L','Door_R','Strut_L','Strut_R'])car.getObjectByName(n)!.visible=true;el('caption').textContent='Ferry beacon ahead · First throttle starts the clock';sound.update(0,false);};document.querySelectorAll<HTMLButtonElement>('.retry').forEach(b=>b.onclick=restart);
 window.addEventListener('blur',pause);const visibility=()=>{if(document.hidden)pause();};document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',()=>dispose(),{once:true});
 function visual(dt:number,alpha:number){scuffs.visible=run.hp<=80;car.position.lerpVectors(chassis.previous,chassis.current,alpha);car.rotation.y=chassis.yaw;car.rotation.z=reduced?0:-chassis.steering*Math.min(Math.abs(chassis.speed)*0.002,0.035);wheelSpin+=chassis.speed*dt/0.34;
 for(const n of wheelNames){const w=car.getObjectByName(n)!;w.rotation.copy(baseRotations.get(n)!);w.rotateX(wheelSpin);if(n.startsWith('Wheel_F'))w.rotateY(chassis.steering*0.3);}
 for(const n of ['Door_L','Door_R'])car.getObjectByName(n)!.visible=run.doors;for(const n of ['Strut_L','Strut_R'])car.getObjectByName(n)!.visible=run.struts;
 car.getObjectByName('BrakeLights')?.traverse(o=>{if(o instanceof T.Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial)m.emissiveIntensity=input.down('KeyS','ArrowDown')?3:0.5;}});
 if(run.phase==='driving'&&input.down('Space')&&Math.abs(chassis.speed)>8){skidTime-=dt;if(skidTime<=0){sound.effect('skid');skidTime=0.35;}}deployment.update(run.phase==='driving'?dt*(run.window>0?0.4:1):0);if(world.rails.children.length){railAge=Math.min(1,railAge+(run.phase==='driving'?dt:0)*1.2);world.rails.children.forEach(o=>o.scale.z=railAge);}
 const s=-car.position.z;if(run.phase==='garage'){desired.set(6.4,3.0,11);target.set(-0.7,1,-1.5);}else{const behind=new T.Vector3(0,reduced?3.2:2.8,7.8+Math.abs(chassis.speed)*0.035).applyAxisAngle(new T.Vector3(0,1,0),chassis.yaw);desired.copy(car.position).add(behind);target.copy(car.position).add(new T.Vector3(0,1,-6).applyAxisAngle(new T.Vector3(0,1,0),chassis.yaw));const origin=car.position.clone().add(new T.Vector3(0,1.2,0));const dir=desired.clone().sub(origin);const hit=world.physics.castRay(new R.Ray(origin,dir.clone().normalize()),dir.length(),true,undefined,undefined,undefined,chassis.body);if(hit)desired.copy(origin).add(dir.normalize().multiplyScalar(Math.max(2,hit.timeOfImpact-0.3)));}
 if(!reduced&&run.phase==='driving'){landing=T.MathUtils.damp(landing,0,9,dt);desired.y-=landing;}camera.position.lerp(desired,1-Math.exp(-dt*(reduced?5:8)));camera.lookAt(target);camera.fov=T.MathUtils.damp(camera.fov,reduced?52:52+Math.abs(chassis.speed)*0.21,3,dt);camera.updateProjectionMatrix();world.update(s,run.phase==='driving'?dt:0);sound.update(chassis.speed,run.phase==='driving');updateUI(run,chassis.speed);renderer.render(world.scene,camera);
 }
 function animate(now:number){if(stopped)return;frame=requestAnimationFrame(animate);const real=Math.min(0.1,(now-last)/1000);last=now;frameTimes.push(real*1000);if(frameTimes.length>3600)frameTimes.shift();if(input.take('Escape')){if(run.phase==='paused'){run.resume();input.clear();}else pause();}
 if(run.phase==='armed'&&input.down('KeyW','ArrowUp'))run.throttle();if(run.phase==='driving'){
 accumulator+=real;let steps=0;while(accumulator>=1/60&&steps++<6){const dt=run.advance(1/60,-chassis.body.translation().z);if(input.take('KeyQ')&&run.choose('rails')){deployment.begin(car);world.deployRails();sound.effect('transform');el('caption').textContent='Doors spent. Paired wheel rails are deployed.';}if(input.take('KeyE')&&run.choose('jump')){sound.effect('transform');el('caption').textContent='Struts spent. Steering response reduced by 15%.';}if(run.phase==='driving'){if(input.down('KeyR'))run.recoverHold+=dt;else run.recoverHold=0;if(run.recoverHold>=1)chassis.recover(run);simAccumulator+=dt;while(simAccumulator+1e-9>=1/60&&run.phase==='driving'){chassis.step(1/60,input,run);simAccumulator=Math.max(0,simAccumulator-1/60);if(chassis.grounded===0){wasAirborne=true;lastVertical=chassis.body.linvel().y;}else if(wasAirborne){if(lastVertical < -3)landing=Math.min(0.22,-lastVertical*0.018);wasAirborne=false;}if(chassis.impact>0){sound.effect('impact');el('caption').textContent=`Impact · −${Math.ceil(chassis.impact)} condition`;}}}accumulator-=1/60;}
 }else{accumulator=0;simAccumulator=0;input.pressed.clear();}visual(real,Math.min(1,simAccumulator/(1/60)));}
 function dispose(){stopped=true;cancelAnimationFrame(frame);input.dispose();sound.dispose();window.removeEventListener('resize',resize);window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',visibility);deployment.clear();world.dispose();env.dispose();renderer.dispose();}
 // Read-only diagnostics are available in normal builds; mutation fixtures exist only in test mode.
 const diagnostics=()=>({phase:run.phase,seconds:run.seconds,hp:run.hp,route:run.route,doors:run.doors,struts:run.struts,progress:run.progress,position:chassis.body.translation(),speed:chassis.speed,yaw:chassis.yaw,grounded:chassis.grounded,bodies:world.physics.bodies.len(),colliders:world.physics.colliders.len(),objects:world.scene.children.length,model:loaded.label,dimensions:loaded.size,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,p95:([...frameTimes].sort((a,b)=>a-b)[Math.floor(frameTimes.length*0.95)]??0),inputs:[...input.keys,...input.pointers.values()]});
 Object.assign(window,{outrun:{snapshot:diagnostics,...(import.meta.env.MODE==='test'?{fixture:(s:number)=>{run.start();run.throttle();chassis.reset(s);run.progress=s;},set:(values:Partial<Run>)=>Object.assign(run,values),restart}:{} )}});
 restart();el('loading').classList.add('hidden');visual(1,0);frame=requestAnimationFrame(animate);
}
boot().catch(e=>{el('load-status').textContent=`Could not start: ${e instanceof Error?e.message:String(e)}. Use a WebGL 2 browser with hardware acceleration enabled.`;const retry=document.createElement('button');retry.textContent='Retry loading';retry.onclick=()=>location.reload();el('loading').append(retry);console.error(e);});






import {chromium} from '@playwright/test';
import fs from 'node:fs';

// Test-mode scene inspection. Teleports are for visual inspection only.
const phase=process.argv[2]??'baseline',url=process.argv[3]??'http://127.0.0.1:5174';
const folder=phase==='phase5'?'artifacts/phase5/screenshots/fixtures':'artifacts/'+(phase.startsWith('phase4.1')?'phase4.1':phase.startsWith('phase4')?'phase4':'phase3')+'-screenshots/'+phase;
fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];
try {
 for(const [w,h] of [[1920,1080],[1440,900],[1280,720],[844,390],[390,844]]){
  const context=await browser.newContext({viewport:{width:w,height:h},hasTouch:w<900,isMobile:w<900});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(url);await page.waitForFunction(()=>window.outrun,{timeout:60000});
  const shot=async name=>page.screenshot({path:folder+'/'+w+'x'+h+'-'+name+'.jpg',type:'jpeg',quality:88});
  await shot('garage');
  const initial=await page.evaluate(()=>window.outrun.snapshot());
  if(w===1440){
   const rendering=await page.evaluate(async()=>{
    const canvas=document.querySelector('#game'),gl=canvas.getContext('webgl2');
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    const frames=[];let last=performance.now();const start=last;
    await new Promise(resolve=>{function tick(t){frames.push(t-last);last=t;if(t-start<2000)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});
    return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
     version:gl.getParameter(gl.VERSION),userAgent:navigator.userAgent,frames:frames.length,
     elapsedMs:last-start,frameP95:[...frames].sort((a,b)=>a-b)[Math.floor(frames.length*.95)]};
   });
   results.push({rendering});
   await page.locator('summary').first().click();await shot('settings');await page.locator('summary').first().click();
   await page.evaluate(async()=>{
    const T=await import('/node_modules/three/build/three.module.js');
    const {loadVehicle}=await import('/src/vehicle/model.ts');
    const {root}=await loadVehicle('/models/VX8.glb');
    root.rotation.y=Math.PI;
    const scene=new T.Scene();scene.background=new T.Color(0x263943);scene.add(root);
    scene.add(new T.HemisphereLight(0xbfd9ff,0x4a3829,2));
    const light=new T.DirectionalLight(0xffdd99,3);light.position.set(3,5,-4);scene.add(light);
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(1440,900);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
    const canvas=renderer.domElement;canvas.id='asset-inspection';canvas.style.cssText='position:fixed;inset:0;z-index:100;width:100vw;height:100vh';document.body.append(canvas);
    const camera=new T.PerspectiveCamera(42,1.6,0.1,100);
    window.assetInspection={render:(view)=>{camera.position.set(...({front:[3,1.8,-6],rear:[3,1.8,6],side:[7,1.7,0]}[view]));camera.lookAt(0,0.8,0);renderer.render(scene,camera);},close:()=>{canvas.remove();renderer.dispose();}};
   });
   for(const view of ['front','rear','side']){await page.evaluate(v=>window.assetInspection.render(v),view);await shot('asset-'+view);}
   await page.evaluate(()=>window.assetInspection.close());
   if(!await page.evaluate(()=>!!window.outrun.fullFixture))throw Error('Test-mode server required');
   for(const [name,s,first,second] of [
    ['driving',100,null,null],['collapse-building',65,null,null],['sacrifice',311,null,null],['downtown',600,null,null],
    ['expressway',1100,'expressway',null],['flooded',1100,'flooded',null],
    ['collapse-road',980,'expressway','tunnel'],['pole-collapse',1710,'expressway','tunnel'],
    ['tunnel',1900,'expressway','tunnel'],['coast',1900,'flooded','coast'],
    ['industrial',2470,'expressway','tunnel'],['bridge',2950,'expressway','tunnel'],
    ['collapse-bridge',2960,'expressway','tunnel'],['harbour',3320,'expressway','tunnel']
   ]){
    await page.evaluate(async({s,first,second})=>{
     const routes=await import('/src/world/routes.ts');
     window.outrun.fullFixture(s);
     const choices={first,second};
     window.outrun.set({choices,seconds:Math.max(0,180-s/3400*140),closedZones:new Set(['gate','turbo'])});
     window.outrun.move(s,routes.pathX(s,choices)-routes.baseX(s));
    },{s,first,second});
    await page.waitForTimeout(600);await shot(name);
   }
   await page.evaluate(()=>{window.outrun.fullFixture(720);window.outrun.move(720,-3);});
   await page.keyboard.down('f');await page.waitForTimeout(1500);await shot('rescue');await page.keyboard.up('f');
   await page.evaluate(()=>{window.outrun.fullFixture(2950);window.outrun.set({hp:25});});
   await page.waitForTimeout(500);await shot('damage');
   await page.evaluate(()=>window.outrun.set({seconds:0}));await page.waitForTimeout(500);await shot('failure');
   await page.evaluate(()=>{window.outrun.fullFixture(3400);window.outrun.set({phase:'results',result:'Solo crossing',
    record:{score:4040,people:0,intact:4,seconds:40,seed:0,route:'expressway / tunnel'}});});
   await page.waitForTimeout(500);await shot('victory');await page.waitForTimeout(5800);await shot('boarding');await page.waitForTimeout(3500);await shot('ending');
  }
  if(w===844){await page.getByRole('button',{name:'START ENGINE'}).click();await page.keyboard.down('w');await page.waitForTimeout(600);await shot('mobile-controls');await page.keyboard.up('w');}
  results.push({resolution:[w,h],initial,errors});await context.close();
 }
 fs.writeFileSync(folder+'/measurements.json',JSON.stringify(results,null,2));
}finally{await browser.close();}

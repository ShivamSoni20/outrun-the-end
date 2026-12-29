import {chromium} from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';

// Read-only production inspection. Driving is covered by expedition-drive.mjs.
const url=process.argv[2]??'http://127.0.0.1:4374';
const folder='artifacts/phase3-screenshots/production';
fs.mkdirSync(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const measurements=[];
try{
 for(const [width,height] of [[1920,1080],[1440,900],[1280,720],[844,390],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,isMobile:width<900});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(url);await page.waitForFunction(()=>window.outrun,{timeout:60000});
  const shot=async name=>page.screenshot({path:folder+'/'+width+'x'+height+'-'+name+'.jpg',type:'jpeg',quality:88});
  await shot('garage');
  const timing=await page.evaluate(async()=>{
   const gl=document.querySelector('#game').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const frames=[];let last=performance.now(),start=last;
   await new Promise(resolve=>{function tick(t){if(t>last)frames.push(t-last);last=t;
    if(t-start<2000)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});
   const sorted=[...frames].sort((a,b)=>a-b),elapsedMs=last-start;
   return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
    version:gl.getParameter(gl.VERSION),userAgent:navigator.userAgent,frames:frames.length,elapsedMs,
    fps:frames.length*1000/elapsedMs,p95Ms:sorted[Math.floor((sorted.length-1)*.95)]};
  });
  const snapshot=await page.evaluate(()=>window.outrun.snapshot());
  if(width===1440){
   for(const view of ['rear','side']){await page.locator('#garage-view').click();await shot('garage-'+view);}
   await page.locator('summary').first().click();await shot('settings');
  }
  if(width===844){
   await page.getByRole('button',{name:'START ENGINE'}).click();
   await page.locator('[data-key="KeyW"]').dispatchEvent('pointerdown',{pointerId:1});
   await page.waitForTimeout(700);await shot('touch-drive');
   await page.locator('[data-key="KeyW"]').dispatchEvent('pointerup',{pointerId:1});
  }
  measurements.push({width,height,timing,snapshot,errors});await context.close();
 }
 fs.writeFileSync(folder+'/measurements.json',JSON.stringify({host:{platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0]?.model},measurements},null,2));
}finally{await browser.close();}

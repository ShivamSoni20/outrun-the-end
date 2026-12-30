import {chromium} from '@playwright/test';
import {preview} from 'vite';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {homedir} from 'node:os';

// A dedicated profile avoids reusing an existing Chrome process on the iGPU.
// Use a fixed origin so settings and evacuation records survive relaunches.
const smoke=process.argv.includes('--smoke');
const profile=smoke?'':join(process.env.LOCALAPPDATA??homedir(),'OutrunTheEnd','Player');
if(!smoke)await mkdir(profile,{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4583,strictPort:true}});
let context;
try{
 context=await chromium.launchPersistentContext(profile,{
  channel:'chrome',headless:smoke,chromiumSandbox:true,viewport:null,
  args:['--force-high-performance-gpu','--start-maximized',...(process.platform==='win32'?['--use-angle=d3d11']:[])]
 });
 const page=context.pages()[0]??await context.newPage();
 await page.goto('http://127.0.0.1:4583');
 await page.waitForFunction(()=>window.outrun,undefined,{timeout:120000});
 if(process.argv.includes('--ultra')){
  await page.selectOption('#quality','ultra',{force:true});
  await page.waitForFunction(()=>window.outrun.snapshot().quality==='ultra');
 }
 console.log('Game',await page.evaluate(()=>{
  const {quality,phase}=window.outrun.snapshot();
  return {quality,phase};
 }));
 console.log('Renderer',await page.evaluate(()=>{
  const gl=document.querySelector('#game').getContext('webgl2');
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable';
 }));
 if(!smoke&&!page.isClosed())await page.waitForEvent('close',{timeout:0});
}finally{
 await context?.close().catch(()=>{});
 server.httpServer.close();
}

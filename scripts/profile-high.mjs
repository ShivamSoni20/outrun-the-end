import {preview} from 'vite';
import {chromium} from '@playwright/test';
import fs from 'node:fs';
const server=await preview({preview:{host:'127.0.0.1',port:4482,strictPort:true}});
const browser=await chromium.launch({args:process.env.OUTRUN_GPU==='performance'?['--force-high-performance-gpu','--use-angle=d3d11']:[],channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:4482');
 await page.waitForFunction(()=>window.outrun,undefined,{timeout:90000});
 await page.locator('summary').first().click();await page.selectOption('#quality',process.env.ULTRA?'ultra':'high');await page.locator('summary').first().click();
 await page.waitForTimeout(2200);
 await page.click('#start');await page.keyboard.down('w');
 const result=await page.evaluate(async()=>{
 const gl=document.querySelector('#game').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
 const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
 const samples=[];
 for(let i=0;i<3;i++){
 const t=[];await new Promise(resolve=>requestAnimationFrame(function tick(now){t.push(now);if(now-t[0]<5000)requestAnimationFrame(tick);else resolve()}));
 const dt=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b),s=window.outrun.snapshot();
 samples.push({fps:1000*dt.length/(t.at(-1)-t[0]),p95:dt[Math.floor(dt.length*.95)],over20:dt.filter(x=>x>20).length,triangles:s.triangles,calls:s.drawCalls,progress:s.progress,phase:s.phase});
 }
 return {gpu,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,samples};
 });
 result.errors=errors;
 result.preset=process.env.ULTRA?'ultra':'high';console.log(result);fs.writeFileSync('artifacts/layers/'+process.argv[2]+'.json',JSON.stringify(result,null,2));
}finally{await browser.close();server.httpServer.close()}

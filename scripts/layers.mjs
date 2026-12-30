import {createServer} from 'vite';
import {chromium} from '@playwright/test';
import fs from 'node:fs';
const dir='artifacts/layers/'+process.argv[2];
fs.mkdirSync(dir,{recursive:true});
const server=await createServer({mode:'test',server:{host:'127.0.0.1',port:5246,strictPort:true,watch:null,hmr:false}});
await server.listen();
const browser=await chromium.launch({args:process.env.OUTRUN_GPU==='performance'?['--force-high-performance-gpu','--use-angle=d3d11']:[],channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',console.error);page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
 await page.goto('http://127.0.0.1:5246');await page.waitForFunction(()=>window.outrun,undefined,{timeout:90000});
 if(process.env.ULTRA){
  await page.locator('summary').first().click();await page.selectOption('#quality','ultra');await page.locator('summary').first().click();
 }
 for(const [name,s,x=0] of [['garage',0],['city',105],['grass',540,-16],['shore',540,-75],['road',740],['flood',1100,38],['tunnel',1890],['coast',1890,42],['bridge',2920],['storm',3130]]){
 if(process.argv[3]&&name!==process.argv[3])continue; if(s)await page.evaluate(([s,x])=>{window.outrun.fullFixture(s);if(x)window.outrun.move(s,x)},[s,x]);
 await page.waitForTimeout(2400);
 if(name==='city'&&process.env.PROFILE)console.log(await page.evaluate(()=>window.outrun.profileScene()));
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:94});
 console.log(name,await page.evaluate(()=>{const a=window.outrun.snapshot();return [a.phase,a.drawCalls,a.p95]}));
 }
}finally{await browser.close();await server.close()}


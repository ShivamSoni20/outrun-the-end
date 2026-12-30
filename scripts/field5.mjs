import {preview} from 'vite';
import {chromium} from '@playwright/test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const server=await preview({preview:{host:'127.0.0.1',port:4485,strictPort:true}});
const browser=await chromium.launch({channel:'chrome'});
const out='artifacts/phase5/offroad-tests/';
fs.mkdirSync(out,{recursive:true});
try{
 for(const field of [true,false]){
  const page=await browser.newPage({viewport:{width:960,height:540}});
  await page.goto('http://127.0.0.1:4485');await page.waitForFunction(()=>window.outrun);
  const snap=()=>page.evaluate(()=>window.outrun.snapshot());
  const epoch=(await snap()).poseEpoch,trace=[];
  await page.click('#start');await page.keyboard.down('w');
  let reversed=false,shot=false;
  for(let i=0;i<520;i++){
   const state=await snap(),s=-state.position.z;
   const desired=field?(s>52&&s<145?-19:0):s>38?3:0;
   const target=22*(1-Math.cos(Math.max(0,s-50)/180))+desired;
   const err=-Math.atan2(target-state.position.x,22)-state.yaw-state.steering*.09;
   for(const [k,on] of [['a',err>.04],['d',err<-.04]])await page.keyboard[on?'down':'up'](k);
   trace.push({s,x:state.position.x,hp:state.hp,v:state.speed,epoch:state.poseEpoch,surface:state.wheels.map(w=>w.surface)});
   if(!shot&&s>100){shot=true;await page.screenshot({path:out+(field?'meadow':'obstacle')+'.jpg'})}
   if(field&&!reversed&&s>100){
    for(const k of ['w','a','d'])await page.keyboard.up(k);
    await page.keyboard.down('s');
    for(let j=0;j<140;j++){
     const v=await snap();
     if(v.speed< -1){reversed=v.wheels.some(w=>w.surface==='GRASS');break}
     await page.waitForTimeout(50);
    }
    await page.keyboard.up('s');await page.keyboard.down('w');
   }
   if(s>(field?205:127)||(!field&&state.hp<100))break;
   await page.waitForTimeout(45);
  }
  fs.writeFileSync(out+(field?'production':'collision')+'.json',JSON.stringify({reversed,trace}));
  console.log(field,reversed,trace.at(-1));
  assert(trace.every(t=>t.epoch===epoch));
  if(field){assert(reversed);assert(trace.at(-1).surface.includes('DRY_ASPHALT'))}
  else assert(trace.at(-1).hp<100);
  await page.close();
 }
}finally{await browser.close();server.httpServer.close()}

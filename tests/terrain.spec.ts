import {test,expect} from '@playwright/test';
import fs from 'node:fs';
for(const dir of ['pivot-tests','offroad-tests'])fs.mkdirSync('artifacts/phase5/'+dir,{recursive:true});
test('front wheel inspection and mixed terrain',async({page})=>{
 test.setTimeout(180000);
 await page.goto('/');await page.waitForFunction(()=> (window as any).outrun);
 const snap=()=>page.evaluate(()=>(window as any).outrun.snapshot());
 expect((await snap()).radius).toBeCloseTo(.38);
 for(const speed of [0,10,30,60,100,130])for(const sign of [-1,1]){
  const data=await page.evaluate(([v,d])=>(window as any).outrun.inspectWheel(v,d,d===1),[speed,sign]);
  fs.writeFileSync('artifacts/phase5/pivot-tests/'+speed+'-'+sign+'.jpg',Buffer.from(data.split(',')[1],'base64'));
 }
 await page.evaluate(()=>{const game=(window as any).outrun;game.fullFixture(60);});
 const startEpoch=(await snap()).poseEpoch;const trace=[];let reversed=false;
 await page.keyboard.down('w');
 for(let i=0;i<240;i++){
  const state=await snap(),s=-state.position.z;
  const x=22*(1-Math.cos((s-50)/180)),target=x-(s<133?19:0);
  const err=-Math.atan2(target-state.position.x,22)-state.yaw-state.steering*.09;
  for(const [key,pressed] of [['a',err>.05],['d',err<-.05]] as const){
   if(pressed)await page.keyboard.down(key);else await page.keyboard.up(key);
  }
  trace.push({s,x:state.position.x,seconds:state.seconds,surface:state.wheels.map((w:any)=>w.surface)});
  if(s>100&&!fs.existsSync('artifacts/phase5/offroad-tests/grass.jpg'))await page.screenshot({path:'artifacts/phase5/offroad-tests/grass.jpg'});
  if(!reversed&&s>108){
   await page.keyboard.up('w');await page.keyboard.up('a');await page.keyboard.up('d');
   await page.keyboard.down('s');
   await expect.poll(async()=> (await snap()).speed,{timeout:10000}).toBeLessThan(-1);
   await page.keyboard.up('s');
   expect((await snap()).wheels.some((w:any)=>w.surface==='GRASS')).toBe(true);
   await page.keyboard.down('w');reversed=true;
  }
  if(s>190)break;
  await page.waitForTimeout(65);
 }
 fs.writeFileSync('artifacts/phase5/offroad-tests/trace.json',JSON.stringify(trace));
 expect(reversed).toBe(true);
 const grass=trace.filter(t=>t.surface.every((v:string)=>v==='GRASS'));
 expect(grass.at(-1)!.s-grass[0].s).toBeGreaterThan(20);
 expect(trace.at(-1)!.surface).toContain('DRY_ASPHALT');
 expect((await snap()).poseEpoch).toBe(startEpoch);
});

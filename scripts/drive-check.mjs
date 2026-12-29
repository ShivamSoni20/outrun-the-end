import {chromium} from '@playwright/test';
import fs from 'node:fs';
fs.mkdirSync('artifacts/phase1-recheck',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];
for(const route of ['rails','jump','bypass']){
 const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173');await page.waitForFunction(()=>window.outrun);await page.screenshot({path:`artifacts/phase1-recheck/${route}-garage.png`});
 const fixtureAbsent=await page.evaluate(()=>!('fixture' in window.outrun));await page.getByRole('button',{name:'START ENGINE'}).click();await page.keyboard.down('w');
 let steering='',chosen=false,prior=null,recoveries=0,peakY=0;const shots=new Set();const started=Date.now();let state;
 while(Date.now()-started<90000){
  state=await page.evaluate(()=>window.outrun.snapshot());const s=-state.position.z;peakY=Math.max(peakY,state.position.y);
  if(prior&&prior.seconds-state.seconds>1)recoveries++;prior=state;
  if(state.progress>=620||state.phase==='results')break;
  const roadX=v=>22*(1-Math.cos(Math.max(0,v-50)/180));
  const look=12;let target=-Math.atan2(roadX(s+look)-state.position.x,look);let error=target-state.yaw;
  const next=s>335&&s<450?'':error>0.025?'a':error<-.025?'d':'';
  if(next!==steering){if(steering)await page.keyboard.up(steering);if(next)await page.keyboard.down(next);steering=next;}
  if(s>=310&&!chosen){chosen=true;if(route!=='bypass')await page.keyboard.press(route==='rails'?'q':'e');}
  for(const [name,at] of [['reveal',85],['decision',312],['crossing',route==='jump'?372:374],['merge',465]])if(s>=at&&!shots.has(name)){shots.add(name);await page.screenshot({path:`artifacts/phase1-recheck/${route}-${name}.png`});}
  await page.waitForTimeout(70);
 }
 await page.keyboard.up('w');await page.screenshot({path:`artifacts/phase1-recheck/${route}-checkpoint.png`});
 results.push({requested:route,fixtureAbsent,wallSeconds:(Date.now()-started)/1000,recoveries,peakY,errors,state});console.log(JSON.stringify(results.at(-1)));await page.close();
}
fs.writeFileSync('artifacts/phase1-recheck/driving-results.json',JSON.stringify(results,null,2));await browser.close();
if(results.some(r=>r.state.progress<620||r.recoveries||r.state.route!==r.requested))process.exitCode=1;

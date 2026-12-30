import {chromium} from '@playwright/test';
import fs from 'node:fs';

// Keyboard-only production playtest. No fixture or state-changing page evaluation is used.
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));
const first=args.first??'expressway',second=args.second??'tunnel',seed=Number(args.seed??0);
const people=(args.people??'Maya,Sofia,Elias').split(',').filter(Boolean);
const spend=args.spend??'none',name=args.name??first+'-'+second+'-'+seed;
const output=args.out??'artifacts/phase2';
const base=s=>22*(1-Math.cos(Math.max(0,s-50)/180))-offset(s,3090,3300,22);
function offset(s,a,b,h){return s<=a||s>=b?0:h*Math.sin(Math.PI*(s-a)/(b-a))**2;}
const browser=await chromium.launch({args:process.env.OUTRUN_GPU==='performance'?['--force-high-performance-gpu','--use-angle=d3d11']:[],channel:'chrome',headless:true});
const page=await browser.newPage({viewport:process.env.FULL_HD?{width:1920,height:1080}:{width:800,height:450},recordVideo:args.video==='yes'?{dir:output,size:{width:800,height:450}}:undefined});
const errors=[],events=[],shots=new Set(),held=new Set();page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
fs.mkdirSync(output,{recursive:true});
const key=async(k,on)=>{if(on&&!held.has(k)){await page.keyboard.down(k);held.add(k);}else if(!on&&held.has(k)){await page.keyboard.up(k);held.delete(k);}};
try{
 await page.goto(args.url??'http://127.0.0.1:4173');await page.waitForFunction(()=>window.outrun,undefined,{timeout:90000});
 if(process.env.ITALIA==='1'){
  await page.click('[aria-label="Next vehicle"]');
  await page.getByLabel('Body',{exact:true}).fill('#136cdd');
 }
 const initial=await page.evaluate(()=>window.outrun.snapshot());
 if(process.env.ITALIA==='1'&&!initial.model.includes('458'))throw Error('Ferrari unavailable');
 if(initial.mode!=='full')throw Error('Production full game required');
 await page.locator('summary').filter({hasText:'CONTROLS & SETTINGS'}).click();
 await page.locator('#quality').selectOption(args.quality??'low');
 for(let i=0;i<seed;i++)await page.getByRole('button',{name:'CHANGE PATTERN'}).click();
 await page.screenshot({path:output+'/'+name+'-garage.jpg',type:'jpeg',quality:85});
 const display=await page.evaluate(()=>{
  const gl=document.querySelector('#game').getContext('webgl2');
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  return {gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):null,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight};
 });
 await page.getByRole('button',{name:'START ENGINE'}).click();
 await page.evaluate(()=>{
  const times=window.driveFrames=[];
  requestAnimationFrame(function tick(t){if(window.driveFrames){times.push(t);requestAnimationFrame(tick)}});
 });
 let stalled=0;
 let lastZone=null,lastPeople='',lastChoice='',state=initial;const start=Date.now(),trace=[];let traceAt=-1;
 while(Date.now()-start<350000){
  state=await page.evaluate(()=>window.outrun.snapshot());const s=-state.position.z,x=state.position.x,v=Math.abs(state.speed);
  if(state.phase==='results')break;
  if(v>100/3.6&&!shots.has('100kph')){
   shots.add('100kph');events.push('100 km/h at '+(180-state.seconds).toFixed(3)+' seconds');
  }
  if(state.zone!==lastZone){
   if(state.zone){events.push('zone '+state.zone+' at '+Math.round(s));
    const choice=state.zone==='opening'?(spend==='all'?'q':spend==='jump'?'e':null):state.zone==='gate'?(spend==='all'||spend==='jump'?'q':'e'):(spend==='all'||spend==='jump'?'q':'e');
    if(choice)await page.keyboard.press(choice);
   }lastZone=state.zone;
  }
  if(state.passengers.join()!==lastPeople){lastPeople=state.passengers.join();events.push('aboard '+lastPeople);}
  const stop=[{s:720,n:'Maya'},{s:1510,n:'Sofia'},{s:2320,n:'Elias'},{s:2760,n:'Noah'}].find(p=>people.includes(p.n)&&!state.passengers.includes(p.n)&&s<p.s+8&&s>p.s-160&&state.passengers.length<3);
  // Recover via the real hold action, never while boarding or near a choice.
  if((!stop||stop.s-s>18)&&!state.zone&&v<2&&s>100){
   if(!stalled)stalled=Date.now();
   if(Date.now()-stalled>1700){
    events.push('recovery key at '+Math.round(s));
    await key('r',true);await page.waitForTimeout(1450);await key('r',false);
    stalled=0;continue;
   }
  }else stalled=0;
  let targetOffset=0;
  if(first==='flooded'&&s>760&&s<850)targetOffset=3.6;
  if(second==='coast'&&s>1560&&s<1650)targetOffset=3.6;
  if(state.passengers.includes('Noah')&&s>3000&&s<3090)targetOffset=3.6;
  const upcoming=[720,1510,2320,2760].find(p=>s>p-160&&s<p+8);
  if(upcoming&&stop)targetOffset=-3;
  const path=t=>base(t)+(state.choices.first==='flooded'?offset(t,850,1450,38):0)+(state.choices.second==='coast'?offset(t,1650,2250,42):0)+(state.gate==='bypass'?offset(t,2390,2570,13):0)+(state.choices.service?offset(t,3090,3300,22):0);
  let target=path(s+25)+targetOffset;
  if(s>=335&&s<475)target=base(s+25)+(state.route==='bypass'?offset(s+25,320,450,22):0);
  const desired=-Math.atan2(target-x,25);
  const predicted=state.yaw+(state.steering??0)*(1.3/(1+v*0.045))*0.13,err=desired-predicted;
  const autoOpening=s>=335&&s<450;
  const autoBranch=(state.choices.first==='flooded'&&s>=850&&s<1450)||(state.choices.second==='coast'&&s>=1650&&s<2250)||(state.gate==='bypass'&&s>=2370&&s<2580)||(state.choices.service&&s>=3090&&s<3300);
  await key('a',!autoOpening&&!autoBranch&&err>0.035);await key('d',!autoOpening&&!autoBranch&&err< -0.035);
  let brake=false,gas=true,board=false;
  if(stop){
   const d=stop.s-s;
   if(d<Math.max(8,v*v/24+7)&&v>1.1){brake=true;gas=false;}
   else if(d<=7&&d>=-7&&v<2.5){gas=false;board=true;}
   else if(d<14&&v>2.5){brake=true;gas=false;}
   if(d<7&&d>0&&v<=1.1){gas=false;board=true;}
   // Keep creeping until inside the circular boarding area, including lateral error.
   if(board&&Math.hypot(d,state.boarding.lateral+3)>7.95){
    board=false;gas=d>0&&v<1.5;brake=d<0&&v<1.5;
   }
  }
  await key('w',gas);await key('s',brake);await key('f',board);
  for(const [label,at] of [['first-fork',820],['district-one',1150],['second-fork',1620],['district-two',1850],['gate',2400],['bridge',2900],['harbour',3330]]){
   if(!process.env.PROFILE_DRIVE&&s>=at&&!shots.has(label)){shots.add(label);await page.screenshot({path:output+'/'+name+'-'+label+'.jpg',type:'jpeg',quality:85});}
  }
  const choice=JSON.stringify(state.choices);if(choice!==lastChoice){lastChoice=choice;events.push('choices '+choice);}
  if(Math.floor(s/50)!==traceAt){traceAt=Math.floor(s/50);trace.push({s:Math.round(s),x:+x.toFixed(2),yaw:+state.yaw.toFixed(3),speed:+v.toFixed(1),hp:Math.round(state.hp),seconds:Math.round(state.seconds),drawCalls:state.drawCalls,triangles:state.triangles,p95:state.p95});}
  await page.waitForTimeout(42);
 }
 for(const k of [...held])await key(k,false);
 const timing=await page.evaluate(()=>{
  const frames=window.driveFrames;delete window.driveFrames;
  const dt=frames.slice(1).map((v,i)=>v-frames[i]).sort((a,b)=>a-b);
  return {hitches:frames.flatMap((t,i)=>i&&t-frames[i-1]>20?[[t-frames[0],t-frames[i-1]]]:[]),frames:dt.length,fps:1000*dt.length/(frames.at(-1)-frames[0]),p95:dt[Math.floor(dt.length*.95)],p99:dt[Math.floor(dt.length*.99)],over20:dt.filter(v=>v>20).length,max:dt.at(-1)};
 });
 const wallSeconds=(Date.now()-start)/1000;
 // Allow the result panel and camera transition to settle for visual evidence.
 await page.waitForTimeout(1200);
 await page.screenshot({path:output+'/'+name+'-result.jpg',type:'jpeg',quality:85});
 await page.waitForTimeout(9100);
 await page.screenshot({path:output+'/'+name+'-ending.jpg',type:'jpeg',quality:85});
 const report={display,timing,quality:args.quality??"low",name,first,second,seed,requestedPeople:people,spend,wallSeconds,events,errors,state};
 fs.writeFileSync(output+'/'+name+'-trace.json',JSON.stringify(trace,null,2));
 fs.writeFileSync(output+'/'+name+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 if(state.phase!=='results'||!state.record||state.choices.first!==first||state.choices.second!==second||people.some(p=>!state.passengers.includes(p))||errors.length)process.exitCode=1;
}finally{await browser.close();}

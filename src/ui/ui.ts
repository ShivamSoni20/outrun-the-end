import {Run} from '../core/rules';
import {stops,supplyPosition,readRecords,condition,rating} from '../gameplay/systems';
import {baseX,branchOffset,districts,navigationX,routeName} from '../world/routes';
import '../navigation.css';

let best=0;
export function mount(){document.querySelector('#app')!.innerHTML=`
 <canvas id="game" aria-label="Port Azure driving game"></canvas>
 <div id="loading" class="overlay"><div class="eyebrow">PORT AZURE / SYSTEMS CHECK</div><h1>Preparing your escape.</h1><p id="load-status" role="status">Initializing physics and vehicle…</p></div>
 <header><a class="wordmark" href="#" aria-label="Outrun the end">OUTRUN<span>THE END</span></a><div class="chapter">PORT AZURE <span>EVACUATION ROUTE</span></div><div class="top-actions"><button id="camera" aria-label="Change camera">CAM · CHASE</button><button id="mute" aria-label="Mute sound">SOUND ON</button><button id="pause" aria-label="Pause game">Ⅱ</button></div></header>
 <section id="garage" class="overlay hidden"><div class="eyebrow"><i></i> PORT AZURE / 18:42</div><h1>OUTRUN<br><em>THE END</em></h1><p class="intro">One car. Three seats.<br>Reach the ferry before <strong>0:00.</strong></p><button id="start" class="primary">START ENGINE <span>↗</span></button><p class="hint">Start Escape · 180 seconds from first throttle</p>
 <button id="cycle-route">CHANGE PATTERN</button> <small id="seed"></small>
 <button id="garage-view">GARAGE VIEW</button>
 <details><summary>CONTROLS & SETTINGS</summary><p>WASD / arrows — drive · Space — drift · Shift — boost<br>Q / E — contextual choices · F — hold to board<br>Hold R — recover (−3 s) · Esc — pause · C — camera<br>Steer right at a fork to take the alternate route. Landscape recommended.</p><div class="settings-grid"><label><input id="reduced" type="checkbox"> Reduced motion</label><label>Graphics <select id="quality"><option value="auto">Auto</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="ultra">Ultra</option></select></label><label>Volume <input id="volume" type="range" min="0" max="100" value="70"></label><label>Camera response <input id="response" type="range" min="60" max="150" value="100"></label><label>Camera shake <input id="shake" type="range" min="0" max="100" value="50"></label></div></details>
 <details><summary>PERSONAL RECORDS</summary><p id="records-list">No successful crossings yet.</p></details>
 <details><summary>HOW TO PLAY</summary><p>Start the engine and accelerate to begin the ferry clock. Follow the road signs, steer into alternate routes at forks, and stop near survivors to hold F and board. Context choices spend vehicle parts. Hold R to recover at a time cost.</p></details>
 <details><summary>CREDITS</summary><p>Port Azure, the vehicle finish, scenery, effects and synthesized audio are part of this project. Ferrari 458 Italia by vicent091036 via Three.js, CC BY 4.0. Adapted finishes, wheel rig and rescue equipment. See asset licenses for links.</p></details><p class="asset" id="asset"></p></section>
 <section id="hud" class="hidden"><div class="countdown"><span>FERRY DEPARTURE</span><strong id="time">03:00</strong><small id="distance"></small></div>
 <div class="seats" id="seats">○ ○ ○</div>
 <div class="route-cue"><span id="district">01 / EVACUATION ROUTE</span><strong id="cue"></strong><small id="caption" role="status"></small></div>
 <div class="telemetry"><strong id="speed">0</strong><span>KM/H</span><div class="health"><span>CONDITION</span><b id="hp">100%</b><meter id="hp-meter" min="0" max="100" value="100"></meter></div><div class="boost" id="boost-display"><span id="boost-label">BOOST</span><meter id="boost" min="0" max="1" value="1"></meter></div></div>
 <div class="parts"><span id="doors"></span><span id="struts"></span><span id="battery"></span><span id="turbo"></span></div><canvas id="navigation" width="152" height="152" role="img" aria-label="Road navigation"></canvas></section>
 <section id="rescue-prompt" class="context hidden"><strong id="rescue-text"></strong><button data-key="KeyF">HOLD F · BOARD</button><meter id="boarding" min="0" max="1.2" value="0"></meter></section>
 <section id="pause-panel" class="modal hidden"><div class="eyebrow">FERRY CLOCK STOPPED</div><h2>Escape paused.</h2><button id="resume" class="primary">RESUME DRIVE ↗</button><button class="retry">Restart opening</button></section>
 <button id="skip" class="hidden">SKIP ARRIVAL ↗</button>
 <section id="results" class="modal hidden" aria-live="polite"><div class="eyebrow">PORT AZURE / EVACUATION</div><h2 id="result-title"></h2><p id="result-detail"></p><p id="result-people"></p><p id="result-score"></p><p id="result-best"></p><button class="retry primary">RETRY OPENING ↗</button><button id="new-route">NEW ROUTE ↗</button><button id="compare-car">COMPARE CLEAN VX-8</button></section>
 <div id="touch"><div><button data-key="KeyA" aria-label="Steer left">◀</button><button data-key="KeyD" aria-label="Steer right">▶</button></div><div class="touch-tools"><button data-key="KeyR">RECOVER</button><button data-key="Space">DRIFT</button><button data-key="ShiftLeft">BOOST</button></div><div><button data-key="KeyS">BRAKE</button><button data-key="KeyW">GAS ↑</button></div></div>
 <div id="perf" class="hidden" aria-hidden="true"></div>
 <footer>AN ORIGINAL ESCAPE / PORT AZURE <span>WEBGL 2 · HEADPHONES RECOMMENDED</span></footer>`;}
export const el=(id:string)=>document.getElementById(id)!;
const toggle=(id:string,show:boolean)=>el(id).classList.toggle('hidden',!show);
const text=(id:string,value:string)=>{if(el(id).textContent!==value)el(id).textContent=value;};
function drawNavigation(run:Run,yaw:number){
 const canvas=document.querySelector<HTMLCanvasElement>('#navigation');
 const ctx=canvas?.getContext('2d');
 if(!canvas||!ctx)return;
 const size=canvas.width,cx=size/2,cy=size/2,playerY=101;
 const radius=size/2-3,scaleY=.86;
 const vehicleX=baseX(run.s)+run.lateral;
 const route=(at:number)=>{
  let x=navigationX(at,run.choices,run.gate);
  if(run.route==='bypass')x+=branchOffset(at,320,450,22);
  return x;
 };
 // Keep the nearest carriageway inside the circle even on the tidal flats.
 const scaleX=Math.min(1.48,(radius-25)/Math.max(1,Math.abs(route(run.s)-vehicleX)));
 const point=(at:number)=>({
  x:cx+(route(at)-vehicleX)*scaleX,
  y:playerY-(at-run.s)*scaleY
 });
 ctx.clearRect(0,0,size,size);
 ctx.save();
 ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.clip();
 ctx.fillStyle='#0b1821ee';ctx.fillRect(0,0,size,size);
 ctx.strokeStyle='#263c47';ctx.lineWidth=1;
 for(let r=24;r<radius;r+=24){ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();}
 const drawRoad=(stroke:string,width:number,dash:number[]=[])=>{
  ctx.beginPath();ctx.setLineDash(dash);
  for(let at=run.s-34;at<=run.s+105;at+=2){
   const p=point(at);if(at===run.s-34)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
  }
  ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();ctx.setLineDash([]);
 };
 for(const [start,end,height] of [[320,450,22],[850,1450,38],[1650,2250,42],[2390,2570,13],[3090,3300,22]]){
  if(start>run.s+105||end<run.s-34)continue;
  for(const offset of [0,height]){
   ctx.beginPath();
   for(let at=Math.max(start,run.s-34);at<=Math.min(end,run.s+105);at+=2){
    const x=baseX(at)+branchOffset(at,start,end,offset);
    ctx.lineTo(cx+(x-vehicleX)*scaleX,playerY-(at-run.s)*scaleY);
   }
   ctx.strokeStyle='#64737a';ctx.lineWidth=8;ctx.stroke();
  }
 }
 drawRoad('#64737a',13);
 drawRoad('#1c2a32',10);
 drawRoad('#f1c35d',2.4);
 drawRoad('#d7d9d0aa',1,[3,6]);
 // A short amber tick marks the next split or road decision.
 const upcoming=[310,850,1450,1650,2250,2390,2570,2860,3000,3090,3300]
  .find(at=>at>run.s+3);
 if(upcoming!==undefined){
  const p=point(upcoming);
  if(p.y>4&&p.y<size-4){
   ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fillStyle='#f5ce72';ctx.fill();
  }
 }
 ctx.restore();
 ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);
 ctx.strokeStyle='#dcb65d';ctx.lineWidth=2;ctx.stroke();
 ctx.save();ctx.translate(cx,playerY);ctx.rotate(-yaw);
 ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,8);ctx.lineTo(0,5);ctx.lineTo(-7,8);ctx.closePath();
 ctx.fillStyle='#f4f4ec';ctx.fill();ctx.strokeStyle='#101b21';ctx.lineWidth=1.4;ctx.stroke();
 ctx.restore();
 canvas.setAttribute('aria-label',`Road navigation, ${Math.max(0,Math.round(run.distance))} metres to ferry`);
}

export function updateUI(run:Run,speed:number,yaw:number){
 const full=run.mode==='full';
 text('seed','Pattern '+(run.seed+1));
 toggle('garage',run.phase==='garage');toggle('hud',run.phase==='armed'||run.phase==='driving');
 toggle('pause-panel',run.phase==='paused');toggle('results',run.phase==='results');
 toggle('new-route',full);toggle('rescue-prompt',false);
 document.body.dataset.phase=run.phase;
 const t=Math.ceil(run.seconds);text('time',`${Math.floor(t/60).toString().padStart(2,'0')}:${(t%60).toString().padStart(2,'0')}`);
 el('time').classList.toggle('urgent',t<=30);
 text('speed',Math.round(Math.abs(speed)*3.6).toString());text('hp',Math.ceil(run.hp)+'%');
 (el('hp-meter') as HTMLMeterElement).value=run.hp;(el('boost') as HTMLMeterElement).value=run.boost;
 text('distance',Math.ceil(run.distance)+' m TO '+(full?'FERRY':'CHECKPOINT'));
 for(const [id,ready] of [['doors',run.doors],['struts',run.struts],['battery',run.battery],['turbo',run.turbo]] as const){
  text(id,id.toUpperCase()+' · '+(ready?'READY':'SPENT'));el(id).classList.toggle('spent',!ready);
 }
 el('boost-display').classList.toggle('spent',!run.turbo);text('boost-label',run.turbo?'BOOST':'BOOST OFFLINE');toggle('seats',full);
 el('hp').classList.toggle('critical',run.hp<=20);
 text('seats',Array.from({length:3},(_,i)=>run.passengers.aboard[i]?'●':'○').join(' ')+(run.passengers.aboard.length?'  '+run.passengers.aboard.join(' / '):'  SEATS'));
 const district=[...districts].reverse().find(d=>run.s>=d[0])?.[1]??'Underground garage';
 const selectedDistrict=district==='Expressway / flooded downtown'?(run.choices.first==='flooded'?'Flooded downtown':run.choices.first==='expressway'?'Elevated expressway':district):district==='Tunnel / coastal highway'?(run.choices.second==='coast'?'Coastal highway':run.choices.second==='tunnel'?'Underground tunnel':district):district;
 text('district',full?selectedDistrict.toUpperCase():'01 / EVACUATION ROUTE');
 let cue=run.progress>450&&run.progress<660?'Follow the coast road':run.decided&&run.progress<450?({rails:'Door rails deployed · hold your line',jump:'Jump struts spent · landing ahead',bypass:'Intact bypass · follow amber markings',undecided:''}[run.route]):run.progress>210&&run.progress<350?'Broken overpass ahead':'Follow the coast road';
 let caption=run.messageTime>0?run.message:'Ferry beacon ahead';
 if(full&&run.s>=660){
  cue='Reach the evacuation harbour';
  const fork=run.s<850?850:run.s<1650&&run.s>=1450?1650:0;
  if(fork&&fork-run.s<180)cue=fork===850?'Expressway ↑ / Flooded →':'Tunnel ↑ / Coast →';
  else if(run.s>2850)cue='Final bridge · reach the ferry';
  else if(run.s>2250&&run.s<2580)cue='Dock gate · follow the marked lane';
  const warning=run.director.warning(run.s,run.seconds,run.passengers.aboard.includes('Sofia'),run.choices,run.hp);
  if(warning)cue=warning.kind+' ahead';
  if(!run.battery&&!warning)cue='Navigation offline · follow roadside signs';
  const next=stops.find(p=>p.s>=run.s-8&&p.s-run.s<110&&!run.passengers.aboard.includes(p.name));
  if(next&&run.passengers.aboard.length>=3)caption='Cabin full · all three seats occupied';
  if(next&&run.passengers.aboard.length<3){
   caption=next.name+' · '+next.benefit+' · stop and hold F';
   if(Math.hypot(next.s-run.s,next.x-run.lateral)<=8&&Math.abs(run.speed)<10/3.6){toggle('rescue-prompt',true);text('rescue-text',next.name+' · '+next.role+' / '+next.benefit);(el('boarding') as HTMLMeterElement).value=run.passengers.elapsed;}
  }
  for(let i=0;i<2;i++)if(!run.resources.used.has(i)&&Math.abs(supplyPosition(i,run.seed)-run.s)<60)caption='Supply ahead · repair left / grip right';
 }
 if(run.recoverHold>0)caption='Recover · '+Math.round(run.recoverHold*100)+'% · −3 s';
 if(run.messageTime>0&&run.message.startsWith('Back on'))caption=run.message;
 if(run.s>2990&&run.s<3090&&run.passengers.aboard.includes('Noah'))cue='Bridge ↑ / Service ramp →';
 text('cue',cue);text('caption',caption);
 if(run.phase==='armed'||run.phase==='driving')drawNavigation(run,yaw);
 if(run.phase==='results'){
  text('result-title',run.result);
  text('result-detail',`${document.body.dataset.vehicle} · ${condition(run.hp)} / ${Math.ceil(run.hp)}% HP / ${Math.floor(run.seconds)} s remaining / ${run.inventory.spent.length?run.inventory.spent.join(', ')+' spent':'All parts intact'}`);
  text('result-people',full?'Aboard: '+(run.passengers.aboard.join(', ')||'Driver only')+' · '+routeName(run.choices):'Opening checkpoint reached.');
  text('result-score',run.record?'Score '+run.record.score.toLocaleString()+' · Rating '+rating(run.passengers.aboard.length,run.inventory.intact):'');

  text('result-best',`Distance ${Math.round(run.s)} m / Personal best ${best.toLocaleString()} pts`);
  el('results').dataset.outcome=run.result==='Vehicle disabled'||run.result==='Ferry departed'?'failure':'success';
  const retry=document.querySelector('.retry.primary');if(retry)retry.textContent=full?'RETRY RUN ↗':'RETRY OPENING ↗';
 }
}
export function showRecords(){try{const records=readRecords(localStorage);best=Math.max(0,...records.map(r=>r.score));text('records-list',records.length?records.map(r=>r.score.toLocaleString()+' pts · '+r.people+' rescued · '+r.seconds.toFixed(1)+' s left · '+r.route).join('\n'):'No successful crossings yet.');}catch{/* Storage may be unavailable. */}}

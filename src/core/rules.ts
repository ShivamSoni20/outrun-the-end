import {Choices,FINISH,baseX,pathX,checkpoints,remainingDistance,safePosition} from '../world/routes';
import {DisasterDirector,Inventory,Passengers,Resources,Part,Zone,Passenger,RecordEntry,ending,makeRecord,stops,supplies,supplyPosition} from '../gameplay/systems';
export type Phase = 'garage'|'armed'|'driving'|'paused'|'results';
export type Route = 'undecided'|'rails'|'jump'|'bypass';
export type Command={type:'spend';part:Part}|{type:'passengers';held:boolean}|{type:'supply';index:number;kind:'repair'|'grip'}|{type:'gate';kind:'manual'|'bypass'}|{type:'fork';index:1|2;alternate:boolean}|{type:'recover'};
export class Run {
 phase: Phase = 'garage'; prior: Phase = 'armed'; seconds=180; hp=100; route:Route='undecided'; decision=false; window=0; decided=false; progress=0; result=''; recoverHold=0; boost=1; tick=0; hitAt=new Map<number,number>();
 inventory=new Inventory(); passengers=new Passengers(); resources=new Resources(); director:DisasterDirector;
 choices:Choices={first:null,second:null}; zone:Zone|null=null; visited:number[]=[]; gate:'pending'|'open'|'bypass'='pending'; turboTime=0; s=5; lateral=0; speed=0; boardingHeld=false; record:RecordEntry|null=null; message=''; messageTime=0;
 constructor(public mode:'opening'|'full'='opening',public seed=0){this.director=new DisasterDirector(seed);}
 get doors(){return this.inventory.flags.doors;} set doors(v:boolean){this.inventory.flags.doors=v;}
 get struts(){return this.inventory.flags.struts;} set struts(v:boolean){this.inventory.flags.struts=v;}
 get battery(){return this.inventory.flags.battery;} get turbo(){return this.inventory.flags.turbo;}
 get distance(){return this.mode==='opening'?Math.max(0,620-this.progress):remainingDistance(this.s,this.choices,this.route==='bypass',this.gate==='bypass');}
 tell(message:string){this.message=message;this.messageTime=3;}
 start(){if(this.phase==='garage')this.phase='armed';}
 throttle(){if(this.phase==='armed')this.phase='driving';}
 pause(){if(this.phase==='armed'||this.phase==='driving'){this.prior=this.phase;this.phase='paused';}}
 resume(){if(this.phase==='paused')this.phase=this.prior;}
 choose(route:'rails'|'jump'){return this.command({type:'spend',part:route==='rails'?'doors':'struts'});}
 command(c:Command){
  if(this.phase!=='driving')return false;
  if(c.type==='recover')return this.recover();
  if(c.type==='passengers'){this.boardingHeld=c.held;return true;}
  if(c.type==='fork'){
   if(c.index===1&&this.s>=850&&!this.choices.first){this.choices.first=c.alternate?'flooded':'expressway';return true;}
   if(c.index===2&&this.s>=1650&&!this.choices.second){this.choices.second=c.alternate?'coast':'tunnel';return true;}
   return false;
  }
  if(c.type==='supply'){
   if(this.mode!=='full'||!supplies[c.index]||Math.abs(this.s-supplyPosition(c.index,this.seed))>5||Math.abs(this.lateral-(c.kind==='repair'?-3:3))>2.5)return false;
   const result=this.resources.collect(c.index,c.kind,this.hp);if(!result.ok)return false;this.hp=result.hp;this.tell(c.kind==='repair'?'Repair kit collected':'Wet grip upgraded');return true;
  }
  if(c.type==='gate'){
   if(this.zone!=='gate'||this.gate!=='pending'||(c.kind==='manual'&&!this.passengers.aboard.includes('Elias')))return false;
   this.gate=c.kind==='manual'?'open':'bypass';this.zone=null;this.tell(c.kind==='manual'?'Elias opened the dock gate':'Follow the dock bypass');return true;
  }
  if(!this.inventory.flags[c.part])return false;
  if((c.part==='doors'||c.part==='struts')&&this.zone==='opening'&&!this.decided){
   this.inventory.spend(c.part);this.route=c.part==='doors'?'rails':'jump';this.decided=true;this.zone=null;return true;
  }
  if(c.part==='battery'&&this.zone==='gate'&&this.gate==='pending'){
   this.inventory.spend('battery');this.gate='open';this.zone=null;this.tell('Gate powered · headlights and arrows offline');return true;
  }
  if(c.part==='turbo'&&this.zone==='turbo'){
   this.inventory.spend('turbo');this.turboTime=3;this.zone=null;this.tell('Turbo cartridge fired · normal boost offline');return true;
  }
  return false;
 }
 action(key:'Q'|'E'){
  if(this.phase!=='driving')return false;
  if(this.zone==='opening')return this.choose(key==='Q'?'rails':'jump');
  if(this.zone==='gate')return key==='Q'?this.command({type:'spend',part:'battery'}):this.command({type:'gate',kind:'bypass'});
  if(this.zone==='turbo'){if(key==='Q')return this.command({type:'spend',part:'turbo'});this.zone=null;this.tell('Normal approach · follow the bridge');return true;}
  return false;
 }
 context(s:number,x:number,speed:number){this.s=s;this.lateral=x-baseX(s);this.speed=speed;}
 updateSystems(dt:number){
  if(this.mode!=='full'||this.phase!=='driving')return;
  this.messageTime=Math.max(0,this.messageTime-dt);this.turboTime=Math.max(0,this.turboTime-dt);
  const p=this.passengers.update(dt,this.s,this.lateral,this.speed,this.boardingHeld,this.hp);this.hp=p.hp;
  if(p.boarded){const stop=stops.find(s=>s.name===p.boarded)!;this.tell(stop.name+' · '+stop.line);}
  for(let i=0;i<supplies.length;i++)for(const kind of ['repair','grip'] as const)this.command({type:'supply',index:i,kind});
  if(!this.choices.first&&this.s>=850)this.command({type:'fork',index:1,alternate:this.lateral>1.5});
  if(!this.choices.second&&this.s>=1650)this.command({type:'fork',index:2,alternate:this.lateral>1.5});
  if(this.passengers.aboard.includes('Noah')&&this.choices.service===undefined&&this.s>=3090)this.choices.service=this.lateral>1.5;
  while(this.visited.length<checkpoints.length&&this.s>=checkpoints[this.visited.length])this.visited.push(checkpoints[this.visited.length]);
  for(const [zone,start,end] of [['gate',2360,2460],['turbo',2860,3000]] as const){
   if(this.s>=start&&this.s<end&&!this.zone&&!this.closedZones.has(zone)){
    this.zone=zone;this.window=1.5;this.closedZones.add(zone);
   if(zone==='gate'&&this.passengers.aboard.includes('Elias')){this.command({type:'gate',kind:'manual'});this.window=0;}
   }
  }
  const hit=this.director.crossing(this.s,this.lateral-(pathX(this.s,this.choices)-baseX(this.s)),this.choices);
  if(this.s>3250&&!this.closedZones.has('arrival')&&this.passengers.aboard.length){
   this.closedZones.add('arrival');this.tell(this.passengers.aboard[0]+' · There’s the ferry. We made it.');
  }
  if(hit>=0){const damage=this.hit(11,100+hit);if(damage)this.tell((this.passengers.aboard.length?this.passengers.aboard[0]+' · Hold on! ':'')+'Hazard impact · −'+Math.ceil(damage)+' HP');}
 }
 closedZones=new Set<string>();
 advance(realDt:number,progress:number){
  if(this.phase!=='driving')return 0;
  this.progress=Math.max(this.progress,progress);this.tick++;
  if(progress>=310&&!this.decision){this.decision=true;this.window=1.5;this.zone='opening';}
  const scale=this.window>1e-8?0.4:1;this.window=Math.max(0,this.window-realDt);if(this.window<1e-8)this.window=0;
  if(this.decision&&!this.decided&&(this.window===0||progress>=350)){this.route='bypass';this.decided=true;this.zone=null;}
  if(this.window===0&&this.zone==='gate'){this.gate='bypass';this.zone=null;}
  if(this.window===0&&this.zone==='turbo')this.zone=null;
  const dt=realDt*scale;this.seconds=Math.max(0,this.seconds-dt);this.checkEnd(progress);return dt;
 }
 checkEnd(progress=this.progress){if(this.hp<=0||this.seconds<=0){this.phase='results';this.result=this.hp<=0?'Vehicle disabled':'Ferry departed';}else if(this.mode==='opening'&&progress>=620&&this.decided){this.phase='results';this.result='Opening checkpoint reached';}else if(this.mode==='full'&&progress>=FINISH&&this.visited.length>=checkpoints.length-1){this.phase='results';this.result=ending(this.passengers.aboard.length);this.record=makeRecord(this.passengers.aboard.length,this.inventory.intact,this.seconds,this.seed,this.choices);}}
 hit(speed:number,id:number){if(this.phase!=='driving'||speed<4)return 0;const elapsed=180-this.seconds;if(elapsed-(this.hitAt.get(id)??-10)<0.75)return 0;this.hitAt.set(id,elapsed);const damage=Math.min(30,(speed-4)*1.7*(this.doors?1:1.25));this.hp=Math.max(0,this.hp-damage);this.checkEnd();return damage;}
 private latched=false;
 holdRecovery(held:boolean,dt:number){
  if(!held){this.recoverHold=0;this.latched=false;return false;}
  if(this.latched)return false;
  this.recoverHold+=dt;
  if(this.recoverHold+1e-9<1)return false;
  this.latched=true;return true;
 }
 recover(){if(this.phase!=='driving')return false;this.latched=true;this.seconds=Math.max(0,this.seconds-3);this.recoverHold=0;this.boardingHeld=false;this.checkEnd();return true;}
 get safe(){return safePosition(this.s);}
}
export const roadX=(s:number)=> 22*(1-Math.cos(Math.max(0,s-50)/180));
export const roadY=(s:number)=>s<250?0:s<350?(s-250)*0.025:s<450?2.5:Math.max(0,2.5-(s-450)*0.018);
export const bypassOffset=(s:number)=>s<320||s>450?0:22*Math.sin(Math.PI*(s-320)/130)**2;
export const routeX=(s:number,bypass=false)=>roadX(s)+(bypass?bypassOffset(s):0);
export const heading=(s:number,bypass=false)=>-Math.atan2(routeX(s+0.2,bypass)-routeX(s-0.2,bypass),0.4);

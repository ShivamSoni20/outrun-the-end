import {Choices,FINISH,branchOffset,checkpoints,remainingDistance,routeName} from '../world/routes';
export type Part='doors'|'struts'|'battery'|'turbo';
export type Zone='opening'|'gate'|'turbo';
export type Passenger='Maya'|'Sofia'|'Elias'|'Noah';
export const stops=[
 {name:'Maya',role:'Mechanic',s:720,x:-3,benefit:'Restore 25 HP',line:'I can patch that leak.'},
 {name:'Sofia',role:'Navigator',s:1510,x:-3,benefit:'Hazards warned 2 seconds earlier',line:'Watch the crane on the left.'},
 {name:'Elias',role:'Engineer',s:2320,x:-3,benefit:'Open the dock gate manually',line:'I know the manual release.'},
 {name:'Noah',role:'Harbour pilot',s:2760,x:-3,benefit:'Open the shorter loading lane',line:'Use the service ramp!'}
] as const;
export const supplies=[{s:790},{s:2380}] as const;
export const patterns=[
 {lanes:[1,-1,1,1,-1,1,-1,1,1],delay:0,supplyShift:0},
 {lanes:[-1,1,-1,1,1,-1,1,-1,1],delay:0.3,supplyShift:5},
 {lanes:[1,1,-1,-1,1,1,1,-1,-1],delay:0.6,supplyShift:-5}
] as const;
export const hazards=[
 {s:110,kind:'Falling building debris'}, {s:1030,kind:'Road collapse'},
 {s:1230,kind:'Falling concrete structures'}, {s:1760,kind:'Electrical pole collapse'},
 {s:2000,kind:'Rising floodwater'}, {s:2460,kind:'Falling industrial crane'},
 {s:2640,kind:'Sliding shipping containers'}, {s:3010,kind:'Bridge collapse'},
 {s:3210,kind:'Storm and lightning'}
] as const;
export class Inventory {
 flags:Record<Part,boolean>={doors:true,struts:true,battery:true,turbo:true};
 spend(part:Part){if(!this.flags[part])return false;this.flags[part]=false;return true;}
 get intact(){return Object.values(this.flags).filter(Boolean).length;}
 get spent(){return (Object.keys(this.flags) as Part[]).filter(p=>!this.flags[p]);}
}
export class Passengers {
 aboard:Passenger[]=[]; holding:Passenger|null=null; elapsed=0;
 update(dt:number,s:number,lateral:number,speed:number,held:boolean,hp:number){
  const stop=stops.find(p=>Math.hypot(p.s-s,p.x-lateral)<=8);
  if(!held||!stop||Math.abs(speed)*3.6>=10||this.aboard.length>=3||this.aboard.includes(stop.name)){
   this.holding=null;this.elapsed=0;return {hp,boarded:null};
  }
  if(this.holding!==stop.name){this.holding=stop.name;this.elapsed=0;}
  this.elapsed+=dt;
  if(this.elapsed+1e-8<1.2)return {hp,boarded:null};
  this.aboard.push(stop.name);this.holding=null;this.elapsed=0;
  return {hp:stop.name==='Maya'?Math.min(100,hp+25):hp,boarded:stop.name};
 }
}
export class Resources {
 used=new Set<number>(); wetGrip=0.8;
 collect(index:number,kind:'repair'|'grip',hp:number){
  if(index<0||index>=supplies.length||this.used.has(index))return {hp,ok:false};
  this.used.add(index);if(kind==='grip')this.wetGrip=Math.min(1,this.wetGrip*1.1);
  return {hp:kind==='repair'?Math.min(100,hp+20):hp,ok:true};
 }
}
export class DisasterDirector {
 triggered=new Set<number>();
 constructor(public seed:number){}
 get pattern(){return patterns[this.seed%patterns.length];}
 warning(s:number,seconds:number,sofia:boolean,choices?:Choices,hp=100){
  const lead=150+(sofia?140:0)+(seconds<30?15:0)+(hp<=40?45:0);
  const i=hazards.findIndex(h=>h.s>=s&&h.s-s<=lead);return i<0?null:this.event(i,choices);
 }
 event(index:number,choices?:Choices){
  const h=hazards[index];if(!h)return null;
  let kind:string=h.kind;
  if(index===1&&choices?.first==='flooded')kind='Rising floodwater';
  if(index===2&&choices?.first==='flooded')kind='Submerged obstacles';
  if(index===4&&choices?.second==='tunnel')kind='Falling concrete structures';
  if(index===4&&choices?.second==='coast')kind='Ocean surge';
  return {...h,kind,lane:this.pattern.lanes[index],delay:this.pattern.delay};
 }
 crossing(s:number,lateral:number,choices?:Choices){
  for(let i=0;i<hazards.length;i++){const h=this.event(i,choices)!;if(s>=h.s&&s<h.s+5&&!this.triggered.has(i)){
   this.triggered.add(i);if(Math.abs(lateral-h.lane*3)<1.8)return i;
  }}return -1;
 }
}
export type Result='Full cabin'|'Shared escape'|'Solo crossing'|'Vehicle disabled'|'Ferry departed';
export function score(people:number,intact:number,seconds:number){return 10000*people+1000*intact+Math.floor(Math.max(0,seconds));}
export function condition(hp:number){return hp<=0?'Disabled':hp<=20?'Critical':hp<=40?'Heavy damage':hp<=60?'Damaged':hp<=80?'Scuffed':'Clean';}
export function rating(people:number,intact:number){return people===3?(intact>=3?'S':'A'):people===2?'B':people===1?'C':'D';}
export function ending(people:number):Result{return people>=3?'Full cabin':people>0?'Shared escape':'Solo crossing';}
export type RecordEntry={score:number;people:number;intact:number;seconds:number;seed:number;route:string};
export function compare(a:RecordEntry,b:RecordEntry){return b.people-a.people||b.intact-a.intact||b.seconds-a.seconds;}
export function readRecords(storage:Pick<Storage,'getItem'>):RecordEntry[]{
 try{const a=JSON.parse(storage.getItem('outrun.records.v2')??'[]');return Array.isArray(a)?a.filter(r=>r&&Number.isFinite(r.score)&&Number.isFinite(r.people)&&Number.isFinite(r.intact)&&Number.isFinite(r.seconds)).sort(compare).slice(0,10):[];}catch{return [];}
}
export function saveRecord(storage:Pick<Storage,'getItem'|'setItem'>,record:RecordEntry){
 try{
  const a=[...readRecords(storage),record].sort(compare).slice(0,10);storage.setItem('outrun.records.v2',JSON.stringify(a));
  const previous=JSON.parse(storage.getItem('outrun.fastest.v2')??'null') as RecordEntry|null;
  if(!previous||record.seconds>previous.seconds)storage.setItem('outrun.fastest.v2',JSON.stringify(record));
  return a;
 }catch{return [];}
}
export function makeRecord(people:number,intact:number,seconds:number,seed:number,choices:Choices):RecordEntry{
 return {score:score(people,intact,seconds),people,intact,seconds,seed,route:routeName(choices)};
}
export function validCheckpointOrder(visited:number[],s:number){const next=checkpoints[visited.length];return next!==undefined&&s>=next;}
export function supplyPosition(i:number,seed:number){return supplies[i].s+patterns[seed%3].supplyShift;}
export function gateBypassOffset(s:number){return branchOffset(s,2390,2570,13);}
export const isFinish=(s:number)=>s>=FINISH;
export const distanceToFinish=remainingDistance;

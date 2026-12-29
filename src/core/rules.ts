export type Phase = 'garage'|'armed'|'driving'|'paused'|'results';
export type Route = 'undecided'|'rails'|'jump'|'bypass';
export class Run {
 phase: Phase = 'garage'; prior: Phase = 'armed'; seconds=180; hp=100; doors=true; struts=true; route:Route='undecided'; decision=false; window=0; decided=false; progress=0; result=''; recoverHold=0; boost=1; tick=0; hitAt=new Map<number,number>();
 start(){if(this.phase==='garage')this.phase='armed';}
 throttle(){if(this.phase==='armed')this.phase='driving';}
 pause(){if(this.phase==='armed'||this.phase==='driving'){this.prior=this.phase;this.phase='paused';}}
 resume(){if(this.phase==='paused')this.phase=this.prior;}
 choose(route:'rails'|'jump'){if(this.phase!=='driving'||!this.decision||this.decided)return false;this.route=route;this.decided=true;if(route==='rails')this.doors=false;else this.struts=false;return true;}
 advance(realDt:number,progress:number){
  if(this.phase!=='driving')return 0;
  this.progress=Math.max(this.progress,progress);this.tick++;
  if(progress>=310&&!this.decision){this.decision=true;this.window=1.5;}
  const scale=this.window>1e-8?0.4:1;this.window=Math.max(0,this.window-realDt);if(this.window<1e-8)this.window=0;
  if(this.decision&&!this.decided&&(this.window===0||progress>=350)){this.route='bypass';this.decided=true;}
  const dt=realDt*scale;this.seconds=Math.max(0,this.seconds-dt);this.checkEnd(progress);return dt;
 }
 checkEnd(progress=this.progress){if(this.hp<=0||this.seconds<=0){this.phase='results';this.result=this.hp<=0?'Vehicle disabled':'Ferry departed';}else if(progress>=620&&this.decided){this.phase='results';this.result='Opening checkpoint reached';}}
 hit(speed:number,id:number){if(this.phase!=='driving'||speed<4)return 0;const elapsed=180-this.seconds;if(elapsed-(this.hitAt.get(id)??-10)<0.75)return 0;this.hitAt.set(id,elapsed);const damage=Math.min(30,(speed-4)*1.7*(this.doors?1:1.25));this.hp=Math.max(0,this.hp-damage);this.checkEnd();return damage;}
 recover(){if(this.phase!=='driving')return false;this.seconds=Math.max(0,this.seconds-3);this.recoverHold=0;this.checkEnd();return true;}
}
export const roadX=(s:number)=> 22*(1-Math.cos(Math.max(0,s-50)/180));
export const roadY=(s:number)=>s<250?0:s<350?(s-250)*0.025:s<450?2.5:Math.max(0,2.5-(s-450)*0.018);
export const bypassOffset=(s:number)=>s<320||s>450?0:22*Math.sin(Math.PI*(s-320)/130)**2;
export const routeX=(s:number,bypass=false)=>roadX(s)+(bypass?bypassOffset(s):0);
export const heading=(s:number,bypass=false)=>-Math.atan2(routeX(s+0.2,bypass)-routeX(s-0.2,bypass),0.4);

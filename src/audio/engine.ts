import {gearFor} from '../vehicle/drivetrain';
export type SoundEffect='horn'|'impact'|'transform'|'skid'|'thunder'|'rescue'|'victory'|'failure'|'gear'|'scrape'|'collapse'|'countdown';
type Bus='engine'|'environment'|'effects'|'interface'|'dialogue';
export class Sound {
 muted=false;volume=.7;
 private ctx?:AudioContext;private master?:GainNode;private buses?:Record<Bus,GainNode>;
 private motor?:OscillatorNode;private harmonic?:OscillatorNode;private motorGain?:GainNode;private filter?:BiquadFilterNode;
 private wind?:GainNode;private rain?:GainNode;private noise?:AudioBuffer;
 private sources:AudioScheduledSourceNode[]=[];private gear=0;private lastActive=false;
 start(){
  try{
   if(!this.ctx){
    const ctx=this.ctx=new AudioContext(),master=this.master=ctx.createGain();
    const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-18;limiter.ratio.value=4;
    master.connect(limiter).connect(ctx.destination);
    this.buses=Object.fromEntries((['engine','environment','effects','interface','dialogue'] as Bus[]).map(k=>{
     const g=ctx.createGain();g.gain.value=1;g.connect(master);return [k,g];
    })) as Record<Bus,GainNode>;
    const b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),a=b.getChannelData(0);let n=912;
    for(let i=0;i<a.length;i++){n=(n*1664525+1013904223)>>>0;a[i]=n/2147483648-1;}this.noise=b;
    this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=260;
    this.motorGain=ctx.createGain();this.motorGain.gain.value=0;this.filter.connect(this.motorGain).connect(this.buses.engine);
    this.motor=ctx.createOscillator();this.motor.type='sawtooth';this.motor.connect(this.filter);this.motor.start();
    this.harmonic=ctx.createOscillator();this.harmonic.type='triangle';this.harmonic.connect(this.filter);this.harmonic.start();
    this.sources.push(this.motor,this.harmonic);
    this.wind=this.ambience(280);this.rain=this.ambience(1700);
   }
   void this.ctx.resume().catch(()=>{});this.applyVolume();
  }catch{/* Audio is optional when a browser disables Web Audio. */}
 }
 private ambience(hz:number){
  const c=this.ctx!,src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
  src.buffer=this.noise!;src.loop=true;f.type='lowpass';f.frequency.value=hz;g.gain.value=0;
  src.connect(f).connect(g).connect(this.buses!.environment);src.start();this.sources.push(src);return g;
 }
 applyVolume(){if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.muted?0:this.volume,this.ctx.currentTime,.08);}
 update(speed:number,active:boolean,throttle=0,storm=0,boost=false,loose=0){
  if(!this.ctx||!this.motor||!this.harmonic||!this.motorGain||!this.filter)return;
  const t=this.ctx.currentTime,v=Math.abs(speed),gear=gearFor(v);
  if(active&&this.lastActive&&gear>this.gear)this.effect('gear');this.gear=gear;this.lastActive=active;
  const rpm=30+v/[15,25,36,47,58,69,82][gear]*105+throttle*9;
  this.motor.frequency.setTargetAtTime(rpm,t,.09);this.harmonic.frequency.setTargetAtTime(rpm*2,t,.1);
  this.filter.frequency.setTargetAtTime(180+v*11+throttle*110,t,.12);
  this.motorGain.gain.setTargetAtTime(active?.018+throttle*.018:0,t,.12);
  this.wind?.gain.setTargetAtTime(active?Math.min(.08,v*.001+storm*.018):0,t,.3);
  this.rain?.gain.setTargetAtTime(active?storm*.045+Math.min(v/22,1)*loose*.1:0,t,.5);this.applyVolume();
 }
 effect(kind:SoundEffect){
  if(!this.ctx||!this.buses||!this.noise||this.muted)return;
  const c=this.ctx,t=c.currentTime;
  const tonal=['horn','rescue','victory','failure','gear','countdown'].includes(kind);
  const bus:Bus=kind==='rescue'?'dialogue':['victory','failure','countdown'].includes(kind)?'interface':kind==='thunder'?'environment':'effects';
  const gain=c.createGain();gain.connect(this.buses[bus]);
  const duration=kind==='horn'?2:kind==='thunder'?1.8:kind==='collapse'?.9:tonal?.25:.4;
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(kind==='skid'?.025:tonal?.07:.12,t+.025);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  let src:AudioScheduledSourceNode;let filter:BiquadFilterNode|undefined;
  if(tonal){
   const o=c.createOscillator();o.type='triangle';
   const hz={horn:109,rescue:740,victory:880,failure:160,gear:95,countdown:440} as Record<string,number>;
   o.frequency.setValueAtTime(hz[kind],t);o.frequency.exponentialRampToValueAtTime(hz[kind]*(kind==='failure'?.7:1.18),t+duration);
   o.connect(gain);src=o;
  }else{
   const o=c.createBufferSource();o.buffer=this.noise;filter=c.createBiquadFilter();filter.type='lowpass';
   filter.frequency.value=kind==='thunder'?95:kind==='impact'||kind==='collapse'?180:kind==='transform'?900:1600;
   o.connect(filter).connect(gain);src=o;
  }
  src.start(t);src.stop(t+duration);
  src.onended=()=>{src.disconnect();filter?.disconnect();gain.disconnect();};
 }
 dispose(){for(const s of this.sources){try{s.stop();}catch{}s.disconnect();}this.sources=[];void this.ctx?.close().catch(()=>{});}
}

// SI units. Grip-limited starts, then limited by available power at the wheels.
export function driveForce(v:number,sport:boolean){
 const speed=Math.max(0,v);
 const launch=sport?8.9:7.15;
 const power=sport?221:157; // wheel power per unit mass, W/kg
 return Math.min(launch,power/Math.max(1,speed));
}
export function resistance(v:number,grip:number){
 return v*(.0015+(1-grip)*.34)+v*Math.abs(v)*.00024+.15*Math.tanh(v*2);
}
export function gearFor(speed:number){
 return [15,25,36,47,58,69].filter(t=>Math.abs(speed)>t).length;
}

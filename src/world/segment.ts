import * as T from 'three';
import {routeX,roadY} from '../core/rules';

// A chord through the same stations as the deck. Local +Z points back.
export function roadSegment(s:number,length:number,bypass=false){
 const a=s-length/2,b=s+length/2;
 const from=new T.Vector3(routeX(a,bypass),roadY(a),-a);
 const to=new T.Vector3(routeX(b,bypass),roadY(b),-b);
 const axis=from.clone().sub(to);
 const yaw=Math.atan2(axis.x,axis.z);
 const pitch=-Math.atan2(axis.y,Math.hypot(axis.x,axis.z));
 return {length:axis.length(),center:from.lerp(to,.5),rotation:new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'))};
}

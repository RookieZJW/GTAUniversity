import * as T from 'three'
import {bridgePitch} from './nav.js'
import {V,object} from './world.js'
export function bicycle(scene){
 const frame=new T.Group()
 scene.add(frame)
 const steel=0x314044,yellow=0xe48c20,silver=0xacbabc
 function stick(p,a,b,w,c=steel){
  let from=V(...a),to=V(...b),mid=from.clone().lerp(to,.5)
  let m=object(p,new T.CylinderGeometry(w,w,from.distanceTo(to),7),c,mid.x,mid.y,mid.z)
  m.quaternion.setFromUnitVectors(V(0,1,0),to.sub(from).normalize());return m
 }
 let wheels=[]
 for(let z of [-.49,.62]){
  let wheel=new T.Group();wheel.position.set(0,.34,z);frame.add(wheel);wheels.push(wheel)
  for(let [r,d,c] of [[.316,.031,0x1d2023],[.285,.013,silver]])object(wheel,new T.TorusGeometry(r,d,6,32),c,0,0,0).rotation.y=Math.PI/2
  for(let k=0;k<8;k++){
   let y=.28*Math.cos(k*.393),u=.28*Math.sin(k*.393)
   stick(wheel,[0,y,u],[0,-y,-u],.0048,silver)
  }
  for(let j of [-1,1]){
   stick(frame,[j*.055,.34,z],[j*.028,z>0?.79:.75,z>0?.46:-.03],.019,yellow)
   if(z<0)stick(frame,[j*.055,.34,z],[j*.04,.35,.1],.02,yellow)
  }
 }
 stick(frame,[0,.35,.1],[0,.93,-.05],.032)
 stick(frame,[0,.35,.1],[0,.79,.46],.04,yellow)
 stick(frame,[0,.66,.02],[0,.79,.46],.028,yellow)
 stick(frame,[0,.79,.46],[0,1.12,.39],.022)
 stick(frame,[-.33,1.12,.39],[.33,1.12,.39],.018)
 object(frame,new T.SphereGeometry(1,12,6),steel,0,.93,-.03).scale.set(.121,.047,.175)
 const crank=new T.Group();frame.add(crank);crank.position.set(0,.35,.1)
 for(let j of [-1,1]){
  stick(crank,[.08*j,0,0],[.08*j,.15*j,0],.015,steel)
  stick(crank,[.08*j,.15*j,0],[.19*j,.15*j,0],.023,0xe1b56e)
 }
 frame.visible=false
 return (on,p,y,t)=>{
  frame.visible=on;if(!on)return
  frame.position.set(p.x,y,p.z);frame.rotation.set(bridgePitch(p.x,p.z,p.angle),p.angle,0,'YXZ')
  for(let w of wheels)w.rotation.x=t*2.5
  crank.rotation.x=t
 }
}

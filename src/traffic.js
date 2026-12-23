import * as T from 'three'
import {pool} from './world.js'

// Simplified vehicles are only scenery. They stay on the four perimeter streets.
export function avenueTraffic(world,data){
 const body=pool(world,new T.BoxGeometry(),new T.MeshLambertMaterial(),860,true)
 const wheels=pool(world,new T.CylinderGeometry(.34,.34,.24,10),new T.MeshLambertMaterial({color:0x20242c}),370)
 const lights=pool(world,new T.BoxGeometry(),new T.MeshBasicMaterial(),370)
 const colors=[0xb5b8b8,0x9e372e,0x2e5a6d,0xe8e7df,0x374352,0x2d5550,0xd5ac6b]
 return (t,q)=>{
  for(let p of [body,wheels,lights])p.count=0
  data.avenues.forEach(([,X,Z,w,d],j)=>{
   let east=w>d
   for(let lane=0;lane<4;lane++){
    let sign=lane<2?-1:1,a=east?sign*Math.PI/2:(sign===1?0:Math.PI),s=Math.sin(a),c=Math.cos(a)
    let L=Math.max(w,d)-72
    for(let k=0;k<5;k++){
     let m=((t*(10+(lane%2)*4)+k*L/5+j*41+lane*137)%L-L/2)*sign
     let x=X+(east?m:-sign*(3.65+4* (lane%2))),z=Z+(east?sign*(3.65+4*(lane%2)):m)
     let bus=lane%2&&k===2,col=bus?0x268e8d:colors[(k+lane*4+j)%7]
     const put=(p,i,y,l,u,v,r,color)=>p.put(x+i*c+l*s,y,z+l*c-i*s,u,v,r,color,a,0,p===wheels?Math.PI/2:0)
     let size=bus?10:4.56
     put(body,0,.78,0,bus?2.4:1.94,.8,size,col)
     put(body,0,bus?1.88:1.34,-.13,bus?2.33:1.7,bus?1.48:.53,bus?9.71:2.55,0x2a414d)
     put(body,0,bus?2.7:1.62,-.13,bus?2.38:1.71,.16,bus?9.79:2.52,col)
     for(let side of [-1,1]){
      for(let dir of [-1,1]){
       put(wheels,side*(bus?1.13:.87),.397,dir*size*.327,1,1,1,null)
       put(lights,side*.7,.84,dir*size*.502,.41,.17,.06,dir>0?0xffefd2:0xf04939)
      }
     }
    }
   }
  })
  lights.material.color.setScalar(.5+q*1.8)
  for(let p of [body,wheels,lights]){
   p.instanceMatrix.needsUpdate=true
   if(p.instanceColor)p.instanceColor.needsUpdate=true
  }
 }
}

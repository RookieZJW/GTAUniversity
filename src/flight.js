import * as T from 'three'
import {V,object,clamp,board} from './world.js'
import {height} from './nav.js'
const {PI,hypot,max,min,abs,sin,cos,exp}=Math

export function rotorcraft(world,nav,data){
 const craft=new T.Group();world.add(craft);craft.visible=false
 const paint=new T.MeshPhongMaterial({color:0xf6a229,shininess:58,specular:0x887348})
 const w=0xfff2d1,teal=0x0b4855,steel=0x2d414c,carbon=0x16202b
 const glass=new T.MeshPhongMaterial({color:0x193f58,specular:0x88c7da,shininess:24,emissive:0x081725})
 const oval=(x,y,z,a,b,c,m)=>{let o=object(craft,new T.SphereGeometry(1,32,20),m,x,y,z);o.scale.set(a,b,c);return o}
 function line(p,start,end,r,R,m){
  const a=V(...start),b=V(...end),mid=a.clone().lerp(b,.5)
  const obj=object(p,new T.CylinderGeometry(R,r,a.distanceTo(b),14),m,mid.x,mid.y,mid.z)
  obj.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize());return obj
 }
 function plate(p,x,y,z,a,b,c,m){return object(p,new T.BoxGeometry(a,b,c),m,x,y,z)}
 oval(0,1.47,-.24,1.15,1.15,2.38,paint)
 oval(0,1.83,-1.12,1.13,.96,1.57,glass)
 oval(0,.92,-.38,1.07,.56,2.04,teal)
 oval(0,2.4,.48,.79,.52,1.36,teal)
 oval(0,1.58,1.23,.8,.84,1.21,paint)
 line(craft,[0,1.85,1.4],[0,2.31,7.44],.52,.126,paint)
 line(craft,[0,2.16,5.6],[0,2.22,6.49],.25,.19,teal)
 line(craft,[0,2.25,6.65],[0,2.29,7.01],.18,.16,w)
 plate(craft,0,2.77,7,.135,2.26,.68,teal).rotation.x=.4
 plate(craft,0,2.22,5.97,2.05,.094,.56,teal)
 for(let s of [-1,1]){
  oval(s*.99,1.85,.2,.195,.58,.88,glass)
  oval(s*.56,2.39,.71,.348,.34,.99,paint)
  line(craft,[s*.61,2.43,1.18],[s*.61,2.54,1.98],.25,.17,steel)
  line(craft,[s*.61,2.54,1.98],[s*.61,2.55,2.02],.14,.14,carbon)
  line(craft,[s*1.17,1.29,-.34],[s*.95,2.47,-.43],.046,.044,w)
  line(craft,[s*.94,1.05,-1.6],[s*.83,2.5,-1.4],.045,.052,teal)
  for(let z of [-1.1,.84])line(craft,[s*.75,1,z],[s*1.18,.17,z+.23],.068,.066,steel)
  line(craft,[s*1.18,.16,-1.67],[s*1.18,.16,1.98],.082,.082,steel)
  line(craft,[s*1.18,.16,-1.67],[s*1.18,.39,-2.09],.083,.065,steel)
  plate(craft,s*.959,2.3,5.97,.14,.32,.56,paint)
  plate(craft,s*1.16,1.13,-.16,.028,.076,1.19,w)
  board(craft,s*.215,2.12,4.97,1.38,.24,(ctx,W,H)=>{
   ctx.fillStyle='#f4a52b';ctx.fillRect(0,0,W,H);ctx.fillStyle='#132937';ctx.font='bold 108px Arial';ctx.textAlign='center';ctx.fillText('Q I  •  0 7',512,117)
  },s*PI/2)
 }
 line(craft,[0,1.55,-2.68],[0,2.78,-1.29],.045,.046,teal)
 line(craft,[0,2.47,0],[0,3.48,0],.15,.11,steel)
 let head=new T.Group();craft.add(head);head.position.y=3.41
 let tail=new T.Group();craft.add(tail);tail.position.set(.21,2.84,7.12)
 for(let i=0;i<4;i++){
  let blade=new T.Group();blade.rotation.y=i*PI/2;head.add(blade)
  plate(blade,2.62,0,0,5.28,.055,.23,steel)
  plate(blade,5.21,.014,0,.17,.065,.23,paint)
  plate(blade,.44,.015,0,.88,.1,.16,0x768089)
  let fin=new T.Group();tail.add(fin);fin.rotation.x=PI*i/2
  plate(fin,0,.42,0,.079,.86,.13,carbon);plate(fin,0,.81,0,.08,.1,.13,w)
 }
 for(let j=0;j<4;j++){
  let disk=object(head,new T.RingGeometry(.45+j*1.18,1.62+j*1.18,64),new T.MeshBasicMaterial({color:0x38505e,side:T.DoubleSide,opacity:.058,transparent:true,depthWrite:false}),0,0,0,false)
  disk.rotation.x=PI/2
 }
 const blink=oval(0,3.82,7.38,.107,.107,.107,new T.MeshBasicMaterial({color:0xff422e}))
 const f={on:false,x:0,z:0,y:0,yaw:0,angle:.39,zoom:19.5,spin:0,vel:V(),turn:0,orbit:0,drop:null}
 function start(g){
  Object.assign(f,{on:true,x:g.x,z:g.z,y:base(g.x,g.z)+3,yaw:g.yaw,angle:.39,turn:0,orbit:.29,alt:57,drop:null})
  f.vel.set(0,0,0);craft.visible=true
 }
 function base(x,z){
  let h=height(x,z)+.13
  if(abs(x)<63&&abs(z)<41)h=44
  if(Math.hypot(x-183,z-248)<34)h=22
  if(abs(x)<47&&abs(z-415.5)<14)h=16
  if(abs(abs(x)-53)<12&&abs(z-248)<35)h=21
  if(x>163&&x<202&&abs(z+41)<12)h=16
  for(const [a,b,w,d,H] of data.solids)
   if(abs(a-x)<w/2+9&&abs(b-z)<d/2+9&&H>3)h=max(h,H+5)
  return h
 }
 function landing(){
  if(f.drop)return true
  for(let i=0;i<=80;i+=2)for(let j=0;j<32;j++){
   let x=f.x+cos(j*PI/16)*i,z=f.z+sin(j*PI/16)*i
   if(base(x,z)<9&&!nav.blocked(x,z,1.38)&&!data.trees.some(([a,b])=>hypot(a-x,b-z)<4.8)){
    f.drop={x,z};return true
   }
  }
  return false
 }
 function end(){craft.visible=false;f.on=false;f.drop=null}
 function update(dt,keys,t,land){
  const axis=(a,b)=>Number(!!keys[a])-Number(!!keys[b])
  let turn=axis('KeyA','KeyD')+axis('ArrowLeft','ArrowRight'),forward=axis('KeyW','KeyS'),side=axis('KeyE','KeyQ')
  let speed=keys.ShiftLeft||keys.ShiftRight?65:39
  const blend=1-exp(-dt*3.1)
  f.turn+=(turn-f.turn)*blend
  if(!f.drop)f.yaw+=f.turn*dt*1.59
  if(forward&&!f.orbitHeld)f.orbit*=exp(-3.7*dt)
  let dx=-sin(f.yaw)*forward+cos(f.yaw)*side,dz=-cos(f.yaw)*forward-sin(f.yaw)*side
  let k=speed/max(1,hypot(dx,dz))
  let x=f.x,z=f.z
  if(f.drop){
   f.x+=(f.drop.x-f.x)*(1-exp(-6*dt));f.z+=(f.drop.z-f.z)*(1-exp(-6*dt))
   f.alt=height(f.drop.x,f.drop.z)
   f.vel.set(0,0,0)
  }else{
   f.alt=clamp(f.alt+axis('Space','KeyX')*26*dt,12,270)
   f.vel.x+=(k*dx-f.vel.x)*blend;f.vel.z+=(k*dz-f.vel.z)*blend
   f.x=clamp(f.x+f.vel.x*dt,-485,496);f.z=clamp(f.z+f.vel.z*dt,-370,499)
  }
  const floor=base(f.x,f.z),ahead=base(f.x+f.vel.x*.46,f.z+f.vel.z*.46)
  let goal=f.drop?f.alt:max(f.alt,floor+4,ahead+6)
  let climb=dt*(f.drop?max(17,f.y*1.37):34)
  f.y+=clamp(goal-f.y,-climb,climb)
  if(!f.drop)f.y=max(f.y,floor+1.55)
  if(f.drop&&abs(f.y-goal)<.2&&hypot(f.x-f.drop.x,f.z-f.drop.z)<.25){
   let p=f.drop;end();land(p.x,p.z,f.yaw);return
  }
  f.spin+=dt*33;head.rotation.y=f.spin;tail.rotation.x=f.spin*1.83
  blink.visible=t%1.35<.26
  craft.position.set(f.x,f.y+.095*sin(t*2.55),f.z)
  craft.rotation.set(.0035*(f.vel.z*cos(f.yaw)+f.vel.x*sin(f.yaw)),f.yaw,.24*f.turn-side*.13,'YXZ')
  f.speed=dt?hypot(f.x-x,f.z-z)/dt:0
 }
 function camera(cam){
  let a=f.yaw+f.orbit,d=f.zoom
  cam.position.set(f.x+sin(a)*cos(f.angle)*d,f.y+2.6+sin(f.angle)*d,f.z+cos(a)*cos(f.angle)*d)
  cam.position.y=max(cam.position.y,base(cam.position.x,cam.position.z)+2)
  cam.lookAt(f.x-sin(a)*2.9,f.y+.94,f.z-cos(a)*2.9);cam.updateMatrixWorld()
 }
 return {f,start,end,landing,camera,update}
}

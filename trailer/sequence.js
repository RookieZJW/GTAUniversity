// GTA校园版 · 30 s. This entry is rendered offline and never runs in the game.
import * as T from 'three'
import {V,createWorld,clamp,sheet} from '../src/world.js'
import {rotorcraft} from '../src/flight.js'
import {gestureAt} from '../src/gesture.js'
import {people} from '../src/people.js'
import {bicycle} from '../src/bike.js'
import {arcade} from '../src/arcade.js'
import {navigation,height} from '../src/nav.js'
import {composite} from './titles.js'
const {PI,cos,sin,exp,atan2,abs,max,min,hypot}=Math
const mix=(a,b,t)=>a+(b-a)*t
const ramp=(t,a,b)=>clamp((t-a)/(b-a),0,1)
const smooth=(t,a,b)=>{const u=ramp(t,a,b);return u*u*(3-2*u)}
let seed=49695
const random=()=>((seed=seed*16807%2147483647)/2147483647)
Math.random=random
async function film(){
 const blob=new Blob([Uint8Array.from(atob(window.site64),c=>c.charCodeAt(0))])
 const data=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).json()
 const nav=navigation(data)
 const {world,cam,renderer,light,shadeMat,structures,scars}=createWorld(data)
 const human=people(world,shadeMat),ride=bicycle(world),heli=rotorcraft(world,nav,data),air=heli.f
 const targetCam=new T.PerspectiveCamera(60,1,.1,220)
 const player={x:-9,z:452,skin:6,angle:0}
 const dt=1/24,px=player.x,pz=player.z
 const effectIndex=world.children.length
 const fx=arcade(world,targetCam,structures,scars,[],()=>{})
 const key=new T.DirectionalLight(0xffefd0,0),rim=new T.DirectionalLight(0xffb35c,0)
 world.add(key,rim);key.position.set(4,4,6);rim.position.set(-3,3,-5)
 const effects=world.children[effectIndex],bursts=[],trail=[]
 const tex=sheet(128,128,(c,w,h)=>{
  const g=c.createRadialGradient(64,64,0,64,64,63)
  for(const [at,a] of [[0,1],[.26,.95],[.55,.67],[.77,.22],[1,0]])g.addColorStop(at,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 function puff(b,x,y,z,fire){
  const m=new T.SpriteMaterial({map:tex,depthWrite:false,transparent:true,blending:fire?T.AdditiveBlending:T.NormalBlending})
  const o=new T.Sprite(m)
  o.renderOrder=fire?6:4;world.add(o)
  const a=random()*2*PI,el=random()*2-1,k=Math.sqrt(1-el*el),r=(.16+.84*random())*(fire?6.1:8.6)
  b.cloud.push({o,fire,p:V(x,y,z),v:V(cos(a)*k*r,el*r,sin(a)*k*r),life:fire?.4+.5*random():1.4+1.6*random(),size:fire?2.2+random()*4.8:3.5+random()*6.7})
 }
 function impact(t,p){
  const b={t,p:p.clone(),cloud:[]};bursts.push(b)
  for(let i=0;i<52;i++)puff(b,p.x,p.y,p.z+.85,i<29)
  console.log('impact',t.toFixed(3))
 }
 function particles(t){
  // Follow the rendered projectile with a short, dissipating trail.
  const charge=effects.children.find(m=>m.isGroup)
  if(charge&&t<22.5){
   for(let j=0;j<3;j++){
    const glow=j===0
    const o=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,transparent:true,color:glow?0xff982e:0xf8d9bf,blending:glow?T.AdditiveBlending:T.NormalBlending}))
    o.position.copy(charge.position)
    if(!glow)o.position.addScaledVector(charge.getWorldDirection(V()),-.72*j)
    world.add(o);trail.push({o,t,glow})
   }
  }
  for(const a of trail){
   const u=(t-a.t)/(a.glow?.105:.69)
   a.o.visible=u<1
   if(u>=1)continue
   a.o.scale.setScalar(a.glow?1.4:.38+1.57*u)
   a.o.position.y+=u*.025
   a.o.material.opacity=(a.glow?.94:.56)*(1-u)**1.4
  }
  let shake=0
  for(const b of bursts){
   const secs=t-b.t
   shake+=exp(-secs*6)
   for(const v of b.cloud){
    const u=secs/v.life,{o,fire}=v
    o.visible=u<1
    if(!o.visible)continue
    o.position.copy(v.p).addScaledVector(v.v,1-exp(-u*4))
    o.position.y+=secs*(fire?2.2:4.3)
    o.position.x-=secs*1.65
    o.scale.setScalar(v.size*(fire?.32+1.1*sin(PI*u*.89):.28+u))
    o.material.color.set(fire?0xff9e34:0x4b3950).lerp(new T.Color(fire?0xe81902:0x908494),min(u*1.8,1))
    o.material.opacity=fire?.46*(1-u**1.6):.54*smooth(u,0,.14)*(1-smooth(u,.26,1))
   }
  }
  return shake
 }
 function lens(eye,at,fov,roll=0,near=.16){
  cam.position.copy(eye);cam.near=near;cam.fov=fov;cam.lookAt(at)
  cam.rotateZ(roll);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 const targets=[[-.8,12.3,420],[8,12.6,420],[-9.5,12.6,420],[0,12.4,420]]
 const shotFrames=[416,440,464,490]
 let previous=-1
 function frame(i,render=true){
  const t=i*dt
  human.reset()
  let mx=0,mz=0,high=false,view=false,sky=1,flash=0
  key.intensity=0;rim.intensity=0
  let fog=0
  const clock=480+t*.5
  if(t<4){
   const u=t/4,a=.407-.188*u,d=1340-320*u
   lens(V(d*.78*sin(a),d*.67,d*.78*cos(a)+54),V(0,0,77-28*u),37.8+.9*u,-.012*(1-u),50)
   high=view=true;fog=.00022
  }else if(t<10.5){
   if(!air.on){
    heli.start({x:-19,z:284,yaw:-.094})
    air.alt=64;air.y=64;air.vel.set(3.65,0,-38.83)
   }
   const u=(t-4)/4,v=(t-8)/2.5
   const bend=t>8.6&&t<9.02
   heli.update(dt,{KeyW:true,KeyD:bend},t,()=>{})
   mx=air.x;mz=air.z;high=true;fog=.00132;sky=2
   const p=V(mx,air.y+1.92,mz+1.12)
   if(t<8){
    const a=2.36-u*1.73,d=16.3+2.1*cos(u*PI)
    const eye=p.clone().add(V(d*sin(a),2.15+6.8*u,d*cos(a)))
    lens(eye,p.clone().add(V(-.21,0,-.72)),43,-.064*sin(u*PI))
   }else{
    const a=air.yaw-.57+.72*v,d=20.6+4*v
    const eye=p.clone().add(V(d*sin(a),8.8+4*v,d*cos(a)))
    lens(eye,p.clone().add(V(0,-2.85,-4.6)),46.5,.053-.127*smooth(v,.25,.66))
   }
   key.intensity=.65
  }else if(t<16.5){
   if(air.on)heli.end()
   const side=t<14.5,u=side?(t-10.5)/4:(t-14.5)/2
   mx=side?2.36:1.47;mz=side?78+39*u:388+17*u
   const y=height(mx,mz),step=(t-10.5)*11.35
   const p={x:mx,z:mz,angle:0}
   ride(true,p,y,step)
   human.paint(0,mx,y,mz,p.angle,step,.88,'学生',true,false,0,0,true,0,6,t)
   sky=side?1:2;key.intensity=.55;rim.intensity=side?.12:.61
   if(side){
    const a=1.49-1.03*smooth(u,-.08,1.17),d=4.25+.93*u
    lens(V(mx+sin(a)*d,y+.71+1.12*u,mz+cos(a)*d),V(mx,y+1.12,mz+.33),40,-.036+.057*u)
   }else{
    lens(V(mx-1.9+.8*u,1.13+1.56*u,mz-4.8-1.25*u),V(mx,2.44+.54*u,mz+2.43),56.8,-.016*(1-u))
   }
  }else{
   ride(false,player,0,0);mx=px;mz=pz
   const ground=height(px,pz)
   sky=4;key.intensity=1.32;rim.intensity=1.48
   let j=0
   for(let k=1;k<shotFrames.length;k++)if(i>=shotFrames[k]-9)j=k
   const slot=targets[j],dest=V(...slot)
   targetCam.position.set(px+.22,ground+1.89,pz+1)
   targetCam.lookAt(dest);targetCam.updateMatrixWorld()
   if(!fx.gun&&t<22.5)fx.equip(2)
   if(shotFrames.includes(i)){fx.hold(true);fx.hold(false)}
   if(t>=22.5&&fx.gun)fx.equip(0)
   const n=scars.filter(s=>s.w>0).length
   fx.update(dt,player,ground,0,true)
   if(scars[n]?.w>0)impact(t,new T.Vector3().copy(scars[n]))
   const shake=particles(t)
   flash=shake
   if(t<22.5){
    human.paint(0,px,ground,pz,fx.bearing,0,0,'学生',true,false,0,0,false,0,6,t,true)
    let eye,at,fov
    if(t<18.5){
     const u=(t-16.5)/2
     eye=V(px+1.6-.99*u,1.26+.85*u,pz+5.75-1.18*u)
     at=V(-1,8.67+.58*u,421);fov=45.8+3.6*u
    }else if(t<20.5){
     const u=(t-18.5)/2
     eye=V(10-4*u,6+1.64*u,444-4.6*u)
     at=V(3.6-6*u,11.5,416);fov=54
    }else{
     const u=(t-20.5)/2
     eye=V(px+1.88+.05*u,1.31+.67*u,pz+5.4+1.76*u)
     at=V(-.75,8.78,418);fov=54
    }
    eye.add(V(.13*sin(i*11.77),.23*cos(i*4.78),.16*sin(i*2.1)).multiplyScalar(shake))
    lens(eye,at,fov,.019*shake*cos(i*15.7))
   }else{
    const u=t-22.5,pose=gestureAt(max(0,u-.62)),turn=smooth(u,0,.62)
    const finish=smooth(u,4.96,6.2)
    // Keep the laughing face in view during both backward arcs.
    pose.flex*=pose.flex<0?.61:.88
    const face=2.91*(1-turn)+.042*turn
    human.paint(0,px,ground,pz,face,0,0,'学生',true,false,0,0,false,0,6,t,false,0,pose)
    const a=.41-.79*smooth(u,0,5.65)+.19*finish
    const d=5.7-2.03*smooth(u,0,2.12)+.52*smooth(u,2.49,3.43)-.86*smooth(u,3.6,4.59)+1.7*finish
    const h=1.14+.62*smooth(u,1.4,2.31)-.78*smooth(u,2.58,3.5)+.79*smooth(u,3.68,4.73)-.68*finish
    const eye=V(px+sin(a)*d,h,pz+cos(a)*d)
    const at=V(px+1.37*finish,1.23-.26*abs(pose.flex)+.06*finish,pz+.04)
    key.intensity=1.85
    lens(eye,at,39+.9*sin(u*.8)+2.1*finish,.021*sin(u*1.26)*(1-finish))
   }
  }
  if(!render)return
  human.finish()
  light(t,clock,mx,mz,high,sky,view)
  if(fog)world.fog.density=fog
  renderer.render(world,cam)
  return composite(renderer.domElement,t,flash,bursts,cam)
 }
 window.take=(i)=>{
  if(i<=previous)throw Error('Frames must increase')
  for(let k=previous+1;k<i;k++)frame(k,false)
  previous=i
  return frame(i)
 }
}
film().catch(e=>{console.error(e.stack);window.filmError=e.message})


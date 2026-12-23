import * as T from 'three'
import {inOpening} from './damage.js'
import {V,object,box,pool,clamp} from './world.js'
import {height} from './nav.js'
const {sin,cos,PI,hypot,min,max,abs,random}=Math

// Self-contained fantasy effects. None of this state is stored in the life simulation.
export function arcade(world,cam,structures,scars,actors,tone){
 const fx=new T.Group(),tool=new T.Group()
 world.add(fx,tool)
 let charges=[],dust=[],blasts=[],cool=0,index=0,active=0,held=false,shake=0
 const ray=new T.Raycaster(),center=new T.Vector2(0,0)
 let pending=false,bearing=0
 function hold(down){
  // Keep a short click even if pointerup arrives before the next animation frame.
  if(active&&down&&!held)pending=true
  held=down
 }
 function cancel(){pending=held=false}
 const gun=new T.Group(),rocket=new T.Group()
 tool.add(gun,rocket)
 const ink=0x132e40,silver=0xccdee1,cyan=0x53eeff,saffron=0xf79e27
 function axis(p,z,l,r,m){let o=object(p,new T.CylinderGeometry(r,r,l,12),m,0,0,z);o.rotation.x=PI/2}
 const strip=new T.MeshBasicMaterial({color:cyan}),amber=new T.MeshBasicMaterial({color:saffron})
 box(gun,0,0,.026,.167,.185,.612,ink)
 box(gun,0,.047,.16,.181,.137,.344,silver)
 box(gun,0,-.133,-.086,.073,.184,.114,ink).rotation.x=.24
 box(gun,0,.136,.048,.093,.067,.173,strip)
 axis(gun,.432,.212,.074,ink);axis(gun,.528,.058,.083,strip)
 for(let j=0;j<3;j++)box(gun,0,.034,-.18+.054*j,.18,.16,.02,strip)
 axis(rocket,0,1.175,.163,ink)
 for(let i of [-1,1]){
  axis(rocket,.53*i,.113,.207,saffron)
  axis(rocket,.433*i,.028,.19,amber)
  box(rocket,i*.138,.108,.02,.08,.081,.59,silver)
 }
 box(rocket,0,.209,-.08,.093,.128,.19,amber)
 box(rocket,0,-.201,.034,.072,.189,.123,ink)
 axis(rocket,.635,.18,.107,amber)
 const particles=pool(fx,new T.BoxGeometry(),new T.MeshLambertMaterial(),1200)
 const embers=pool(fx,new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),1600)
 const blastLight=new T.PointLight(0xff983f,0,20);fx.add(blastLight)
 const ring=new T.TorusGeometry(1,.016,6,48)
 const cursor=V(),target=V()
 function equip(n){active=n;cancel();tool.visible=!!n;gun.visible=n===1;rocket.visible=n===2;cool=0}
 function burst(p,big,actor){
  shake=big?.18:.028
  if(big){
   const surface=structures.some(s=>s.name===actor)
   if(surface&&p.y>.52){
    scars[index++%scars.length].set(p.x,p.y,p.z,5.8)
   }
   blastLight.position.copy(p);blastLight.intensity=380
   for(let i=0;i<2;i++){
    const o=object(fx,ring,new T.MeshBasicMaterial({color:i?0xffb43e:0xffedd2,transparent:true,depthWrite:false}),p.x,p.y+.35,p.z,false)
    o.rotation.x=i?PI/2:PI*.21;blasts.push({o,age:0})
   }
  }
  tone(big?71:198,big?.54:.1,big?.12:.038)
  for(let i=0;i<(big?134:14);i++){
   let a=random()*PI*2,s=random()*(big?13:3),v=V(cos(a)*s,random()*(big?14:4),sin(a)*s)
   let tile=big&&i%3===0
   dust.push({p:p.clone(),v,life:.31+random()*(big?1.27:.25),size:(.26+random())*(tile?.46:big?.326:.087),tile,color:tile?[0x929993,0xe7dfcd,0x4b6166][i%5%3]:big?(i%2?0xff762e:0xffde76):cyan})
  }
  for(let n of actors){
   if(n.air)continue
   const r=hypot(n.x-p.x,n.z-p.z,height(n.x,n.z)+1-p.y)
   if(actor===n||big&&r<8.3){
    let a=r<.55?cam.rotation.y:Math.atan2(n.x-p.x,n.z-p.z)
    n.air={elapsed:0,dx:sin(a)*(big?6:2.7),dz:cos(a)*(big?6:2.7),lift:big?5:2.3}
   }
  }
 }
 // Only trace detailed campus geometry when firing. The HUD and this ray use
 // exactly the same point. The direction is captured before the projectile travels.
 function hitPoint(){
  ray.far=190
  const result=ray.intersectObjects(structures,false).find(q=>!inOpening(q,scars))
  let p=result?.point.clone()||ray.ray.at(190,V()),who=result?.object.name
  let best=ray.ray.origin.distanceTo(p)
  for(const a of actors){
   if(a.air)continue
   let pos=V(a.x,height(a.x,a.z)+1,a.z),l=pos.clone().sub(ray.ray.origin).dot(ray.ray.direction)
   if(l>1&&l<=best&&ray.ray.distanceToPoint(pos)<.74+min(.69,l*.012)){
    best=l;who=a;p=ray.ray.at(l,V())
   }
  }
  return {p,who}
 }
 function fire(p,who){
  const big=active===2
  cool=big?.84:.151
  const origin=tool.localToWorld(V(0,0,big?.72:.56)),d=origin.distanceTo(p)
  const mesh=new T.Group();fx.add(mesh)
  if(big){
   axis(mesh,0,.76,.13,amber);axis(mesh,-.47,.38,.061,strip)
  }else axis(mesh,0,min(2.8,d*.9),.043,strip)
  mesh.position.copy(origin);mesh.lookAt(p)
  charges.push({mesh,origin,p,who,big,age:0,duration:max(.065,d/(big?51:151))})
  tone(big?115:579,.153,.039)
 }
 function update(dt,g,ground,jump,visible){
  // Apply camera shake before unprojecting so the ray matches the rendered frame.
  if(shake>.001){
   cam.position.y+=sin(shake*177)*shake;shake*=expFall(dt,10)
   cam.updateMatrixWorld()
  }
  const weapon=active&&visible
  tool.visible=!!weapon
  if(weapon){
   let y=[1.25,.83,1.13,1.31,1.31,1.31,1.29][g.skin]
   const side=-[.245,.36,.68,.55,.59,.40,.518][g.skin]
   cool-=dt
   const shoot=(pending||held)&&cool<=0
   ray.setFromCamera(center,cam)
   pending=false
   const hit=shoot?hitPoint():null
   if(hit)target.copy(hit.p)
   else ray.ray.at(50,target)
   // Movement remains camera-relative. The avatar and launcher can turn in place.
   const angle=Math.atan2(ray.ray.direction.x,ray.ray.direction.z)
   bearing=angle
   const reach=g.skin===6?.63:.42
   tool.position.set(g.x+cos(angle)*side+sin(angle)*reach,ground+jump+y,g.z-sin(angle)*side+cos(angle)*reach)
   tool.lookAt(target)
   tool.translateZ(-.072*clamp(cool*10,0,1))
   tool.updateMatrixWorld()
   if(hit)fire(hit.p,hit.who)
  }
  for(let n of actors)if(n.air){n.air.elapsed+=dt;if(n.air.elapsed>=1.36)n.air=null}
  blastLight.intensity*=expFall(dt,6)
  particles.count=0;embers.count=0
  for(let j=charges.length-1;j>=0;j--){
   let a=charges[j]
   a.age+=dt;let u=min(1,a.age/a.duration)
   a.mesh.position.lerpVectors(a.origin,a.p,u)
   if(a.big)for(let k=0;k<8;k++){
    let v=cursor.lerpVectors(a.origin,a.p,max(0,u-.004*k))
    embers.put(v.x,v.y,v.z,.112,.112,.112,k%2?0xff9232:0xffdf5e)
   }
   if(u>=1){burst(a.p,a.big,a.who);clearCharge(a);charges.splice(j,1)}
  }
  for(let j=blasts.length-1;j>=0;j--){
   let f=blasts[j];f.age+=dt;f.o.scale.setScalar(.3+f.age*15);f.o.material.opacity=max(0,1-f.age*1.7)
   if(f.age>.6){fx.remove(f.o);f.o.material.dispose();blasts.splice(j,1)}
  }
  for(let j=dust.length-1;j>=0;j--){
   const a=dust[j];a.life-=dt
   if(a.life<=0){dust.splice(j,1);continue}
   a.v.y-=17*dt;a.p.addScaledVector(a.v,dt);let {x,y,z}=a.p
   let floor=height(x,z)
   if(y<floor){a.p.y=floor;a.v.y=abs(a.v.y)*.29}
   let s=a.size*min(1,a.life*2.6),buf=a.tile?particles:embers
   if(buf.count<buf.instanceMatrix.count)buf.put(x,y,z,s,s,s,a.color,s*16,a.life*4,a.life*6)
  }
  for(let pool of [particles,embers]){
   pool.instanceMatrix.needsUpdate=true;if(pool.instanceColor)pool.instanceColor.needsUpdate=true
  }
 }
 function clearCharge(a){fx.remove(a.mesh);a.mesh.children.forEach(o=>o.geometry.dispose())}
 function reset(){
  scars.forEach(v=>v.w=-1);actors.forEach(n=>n.air=null)
  charges.forEach(clearCharge);blasts.forEach(b=>{fx.remove(b.o);b.o.material.dispose()})
  charges=[];dust=[];blasts=[];shake=0;blastLight.intensity=0;particles.count=embers.count=0;cancel()
 }
 equip(0)
 return {equip,hold,cancel,update,reset,get gun(){return active},get bearing(){return bearing}}
}
const expFall=(dt,n)=>Math.exp(-dt*n)

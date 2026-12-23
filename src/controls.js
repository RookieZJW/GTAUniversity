const {sin,cos,hypot,min,max}=Math

// Mouse deltas already represent distance travelled, so do not scale by frame time.
export function turn(yaw,pitch,dx,dy,sensitivity=1,focused=false){
 const rate=.0029*sensitivity*(focused?.54:1)
 return {yaw:yaw-dx*rate,pitch:max(-1.27,min(1.20,pitch+dy*rate))}
}
export function moveVector(yaw,side,forward){
 const scale=hypot(side,forward)||1
 side/=scale;forward/=scale
 return {dx:cos(yaw)*side-sin(yaw)*forward,dz:-sin(yaw)*side-cos(yaw)*forward,side,forward}
}

// Rotate the boom about the upper body. The lens and movement share a yaw,
// even if a wall shortens the boom, the player strafes or the lens zooms in.
export function followCamera(cam,g,ground,jump,pitch,distance,armed,blocked,height){
 const a=pitch+.063,sy=sin(g.yaw),cy=cos(g.yaw),cp=cos(a),sp=sin(a)
 const y=ground+jump+(g.skin>=3&&g.skin<=5?2.16:g.skin===2?1.72:1.94)
 let side=armed?.91:0
 while(side>0&&blocked(g.x+cy*side,g.z-sy*side,.2,y))side=max(0,side-.13)
 const x=g.x+cy*side,z=g.z-sy*side
 let d=distance
 for(let k=.22;k<distance+.22;k+=.22){
  const r=min(k,distance),X=x+sy*r*cp,Z=z+cy*r*cp,Y=y+r*sp
  if(blocked(X,Z,.22,Y)||height(X,Z)>Y-.29){d=max(.24,r-.24);break}
 }
 cam.position.set(x+sy*d*cp,y+d*sp,z+cy*d*cp)
 cam.rotation.set(-a,g.yaw,0,'YXZ')
}

// Pointer lock is requested only from a player action. Menus and other modes
// cancel any outstanding request, including a late browser grant.
export function mouseLook(canvas,{active,rotate,button,cancel,pause,notify}){
 let state='off',request=0
 const locked=()=>document.pointerLockElement===canvas
 function stop(){
  ++request;state='off';cancel()
  if(locked())document.exitPointerLock()
 }
 function useRelative(){
  if(state!=='requesting'||!active()||locked())return
  state='relative'
  notify('鼠标未锁定，仍可转向。按 Esc 后继续游戏可重试')
 }
 function start(){
  if(!active()||state==='requesting'||state==='locked')return
  const id=++request
  state='requesting'
  const failed=()=>{if(id===request)useRelative()}
  if(!canvas.requestPointerLock)return failed()
  try{canvas.requestPointerLock()?.catch(failed)}
  catch{failed()}
 }
 document.addEventListener('pointerlockchange',()=>{
  if(locked()){
   if(!active()||state==='off'){document.exitPointerLock();return}
   state='locked'
  }else if(state==='locked'){
   stop()
   if(active())pause()
  }
 })
 document.addEventListener('pointerlockerror',useRelative)
 document.addEventListener('mousemove',e=>{
  if(!active()||!(locked()||state==='relative'&&e.target===canvas))return
  rotate(e.movementX,e.movementY)
 })
 // Separate mouse button events allow right-button focus and left-button
 // firing together. Pointerdown only reports the first of the two buttons.
 canvas.addEventListener('mousedown',e=>{
  if(!active())return
  e.preventDefault()
  if(state==='off'){start();return}
  button(e.button,true)
 })
 window.addEventListener('mouseup',e=>{
  if(active())button(e.button,false)
 })
 return {start,stop,get fallback(){return state==='relative'}}
}

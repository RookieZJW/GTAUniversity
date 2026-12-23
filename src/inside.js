import * as T from 'three'
import {board,clamp,pool} from './world.js'
import {people} from './people.js'
import {furnish,passable} from './furnish.js'
import {moveVector} from './controls.js'

// One furnished scene at a time. Interaction menus and walkthroughs share it.
export function interiors(shade,draw,campus,renderer){
 let active
 function make(type,entry){
  const plan=furnish(type),{W,D,H}=plan
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.045,160)
  scene.background=new T.Color(0xcad9e5)
  const sky=new T.HemisphereLight(0xfff4e7,0xd6c7ae,1.34)
  const sun=new T.DirectionalLight(0xffe2b5,3.68)
  sun.position.set(W*2,H*1.42,D*.61)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-D-5,right:D+5,top:H+6,bottom:-H-6,near:.5,far:84})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.017;sun.shadow.bias=-.00027
  scene.add(sun,sky)
  const lamps=[]
  for(let z of [-D*.57,0,D*.57])for(let x of [-.47*W,.47*W]){
   const bulb=new T.PointLight(0xffedd9,8,12,2)
   bulb.position.set(x,H-.74,z);scene.add(bulb);lamps.push(bulb)
  }
  const human=people(scene,shade)
  for(const [id,x,z,a,sit,role] of plan.visitors)human.paint(id,x,0,z,a,0,0,role,true,sit)
  human.finish()
  const resources=new Set(),geos=[new T.BoxGeometry(),new T.SphereGeometry(.56,12,8)]
  const surface=(id)=>{
   const m=new T.MeshStandardMaterial({roughness:[.77,.52,.36,.4,.92,.8][id],metalness:.05})
   if(id===3)return new T.MeshBasicMaterial({vertexColors:false,toneMapped:false})
   m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 pos;\n'+s.vertexShader.replace('#include <project_vertex>','pos=(instanceMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
    s.fragmentShader='varying vec3 pos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 st=pos.xz+pos.y*vec2(.23,1.);
     float n=fract(sin(dot(floor(st*410.),vec2(28.63,88.44)))*37861.61);
     diffuseColor.rgb*=.986+.028*n;
     #if FINISH == 1
      float g=st.y*162.+sin(st.x*3.+sin(st.y*6.))*1.27;
      float wood=sin(g)*.04+sin(g*.41)*.048+sin(g*.154)*.035;
      diffuseColor.rgb*=1.+wood*(1.-smoothstep(.002,.045,length(fwidth(st))));
     #endif
     #if FINISH == 2 || FINISH == 4
      vec2 uv=st/(FINISH==2?.82:.61);
      vec2 seams=abs(fract(uv+.5)-.5);
      vec2 line=1.-smoothstep(vec2(.001),fwidth(uv)+.003,seams);
      diffuseColor.rgb*=1.-.23*max(line.x,line.y)*(1.-smoothstep(.02,.16,length(fwidth(uv))));
     #endif
     float edge=min(${W.toFixed(2)}-abs(pos.x),${D.toFixed(2)}-abs(pos.z));
     float below=smoothstep(0.,1.18,pos.y);
     diffuseColor.rgb*=.69+.31*smoothstep(0.,.97,edge+below);
    `)
   }
   m.defines={FINISH:id}
   return m
  }
  for(let i=0;i<6;i++){
   const batch=plan.boxes.filter(b=>b[7]===i)
   if(!batch.length)continue
   const mesh=pool(scene,geos[Number(i===5)],surface(i),batch.length,i!==3)
   for(const [x,y,z,w,h,d,c] of batch)mesh.put(x,y,z,w,h,d,c)
  }
  if(type==='arena'){
   for(let side of [-1,1]){
    const ring=new T.Mesh(new T.TorusGeometry(.24,.021,10,44),new T.MeshStandardMaterial({color:0xd54816}))
    ring.rotation.x=Math.PI/2;ring.position.set(0,3.17,12.69*side);scene.add(ring)
    const net=new T.Mesh(new T.CylinderGeometry(.24,.16,.38,16,3,true),new T.MeshBasicMaterial({wireframe:true,color:0xf7f3e2}))
    net.position.set(0,2.97,12.69*side);scene.add(net)
   }
   for(let z of [-9,0,9]){
    const circle=new T.Mesh(new T.RingGeometry(1.76,1.84,64),new T.MeshBasicMaterial({color:0xfaf6da}))
    circle.position.set(0,.026,z);circle.rotation.x=-Math.PI/2;scene.add(circle)
   }
  }
  for(const [x,y,z,w,h,label,c,angle] of plan.panels){
   const panel=board(scene,x,y,z,w,h,(ctx,X,Y)=>{
    ctx.fillStyle='#'+c.toString(16).padStart(6,'0');ctx.fillRect(0,0,X,Y)
    ctx.fillStyle='#faf4dc';ctx.font='500 '+Math.min(Y*.5,X/(label.length*.93))+'px Microsoft YaHei'
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,X/2,Y*.5,X*.94)
   },angle)
   resources.add(panel.material.map)
  }
  // Capture the campus once from outside the entrance. The glazing reprojects
  // a distant view, so the window frames move independently of the skyline.
  const view=new T.WebGLRenderTarget(1440,644)
  resources.add(view)
  const lens=new T.PerspectiveCamera(64,1440/644,.18,1800)
  const facing=entry.yaw??Math.PI
  lens.position.set(entry.x,entry.id==='lib'?9:7,entry.id==='lib'?56:entry.z)
  lens.rotation.set(-.098,facing,0,'YXZ')
  const old=renderer.getRenderTarget()
  renderer.setRenderTarget(view);renderer.render(campus,lens);renderer.setRenderTarget(old)
  const brightness={value:1}
  for(const side of [-1,1]){
   const m=new T.ShaderMaterial({uniforms:{outdoor:{value:view.texture},brightness},side:T.DoubleSide,
    vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`uniform sampler2D outdoor;uniform float brightness;varying vec3 wp;
    void main(){
     vec3 d=normalize(wp-cameraPosition);
     vec2 uv=vec2(.5+d.z*sign(wp.x)*.43,.52+d.y*.72);
     vec3 c=texture2D(outdoor,clamp(uv,.002,.998)).rgb;
     gl_FragColor=vec4(c*1.48+vec3(.031,.045,.06)*brightness,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`})
   const glass=new T.Mesh(new T.PlaneGeometry(D*2,H),m)
   glass.position.set(side*(W+.12),H/2,0);glass.rotation.y=Math.PI/2;scene.add(glass)
  }
  return {scene,cam,plan,type,entry,sun,sky,lamps,brightness,
   dispose(){
    scene.traverse(o=>{
     if(o.geometry)resources.add(o.geometry)
     if(o.material)resources.add(o.material)
     if(o.isInstancedMesh)o.dispose()
    })
    sun.shadow.dispose()
    for(const r of resources)r.dispose()
   }}
 }
 function start(entry){
  const type=entry.id
  if(active&&(active.type!==type||active.entry.name!==entry.name)){active.dispose();active=null}
  active??=make(type,entry)
  return {entry,x:type==='arena'?4.4:0,z:active.plan.D-1.74,angle:type==='arena'?.26:0,pitch:.051,step:0}
 }
 function render(v,dt,keys,G){
  const {plan,cam,scene,sun,sky,lamps,brightness}=active
  v.angle+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*1.92
  const strafe=Number(!!keys.KeyD)-Number(!!keys.KeyA),forward=Number(!!(keys.KeyW||keys.ArrowUp))-Number(!!(keys.KeyS||keys.ArrowDown))
  const {dx,dz}=moveVector(v.angle,strafe,forward)
  const amount=dt*(keys.ShiftLeft?4.2:2.72)
  if(passable(plan,v.x+dx*amount,v.z))v.x+=dx*amount
  if(passable(plan,v.x,v.z+dz*amount))v.z+=dz*amount
  if(strafe||forward)v.step+=dt*10
  cam.position.set(v.x,1.636+.014*Math.sin(v.step),v.z)
  cam.rotation.set(-v.pitch,v.angle,0,'YXZ')
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  const day=G.sky?[0,1,.54,.035,.18][G.sky]:clamp(Math.min(G.time-328,1145-G.time)/97,.032,1)
  brightness.value=day
  sun.intensity=day*4.4;sky.intensity=.73+day*.49
  sun.color.set(G.sky===2?0xffb36b:0xffe5c5)
  for(const bulb of lamps)bulb.intensity=(plan.H>7?52:plan.H*2.53)*(1.64-.64*day)
  draw(scene,cam,true)
 }
 return {start,render}
}


import * as T from "three"
import {damageShader} from './damage.js'
import {ground,bridgeSurface} from "./nav.js"
import {avenueTraffic} from "./traffic.js"
const {cos,sin,PI,sqrt,abs,max,min}=Math
export const clamp=(v,a,b)=>max(a,min(b,v))
export const el=id=>document.getElementById(id)
export const V=(...a)=>new T.Vector3(...a)
let seed=59283
export const rand=()=>((seed=(seed*16807)%2147483647)/2147483647)
export function sheet(w,h,paint){
 let c=document.createElement('canvas'); c.width=w;c.height=h;paint(c.getContext('2d'),w,h)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function object(parent,geo,mat,x,y,z,shadow=true){
 let o=new T.Mesh(geo,typeof mat==='object'?mat:new T.MeshLambertMaterial({color:mat}));parent.add(o);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;return o
}
const cube=new T.BoxGeometry(1,1,1)
export function box(p,x,y,z,w,h,d,col){let m=object(p,cube,col,x,y,z);m.scale.set(w,h,d);return m}
export function board(p,x,y,z,w,h,draw,rot=0){
 const width=h>w?192:1024
 let t=sheet(width,Math.max(82,Math.round(width*h/w)),draw)
 let o=object(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}),x,y,z,false)
 o.rotation.y=rot;return o
}
export function addOutdoorSigns(world,signs,structures,scars){
 for(let [t,x,y,z,w,a,style] of signs){
  const sign=board(world,x,y,z,w,style===3?w*t.length*.89:style===2?1.26:Math.min(1.25,w*.23),(ctx,W,H)=>{
   if(style===3){
    ctx.fillStyle='#efe6d4';ctx.fillRect(0,0,W,H)
    ctx.fillStyle='#553624';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+W*.71+'px SimSun,serif'
    Array.from(t).forEach((ch,i)=>ctx.fillText(ch,W*.5,(i+.5)*H/t.length));return
   }
   if(style===2){
    ctx.fillStyle='#dfd2b9';ctx.fillRect(0,0,W,H)
    const grad=ctx.createLinearGradient(0,H*.1,0,H*.91)
    grad.addColorStop(0,'#815330');grad.addColorStop(.57,'#553628');grad.addColorStop(1,'#39241b')
    ctx.fillStyle=grad;ctx.shadowColor='#fff8e3';ctx.shadowOffsetY=1;ctx.shadowBlur=1
    ctx.font='bold '+H*.84+'px STKaiti,KaiTi,SimSun,serif';ctx.textAlign='center';ctx.textBaseline='middle'
    Array.from(t).forEach((ch,i)=>ctx.fillText(ch,(i+.5)*W/t.length,H*.511));return
   }
   ctx.fillStyle=style?'#ded6c7':'#194743';ctx.fillRect(0,0,W,H)
   ctx.fillStyle=style?'#503f2e':'#ffedc5';ctx.font='700 '+H*.7+'px Microsoft YaHei';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,W/2,H*.51,W*.93)
  },a)
  // The gate has separate inner and outer plaques. Never show mirrored text
  // from the far plaque when the lintel opens up.
  if(style===2||style===3)sign.material.side=T.FrontSide
  sign.name='标牌 · '+t
  sign.material.onBeforeCompile=sh=>damageShader(sh,scars)
  structures.push(sign)
 }
}
export function pool(parent,geo,mat,n,cast=false){
 let o=new T.InstancedMesh(geo,mat,n);o.castShadow=cast;o.receiveShadow=true;o.frustumCulled=false;parent.add(o);o.count=0
 let dummy=new T.Object3D()
 o.put=(x,y,z,w,h,d,c,ry=0,rx=0,rz=0)=>{
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix()
  o.setMatrixAt(o.count,dummy.matrix);if(c)o.setColorAt(o.count,new T.Color(c));o.count++
 }
 return o
}
export function createWorld(data){
 const canvas=el('world'),renderer=new T.WebGLRenderer({canvas,logarithmicDepthBuffer:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.05
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const world=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.065,2700)
 function resize(){renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
 function quality(good){renderer.setPixelRatio(good?min(devicePixelRatio,1.55):.78);renderer.shadowMap.enabled=good;resize()}
 quality(true);window.addEventListener('resize',resize)
 const hemi=new T.HemisphereLight(0xe3f2ff,0xe9dfc2,1.84),sun=new T.DirectionalLight(0xffedd0,2.06)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-76,right:76,bottom:-76,top:76,near:5,far:355})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00014;sun.shadow.normalBias=.042
 world.add(hemi,sun,sun.target);world.fog=new T.FogExp2(0xc5deee,.0032)
 const scars=Array.from({length:8},()=>new T.Vector4(0,0,0,-1))
 const U={dusk:{value:0},blue:{value:0},lit:{value:0},topSky:{value:new T.Color(0x417fc6)},sunDir:{value:V(.7,.6,.3)},phase:{value:1},t:{value:0},haze:{value:new T.Color(0xddeef4)}}
 const sky=object(world,new T.SphereGeometry(2500,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:`
 varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 dir; uniform vec3 sunDir,haze,topSky;uniform float phase,t,dusk,blue;
 float rnd(vec2 v){vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float noise(vec2 st){ vec2 i=floor(st),f=fract(st);f=f*f*(3.-2.*f);
 return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1)),f.x),f.y);}
 void main(){vec3 d=normalize(dir);float y=max(0.,d.y);
 vec3 top=topSky;
 float su=max(dot(sunDir,d),0.);
 float halo=pow(su,5.);
 vec3 c=mix(haze,top,1.-exp(-y*(4.1+dusk*1.3)));
 c+=dusk*vec3(.59,.15,.04)*(halo+.13)*exp(-y*6.);
 if(y>.005){
 vec2 pos=d.xz/(y+.13)*2.32+vec2(t*.006,0.);
 pos+=.24*vec2(noise(pos*1.82),noise(pos*2.57));
 float n=0.,density=.496;
 for(int layer=0;layer<8;layer++){
  n+=density*noise(pos);
  pos=mat2(1.68,-1.21,1.21,1.68)*pos;
  density*=.51;
 }
 float cloud=smoothstep(.51,.714,n)*smoothstep(.003,.21,y);
 vec3 cl=mix(vec3(.022,.036,.076),vec3(1.,.994,.951),phase);
 cl=mix(cl,vec3(.89,.34,.22)+vec3(.4,.37,.19)*halo,dusk);
 cl=mix(cl,vec3(.23,.32,.53),blue);
 c=mix(c,cl*(1.73-1.11*n+.16*halo),cloud*.94);
 c+=mix(vec3(.99,.84,.56),vec3(1.,.44,.09),dusk)*(.68+.4*phase)*(pow(su,18.)*.28+pow(su,180.)*.57+smoothstep(.99973,.99993,su)*2.6)*(phase+.72*dusk);
 float night=1.-min(1.,phase+dusk*.52+blue*.69);
 c+=smoothstep(.27,.6,night)*step(.9987,rnd(floor(d.xz/y*355.)))*.72*(1.-cloud);
 float moon=dot(normalize(vec3(.44,.35,-1.)),d);
 c+=vec3(.71,.85,1.)*night*(.22*pow(max(moon,0.),190.)+smoothstep(.99956,.99978,moon)*1.5);
 }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}),0,0,0,false)
 // Draw the custom sky first, independently of the logarithmic scene depth.
 sky.material.depthTest=false;sky.renderOrder=-10
 const grain=sheet(512,512,(c,w,h)=>{
  const a=c.createImageData(w,h);for(let i=0;i<a.data.length;i+=4){
   let x=(i/4)%w,y=Math.floor(i/4/w),k=207+rand()*46
   a.data[i]=k-(x%128<2||y%64<2?43:0);a.data[i+1]=rand()*255;a.data[i+2]=k;a.data[i+3]=255
  }c.putImageData(a,0,0)
 })
 grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping
 // Two channels store the deck and vault profiles above the waterline.
 // Reflect only the visible bridge fascia without a second whole-scene render.
 const profile=data.bridge, N=profile.levels.length,curve=new Uint8Array(N*4)
 for(let i=0;i<N;i++){
  curve[i*4]=Math.round((profile.levels[i]-profile.water)*51)
  curve[i*4+1]=Math.max(0,Math.round((profile.soffit[i]-profile.water)*51))
  curve[i*4+3]=255
 }
 const section=new T.DataTexture(curve,N,1)
 section.minFilter=section.magFilter=T.LinearFilter;section.needsUpdate=true
 // Bake a soft sky-occlusion field from real footprints; retain it in low quality.
 const ao=sheet(2048,2048,(c,w,h)=>{
  c.fillStyle='#fff';c.fillRect(0,0,w,h);c.scale(2,2);c.translate(512,448)
  for(const [x,z,width,depth,H] of data.solids){
   if(H<1||width+depth<2)continue
   const size=min(8,H*.32)
   for(let i=1;i<=12;i++){
    const r=size*(i/12)**2
    c.fillStyle='rgba(0,0,0,.059)'
    c.beginPath();c.roundRect(x-width/2-r,z-depth/2-r,width+2*r,depth+2*r,r);c.fill()
   }
  }
  for(const [x,z,s] of data.trees){
   const r=5.8*s,g=c.createRadialGradient(x,z,0,x,z,r)
   g.addColorStop(0,'#0009');g.addColorStop(.48,'#0004');g.addColorStop(1,'#0000')
   c.fillStyle=g;c.fillRect(x-r,z-r,2*r,2*r)
  }
  c.lineJoin='round';c.lineWidth=5;c.strokeStyle='#0004'
  for(const [path,flip] of [[data.river,false],[data.creek,true]])for(const sign of [-1,1]){
   c.beginPath()
   for(let [x,z,b] of path){z+=b*sign;c.lineTo(flip?z:x,flip?x:z)}
   c.stroke()
  }
 })
 ao.colorSpace=T.NoColorSpace;ao.flipY=false
 const targetWater=new T.WebGLRenderTarget(640,360),mirror=cam.clone()
 const mirrorMatrix=new T.Matrix4()
 Object.assign(U,{shadeField:{value:ao},waterMap:{value:null},waterPV:{value:mirrorMatrix},mirrorPass:{value:0},reflected:{value:0}})
 let lastReflection=-1
 function reflectWater(t,mode){
  const pos=cam.position
  U.reflected.value=0
  if(!renderer.shadowMap.enabled||pos.y>105||pos.y<0||pos.x< -230||pos.x>340||pos.z< -5||pos.z>355)return
  if(pos.z>206&&abs(pos.x+162)>60)return
  cam.updateMatrixWorld()
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  if(!frustum.intersectsBox(new T.Box3(V(-170,-2,68),V(294,-1,148)))&&!frustum.intersectsBox(new T.Box3(V(-170,-2,113),V(-154,-1,329))))return
  U.reflected.value=1
  if(t>=lastReflection&&t-lastReflection<.067&&lastReflection>=0&&mode===mirror.userData.mode&&cam.position.distanceTo(mirror.userData.origin)<1.5&&cam.quaternion.angleTo(mirror.userData.orientation)<.1)return
  lastReflection=t;mirror.userData.mode=mode;mirror.userData.origin=pos.clone();mirror.userData.orientation=cam.quaternion.clone()
  const dir=cam.getWorldDirection(V())
  mirror.position.copy(pos);mirror.position.y=2*profile.water-pos.y
  dir.y=-dir.y;mirror.up.set(0,-1,0);mirror.lookAt(dir.add(mirror.position))
  mirror.fov=cam.fov+8;mirror.aspect=cam.aspect;mirror.near=.15;mirror.far=2700
  mirror.updateProjectionMatrix();mirror.updateMatrixWorld()
  mirrorMatrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  const old=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate
  U.waterMap.value=null;U.mirrorPass.value=1
  renderer.shadowMap.autoUpdate=false
  renderer.setRenderTarget(targetWater)
  renderer.render(world,mirror)
  renderer.setRenderTarget(old)
  renderer.shadowMap.autoUpdate=auto;U.mirrorPass.value=0;U.waterMap.value=targetWater.texture
 }
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 mat.onBeforeCompile=sh=>{
  sh.uniforms.section={value:section}
  sh.uniforms.sectionUV={value:new T.Vector2(profile.start-profile.step/2,1/(profile.step*N))}
  sh.uniforms.grain={value:grain};Object.assign(sh.uniforms,U)
  sh.vertexShader='attribute float tag; flat varying float cat;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncat=tag;')
  sh.fragmentShader='flat varying float cat; uniform float phase,t,lit,dusk,blue; uniform vec3 haze,topSky,sunDir; uniform sampler2D grain,section,shadeField,waterMap; uniform mat4 waterPV; uniform float mirrorPass,reflected; uniform vec2 sectionUV;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  if(mirrorPass>.5&&wp.y< -1.61)discard;
  vec2 uvw=wp.xz+wp.y*vec2(.1,1.);
  // Let subpixel paving joints fade to their average in aerial views.
  float texelFootprint=max(length(dFdx(uvw)),length(dFdy(uvw)));
  vec3 grainVal=mix(texture2D(grain,cat==2.?mat2(.8,.6,-.6,.8)*uvw/6.:uvw/4.).rgb,vec3(.893,.5,.9),smoothstep(.09,.56,texelFootprint));
  if(cat==1.)diffuseColor.rgb*=grainVal.rrr*1.13;
  if(cat==2.){
    float patchy=texture2D(grain,uvw/3600.).g;
    float roughness=texture2D(grain,uvw/113.).g;
    diffuseColor.rgb*=.37+.54*grainVal.g+.26*roughness+.49*patchy;
    diffuseColor.rgb*=mix(vec3(.77,.89,1.),vec3(1.08,1.,.85),patchy);
    if(abs(wp.x-6.)>493.||abs(wp.z-64.)>441.)diffuseColor.rgb*=vec3(.25,.47,.32);
    else diffuseColor.rgb*=vec3(.81,.88,.83);
  }
  if(cat==3.)diffuseColor.rgb*=.51+.63*grainVal.g+.16*texture2D(grain,wp.xz/182.).g;
  vec3 eye=normalize(wp-cameraPosition);
  vec3 wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
  vec3 rr=reflect(eye,wn);
  float occ=clamp((wp.y+.62)*.43,.52,1.);
  if(cat==0.){
   vec2 wall=vec2(abs(wn.x)>.65?wp.z:wp.x,wp.y);
   if(abs(wn.y)>.65)wall=wp.xz;
   vec2 cell=wall*vec2(.82,2.45);
   vec2 fw=fwidth(cell);
   vec2 lineDist=abs(fract(cell+.5)-.5);
   vec2 joint=(1.-smoothstep(vec2(0.),.014+fw,lineDist))*(1.-smoothstep(vec2(.015),vec2(.18),fw));
   float coat=texture2D(grain,wall/33.).g*.08+texture2D(grain,wall/570.).g*.086;
   // Mineral staining, narrow rain trails and weathering at the base.
   vec2 streak=wall*vec2(.012,.00065);
   float run=texture2D(grain,streak).g*texture2D(grain,streak*3.7).g;
   float staining=.07+.21*(1.-smoothstep(0.,2.6,wp.y));
   diffuseColor.rgb*=1.-staining*run;
   float rock=texture2D(grain,wall/8.).g-.5;
   diffuseColor.rgb*=.984+.122*rock;
   float reveal=1.-smoothstep(.012,.065,lineDist.y);
   diffuseColor.rgb*=1.-.13*reveal*(1.-smoothstep(.005,.12,fw.y));
   diffuseColor.rgb*=occ*(.85+coat+grainVal.g*.11);
   if(wp.y>.25&&abs(wn.y)<.12)diffuseColor.rgb*=1.-.21*joint.y-.13*joint.x;
   diffuseColor.rgb*=1.-.15*max(-wn.y,0.);
  }
  if(cat==1.){
    vec2 stoneUV=wp.xz*vec2(1.,2.);
    float stoneNoise=texture2D(grain,floor(stoneUV)/512.).g;
    float wear=texture2D(grain,wp.xz/234.).g;
    float dust=texture2D(grain,wp.xz/1900.).g;
    diffuseColor.rgb*=(.76+.175*wear+.14*dust+.112*stoneNoise)*vec3(.964,.978,1.);
   }
  if(cat==5.)diffuseColor.rgb*=.43;
  if(wp.y<8.){
   float shade=texture2D(shadeField,(wp.xz+vec2(512.,448.))/1024.).r;
   diffuseColor.rgb*=mix(.23+.77*shade,1.,smoothstep(.18,7.,wp.y));
  }
  if(cat==4.)diffuseColor.rgb*=.46;
  `).replace('#include <opaque_fragment>',`
  if(cat==4.){
   vec2 uv=wp.xz*vec2(.015,.047);
   float r=texture2D(grain,uv+t*.013).g+texture2D(grain,uv*1.3-t*.009).g-1.;
   vec3 reflectSky=mix(haze,topSky,clamp(.28+rr.y+r*.32,0.,1.));
   float shine=pow(max(0.,dot(normalize(rr+vec3(r*.13,r*.16,r*.10)),sunDir)),160.);
   outgoingLight+=reflectSky*(.46+.22*r)+shine*(.9+1.4*dusk)*vec3(1.,.72,.38)*phase;
   outgoingLight+=lit*vec3(.36,.16,.04)*pow(max(.0,r),3.);
   if(reflected>.5){
    vec4 q=waterPV*vec4(wp,1.);
    vec2 tex=q.xy/q.w*.5+.5;
    vec2 offset=vec2(r,texture2D(grain,uv*.71-t*.011).g-.5);
    vec3 real=texture2D(waterMap,clamp(tex+offset*vec2(.004,.015),.002,.998)).rgb;
    float fresnel=.25+.6*pow(1.-abs(eye.y),3.);
    float edge=smoothstep(.0,.036,min(min(tex.x,1.-tex.x),min(tex.y,1.-tex.y)));
    vec3 body=diffuseColor.rgb*(.67+.36*r)*(.28+.9*phase)+reflectSky*.055;
    outgoingLight=mix(outgoingLight,mix(body,real,fresnel)+shine*vec3(.9,.73,.48)*phase,edge);
   }else if(wp.y< -1.&&abs(wp.x)>11.72&&rr.x*wp.x<0.){
    float d=(abs(wp.x)-11.72)/max(.01,abs(rr.x));
    float z=wp.z+rr.z*d+r*.44;
    float u=(z-sectionUV.x)*sectionUV.y;
    vec2 curve=texture2D(section,vec2(u,.5)).rg*5.;
    float h=rr.y*d+r*(.07+.014*d);
    if(u>0.&&u<1.&&h<curve.x+1.5){
     float stone=smoothstep(curve.y-.09,curve.y+.09,h)*(1.-smoothstep(curve.x,curve.x+.13,h));
     float shadow=smoothstep(-.02,.1,h)*(1.-smoothstep(curve.x-.35,curve.x+.3,h));
     float handrail=1.-smoothstep(.03,.12,abs(h-curve.x-.98));
     float glint=mod(z,8.)-4.;
     outgoingLight*=1.-.54*shadow-.17*handrail;
     outgoingLight=mix(outgoingLight,vec3(.19,.18,.16)*(.19+phase*.83),.69*stone);
     outgoingLight+=vec3(1.,.52,.16)*lit*exp(-7.*glint*glint-4.*pow(abs(h-curve.x-1.25),2.))*(.47+r*.33);
    }
   }
  }
  if(cat==5.||cat==7.){
   bool campusLibrary=abs(wp.x)<53.&&abs(wp.z)<32.;
   // Trace the view ray from the window into a virtual room. A side
   // wall, back wall, ceiling or floor can be exposed as the eye moves.
   float along=abs(wn.x)>.62?wp.z:wp.x;
   float du=abs(wn.x)>.62?eye.z:eye.x;
   float storey=campusLibrary?4.04:(wp.x< -230.&&wp.z<50.?3.47:4.47);
   vec2 grid=vec2(along/5.8,(wp.y-(campusLibrary?4.6:0.))/storey);
   vec3 origin=vec3(fract(grid),0.);
   vec3 ray=vec3(du/5.8,eye.y/storey,max(.014,abs(dot(wn,eye)))/7.);
   vec3 travel=(step(vec3(0.),ray)-origin)/(ray+vec3(.000001));
   float rDist=min(travel.x,min(travel.y,travel.z));
   vec3 hit=origin+ray*rDist;
   float roomSeed=fract(sin(dot(floor(grid),vec2(28.26,82.89)))*3251.77);
   float litRoom=step(.43,roomSeed);
   float ceilLight=smoothstep(.995,1.,hit.y)*step(.18,hit.x)*step(hit.x,.86)*step(.38,fract(hit.z*3.))*step(fract(hit.z*3.),.47);
   float edgeShade=clamp(.28+min(hit.z,1.-hit.z)*1.4+.48*hit.y,.15,1.);
   float windowMix=1.-smoothstep(.13,.68,length(fwidth(wp)));
   float slats=step(.77,fract(hit.x*19.))*step(.98,hit.z)*step(hit.y,.72);
   float curtain=(1.-smoothstep(.03,.08,abs(origin.x-.19)))*step(.64,roomSeed);
   vec3 roomColor=mix(vec3(.092,.077,.057),vec3(.235,.214,.19),hit.y);
   roomColor*=edgeShade*(1.-.53*slats)*(.19+.28*phase+lit*litRoom*1.83);
   roomColor+=vec3(1.,.84,.58)*ceilLight*(.52+lit*litRoom);
   roomColor=mix(roomColor,vec3(.24,.215,.19)*(.49+.34*sin(origin.x*300.)),curtain);
   outgoingLight=mix(outgoingLight,outgoingLight*.45+roomColor*.61,windowMix*.87);
   float pane=(campusLibrary?floor((wp.y-4.6)/4.04):floor(wp.y/4.6))*131.+floor((wp.x+wp.z)*.49);
   float on=step(.47,fract(sin(pane*.72)*3422.38));
   float pixelSize=length(fwidth(wp));
   on=mix(on,.53,smoothstep(.75,3.5,pixelSize));
   float line=step(.91,fract(wp.y*2.3))*(1.-smoothstep(.04,.28,pixelSize));
   vec3 ref=mix(haze,topSky,clamp(rr.y*2.+.2,.0,1.));
   vec2 paneUV=vec2(wp.x+wp.z,wp.y);
   float blinds=step(.74,fract(sin(pane*.376)*4172.));
   float rib=sin(80.*wp.y)*.5+.5;
   float treeLine=.018+.065*texture2D(grain,rr.xz*.057).g;
   float skyline=step(rr.y,treeLine+.084*texture2D(grain,rr.xz*.03).g);
   ref=mix(ref,vec3(.112,.145,.153)*phase,skyline*.54);
   vec3 env=mix(vec3(.042,.061,.05)*phase,ref,smoothstep(treeLine-.06,treeLine+.06,rr.y));
   float skyCloud=texture2D(grain,rr.xz*.036/(.14+abs(rr.y))).g;
   env=mix(env,haze,.27*smoothstep(.47,.65,skyCloud)*smoothstep(.04,.21,rr.y));

   outgoingLight+=env*(.185+.49*pow(1.-abs(dot(eye,wn)),3.))*(.83+.17*on);
   outgoingLight+=vec3(.073,.069,.064)*blinds*phase*(.83+.17*rib*(1.-smoothstep(.02,.12,pixelSize)));
   outgoingLight*=.84+.16*smoothstep(.0,.18,fract(paneUV.y/3.47));
   outgoingLight+=vec3(1.,.59,.31)*lit*(.016+mix(on,litRoom,windowMix)*(.18+.21*line));
   outgoingLight+=pow(max(0.,dot(rr,sunDir)),80.)*vec3(1.,.68,.42)*phase*.65;
  }
  if(cat==7.){
   float level=fract((wp.y-4.6)/4.04);
   float glow=.63+.46*pow(level,4.);
   outgoingLight+=mix(haze,topSky,clamp(.18+rr.y,0.,1.))*.15;
   outgoingLight+=glow*lit*vec3(.32,.21,.12);
  }
  if(cat==6.)outgoingLight+=vec3(1.,.62,.2)*(.035+lit*1.64);
  if(cat==1.||cat==3.)outgoingLight+=haze*.032;
  if(cat==1.&&wp.y<2.5){
    float xx=abs(wp.x);
    vec2 beacon=vec2(xx-11.75,mod(wp.z,8.)-4.);
    float footLight=exp(-.085*dot(beacon,beacon));
    if(wp.z>67.&&wp.z<149.&&xx<12.)outgoingLight+=vec3(.47,.248,.096)*lit*footLight;
  }
  if(cat==4.&&abs(wp.x)<42.&&wp.z>66.&&wp.z<152.){
    vec2 dist=vec2(abs(wp.x)-11.7,mod(wp.z,8.)-4.);
    // The vaults shade the water even with real-time shadows disabled.
    float openSky=smoothstep(8.,15.,abs(wp.x));
    outgoingLight*=.27+.73*openSky;
    outgoingLight+=vec3(.88,.43,.16)*lit*exp(-.042*dist.x*dist.x-.43*dist.y*dist.y)*grainVal.g;
  }
  if(cat==0.&&wp.y>2.&&abs(wp.x)<55.&&abs(wp.z)<32.){
    float row=fract((wp.y-4.6)/4.04);
    outgoingLight+=vec3(.43,.29,.15)*lit*(.11+.6*pow(1.-row,6.));
  }
  #include <opaque_fragment>`)
  damageShader(sh,scars,'cat>4.5||cat<.5')
 }
 const colors={},tags={reading:7,slate:0,redway:3,blueway:3,tile:1,pave:1,grass:2,road:3,lawn:2,water:4,glass:5,glass2:5,glass3:5,lit:6,lamp:6}
 for(let [k,v] of Object.entries(data.palette))colors[k]=new T.Color('#'+v)
 const order=[[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]
 let distantRidge
 const structures=[]
 for(const g of data.groups){
  const v=[],ci=[],ix=[],tag=[]
  function face(m,p,shade=1){
   let n=v.length/3,col=colors[m]
   for(let i=0;i<p.length;i+=3){
    v.push(p[i],p[i+1],p[i+2]);ci.push(col.r*shade,col.g*shade,col.b*shade);tag.push(tags[m]||0)
   }
   ix.push(n,n+1,n+2);if(p.length>9)ix.push(n,n+2,n+3)
  }
  for(let [m,x,y,z,w,h,d] of g.b){
   const X=x-w/2,Y=y-h/2,Z=z-d/2,A=X+w,H=Y+h,J=Z+d
   const coords=[[X,Y,Z],[X,Y,J],[A,Y,J],[A,Y,Z],[X,H,Z],[X,H,J],[A,H,J],[A,H,Z]]
   for(let i=Y<=0?1:0;i<6;i++){
    if(h<.22&&w>5&&d>5&&i>1)continue
    const f=order[i];face(m,[...coords[f[0]],...coords[f[1]],...coords[f[2]],...coords[f[3]]],i===0?.65:1)
   }
  }
  for(let [m,...q] of g.q)face(m,q)
  if(!v.length)continue
  let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(ci,3));geo.setAttribute('tag',new T.Float32BufferAttribute(tag,1))
  geo.setIndex(ix);geo.computeVertexNormals();geo.computeBoundingBox()
  let mesh=object(world,geo,mat,0,0,0,g.kind!=='远景');mesh.name=g.name
  if(g.kind!=='远景')structures.push(mesh)
  if(g.name==='远景 · 天际线')distantRidge=mesh
 }
 addOutdoorSigns(world,data.signs,structures,scars)
 // Crown cards are generated once, with overlapping branches, partial light and holes.
 // Stagger small clusters around branching stems instead of large folded sheets.
 const canopy=sheet(768,768,c=>{
  let tips=[]
  function branch(x,y,a,r,depth){
   let u=x+cos(a)*r,v=y+sin(a)*r
   c.strokeStyle='#645e4a';c.lineWidth=depth*1.15+.7
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
   if(depth){
    branch(u,v,a-.23-rand()*.56,r*(.61+.2*rand()),depth-1)
    branch(u,v,a+.23+rand()*.57,r*(.61+.2*rand()),depth-1)
   }else tips.push([u,v,.82+rand()*.28])
  }
  for(let i=0;i<14;i++)branch(384,388,i*.45,62+rand()*28,4)
  for(let i=0;i<40;i++)tips.push([384+cos(i)*160*rand(),384+sin(i)*160*rand(),.81])
  tips.sort((a,b)=>b[1]-a[1])
  for(const [x,y,brightness] of tips)for(let k=0;k<62;k++){
   const a=rand()*PI*2,r=sqrt(rand())*57,u=x+cos(a)*r,v=y+sin(a)*r
   const tint=brightness*(.35+(1-y/768)*.36+.42*rand()-.18*sin(a))
   c.fillStyle='hsl(0 0% '+min(100,tint*100)+'%)'
   c.beginPath();c.ellipse(u,v,3+rand()*5,1.35+rand()*2.25,a+.4,0,6.29);c.fill()
  }
 })
 const leafMat=new T.MeshLambertMaterial({map:canopy,side:T.DoubleSide,alphaTest:.29})
 leafMat.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
   vec3 branchNormal=normalize(mat3(instanceMatrix)*vec3(position.x,position.y,.08));
   transformedNormal=mat3(viewMatrix)*normalize(vec3(0.,1.42,0.)+branchNormal*.71);`)
  // Each crown contains several independent branches. Keep them visible from underneath.
  sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
   vec2 sz=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
   sz.y=mix(sz.y,sz.x,abs(viewMatrix[1].z));
   float a=.49*instanceMatrix[0].x/sz.x;
   mvPosition.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*sz);
   gl_Position=projectionMatrix*mvPosition;`)
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb/=max(.56,diffuseColor.a);').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
 }
 const foliage=pool(world,new T.PlaneGeometry(),leafMat,data.trees.length*15,true)
 const trunk=pool(world,new T.CylinderGeometry(.115,.235,1,8),new T.MeshLambertMaterial({color:0x665444}),data.trees.length*3,true)
 const shadow=sheet(96,96,c=>{
  const f=c.createRadialGradient(48,48,0,48,48,48);f.addColorStop(0,'#000b');f.addColorStop(.49,'#0007');f.addColorStop(1,'#0000');c.fillStyle=f;c.fillRect(0,0,96,96)
 })
 const shadeMat=new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,opacity:.55,color:0x1e3532})
 const shadows=pool(world,new T.PlaneGeometry(),shadeMat,data.trees.length)
 const palette=[0x86a761,0x78975c,0x608058,0x668b58,0x889f5e,0x728e52,0x668252,0x94a85d,0xb7a358,0xd3b654,0xb86b46]
 for(const [x,z,s,i] of data.trees){
  const elev=ground(x,z)
  trunk.put(x,elev+2.35*s,z,s,4.7*s,s)
  for(let j of [-1,1])trunk.put(x+.64*s*j,elev+3.81*s,z,.5*s,2.5*s,.53*s,null,0,0,j*.67)
  const slender=i===2||i===4
  for(let j=0;j<15;j++){
   const dir=j*2.39996+i+sin(x),level=j/14
   const off=(.35+1.68*sqrt(1-(level*1.85-.8)**2*.86))*(slender?.6:1)*s
   let width=(slender?3.05:3.85)+rand()*1.19,height=(slender?5.78:3.94)+rand()*1.24
   const tint=new T.Color(palette[i]).multiplyScalar(.77+.49*level+rand()*.15)
   foliage.put(x+off*cos(dir),elev+(3.73+level*(slender?5.2:3.48)+rand()*.56)*s,z+off*sin(dir),width*s,height*s,1,tint,dir+1.43,j%4===0?1.29:.1+rand()*.65,sin(dir)*.28)
  }
  shadows.put(x,elev+.135,z,8*s,8*s,1,null,0,-PI/2)
 }
 const blossom=pool(world,new T.SphereGeometry(1,6,4),new T.MeshLambertMaterial(),14100)
 for(const [x,z,w,d,k] of data.bushes){
  for(let j=0;j<Math.min(175,w*d*2.4);j++){
   const u=x+(rand()-.5)*w,r=rand(),v=z+(rand()-.5)*d
   blossom.put(u,(bridgeSurface(u,v)??0)+.64+r*.12,v,.071,.041,.066,k?(j%3?0xaf4a42:0xe9ac66):0x7eae4c)
  }
 }
 // A crossed spray of flower heads and blades replaces box-like flowerbeds when seen close up.
 const flowerCard=sheet(256,192,c=>{
  for(let j=0;j<66;j++){
   let x=rand()*223+16,y=rand()*107+17
   c.beginPath();c.strokeStyle='#5b823a';c.lineWidth=2.6;c.moveTo(x,194);c.lineTo(x,y);c.stroke()
   c.fillStyle=j%2?'#89a446':'#618f43'
   c.beginPath();c.ellipse(x+5,y+27,4,13,.48,0,6.29);c.fill()
   c.fillStyle=j%3?'#fffaf0':'#efc898'
   for(let k=0;k<5;k++){
    let a=PI*.4*k
    c.beginPath();c.ellipse(x+5*cos(a),y+5*sin(a),5,3,a,0,6.29);c.fill()
   }
   c.fillStyle='#ffd130';c.beginPath();c.arc(x,y,3.35,0,6.29);c.fill()
  }
 })
 const sprays=pool(world,new T.PlaneGeometry(),new T.MeshLambertMaterial({map:flowerCard,side:T.DoubleSide,alphaTest:.5}),data.blooms.length*10+9000)
 for(const [x,z,w,d,k] of data.bushes){
  for(let i=0;i<w;i+=.84)for(let j=0;j<d;j+=.72){
   const X=x-w/2+i+.36,Z=z-d/2+j+.32
   for(const a of [0,1.58])sprays.put(X,(bridgeSurface(X,Z)??0)+.693,Z,.99,.38+rand()*.15,1,k?(i%2<1?0xf77263:0xffba64):0xb0c285,a+rand()*.5)
  }
 }
 for(let [x,z,k] of data.blooms){
  for(let j=0;j<5;j++){
   const X=x+(j-2)*.66,Z=z+(rand()-.5)*1.32,H=ground(X,Z)
   for(let a of [0,1.43])sprays.put(X,H+.315,Z,1.18,.78+rand()*.18,1,[0xffcf67,0xf395be,0xffb58d,0xfffce0,0xbfb1fd][k+1],a+sin(X*.3))
  }
  for(let j=0;j<37;j++){
   const X=x+(rand()-.5)*3.1,Z=z+(rand()-.5)*1.6
   blossom.put(X,ground(X,Z)+.41+rand()*.15,Z,.13,.105,.122,[0xffca57,0xd3447a,0xea957c,0xffedbc,0x9270c4][k+1])
  }
 }
 const glowMap=sheet(64,64,c=>{
  let f=c.createRadialGradient(32,32,0,32,32,32);f.addColorStop(0,'#fff9');f.addColorStop(.5,'#fff4');f.addColorStop(1,'#fff0');c.fillStyle=f;c.fillRect(0,0,64,64)
 })
 const bridgeGlow=pool(world,new T.PlaneGeometry(),new T.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false,color:0xffce8e,blending:T.AdditiveBlending}),data.bridge.lights.length*2)
 for(const [x,y,z] of data.bridge.lights)for(const angle of [0,PI/2]){
  bridgeGlow.put(x,y,z,1.38,1.38,1,null,angle,0)
 }
 bridgeGlow.material.side=T.DoubleSide
 const glow=pool(world,new T.PlaneGeometry(),new T.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false,color:0xffcd68,blending:T.AdditiveBlending}),data.lamps.length)
 for(let [x,z] of data.lamps)glow.put(x,ground(x,z)+.16,z,16,16,1,null,0,-PI/2)
 const halos=pool(world,new T.PlaneGeometry(),new T.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false,color:0xffbd71,blending:T.AdditiveBlending}),data.lamps.length)
 // Low-poly canopy along the blocks outside the ring roads. No walkable space beyond the ring.
 const belt=pool(world,new T.PlaneGeometry(),leafMat,46800)
 const beltColors=[0x638168,0x678564,0x63855a,0x536f56,0x68855a,0x799658,0x799261]
 for(let i=0;i<27500&&belt.count<46800;i++){
  const x=rand()*1910-955,z=rand()*1840-930
  if(x> -491&&x<502&&z> -378&&z<505)continue
  if([-875,-680,-470,-225,0,247,482,675,880].some(a=>abs(x-a)<13)||[-960,-745,-546,-356,-154,68,292,484,670,875].some(b=>abs(z-b)<13))continue
  const d=rand()*5.7+5.1
  const a=rand()*PI,h=d*(1.58+rand()*.61)
  for(let j=0;j<3;j++)belt.put(x,h*.38,z,d*2.38,h,1,beltColors[i%7],a+j*PI/3,j===2?-1.1:.33)
 }
 const traffic=avenueTraffic(world,data)
 const skyColors=[
  [0xd1dce1,0x325e8a,0xffebcf,0xcce0ff,1,0,0,0,3.62,1.04],
  [0xffbb8b,0x59558e,0xffab5a,0xffd0b0,.63,1,0,.48,2.75,1.15],
  [0x202c53,0x060e24,0x789aff,0x89aafe,.025,0,0,1,.47,.48],
  [0x90b4e4,0x223a88,0x93bcff,0xb2caff,.22,0,1,.87,.88,1.02]
 ]
 function light(t,time,x,z,high,mode=0,overview=false){
  const m=time/60
  let sa=0,sb=0,f=0
  if(mode)sa=sb=mode-1
  else{
   const stops=[[0,2],[4.7,2],[5.45,3],[6.16,1],[7.9,0],[15.4,0],[17.65,1],[18.43,3],[19.54,2],[24,2]]
   for(let j=1;j<stops.length;j++)if(m<=stops[j][0]){
    let [a,i]=stops[j-1],[b,k]=stops[j];sa=i;sb=k;f=(m-a)/(b-a);f*=f*(3-2*f);break
   }
  }
  let A=skyColors[sa],B=skyColors[sb],mix=i=>A[i]+(B[i]-A[i])*f
  const color=(c,i)=>c.set(A[i]).lerp(new T.Color(B[i]),f)
  color(U.haze.value,0);color(U.topSky.value,1);color(sun.color,2);color(hemi.color,3)
  U.phase.value=mix(4);U.dusk.value=mix(5);U.blue.value=mix(6);U.lit.value=mix(7);U.t.value=t
  const w=U.dusk.value,q=U.lit.value
  let side=mode===1?.74:mode===2?-.75:mode?-.44:cos((m-6)*PI/12)
  U.sunDir.value.set(side,.74-.62*w-.21*U.blue.value,.53-w*1.55).normalize()
  // Broaden the sun shadow frustum aloft. Keep the near-field texel density on foot.
  const span=overview?550:high?Math.min(280,Math.max(112,Math.ceil(cam.position.y/32)*56)):76
  const shadowCam=sun.shadow.camera
  if(span!==shadowCam.right){
   Object.assign(shadowCam,{left:-span,right:span,top:span,bottom:-span,far:2.8*span+150})
   shadowCam.updateProjectionMatrix()
  }
  // Anchor the orthographic shadow projection to its texel grid while flying.
  const target=sun.target.position.set(overview?0:x,1,overview?60:z)
  const unit=2*span/sun.shadow.mapSize.x
  // Keep a sun-facing plane from sampling its own shadow as the footprint grows.
  sun.shadow.normalBias=unit*.63
  sun.shadow.bias=-unit*1.28/(shadowCam.far-shadowCam.near)
  const right=V(0,1,0).cross(U.sunDir.value).normalize()
  const up=U.sunDir.value.clone().cross(right)
  for(const axis of [right,up]){
   const coord=target.dot(axis)
   target.addScaledVector(axis,unit*Math.round(coord/unit)-coord)
  }
  sun.position.copy(U.sunDir.value).multiplyScalar(1.4*span+56).add(sun.target.position)
  sun.intensity=mix(8);hemi.intensity=mix(9)
  hemi.groundColor.set(0xddcbb7).lerp(new T.Color(0x535d91),q)
  world.fog.color.copy(U.haze.value);world.fog.density=overview?.00038:high?.00118:.00231
  if(distantRidge)distantRidge.visible=!overview
  glow.material.opacity=q*.65;glow.visible=q>.05;sky.position.copy(cam.position)
  bridgeGlow.visible=q>.05;bridgeGlow.material.opacity=q*.76;halos.visible=q>.05;halos.material.opacity=q;halos.count=0
  if(halos.visible){
   for(const [a,b] of data.lamps){
    if((x-a)**2+(z-b)**2>44000)continue
    let street=abs(a)>447||b>448||b< -331
    halos.put(a,ground(a,b)+(street?8.93:5.04),b,4.6,4.6,1,null,Math.atan2(cam.position.x-a,cam.position.z-b))
   }
   halos.instanceMatrix.needsUpdate=true
  }
  traffic(t,q)
  reflectWater(t,mode)
 }
 return {world,cam,renderer,light,quality,shadeMat,structures,scars}

}


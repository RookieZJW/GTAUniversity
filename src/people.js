import * as T from 'three'
import {createNaiwa,NAIWA} from './naiwa.js'
import {upperPoint,poseLimbs} from './gesture.js'
import {suit} from './avatars.js'
import {bridgePitch} from './nav.js'
import {pool,rand} from './world.js'
const {PI,cos,sin}=Math
// Elliptical cross sections for clothes, jaw, temples and the asymmetric hairline.
function loft(profile,cloth=false,hair=false){
 const points=[],indices=[],n=24
 profile.forEach(([y,w,d,offset=0],i)=>{
  for(let j=0;j<n;j++){
   const a=2*PI*j/n,fold=cloth?.005*sin(8*a+i*.37)+.003*cos(13*a-i*.8):0
   let h=y
   if(hair)h+=(.09*cos(a)+.009*sin(a*3)+.003*sin(a*9))*(1-i/(profile.length-1))
   points.push(sin(a)*(w+fold),h,cos(a)*(d+fold)+offset)
   if(i>0){
    const k=(i-1)*n+j,l=(i-1)*n+(j+1)%n
    indices.push(k,l,k+n,l,l+n,k+n)
   }
  }
 })
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setIndex(indices);geo.computeVertexNormals();return geo
}
export function people(parent,shadeMat){
 let mat=new T.MeshStandardMaterial({roughness:.79})
 mat.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 detailCoord;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndetailCoord=position;')
  sh.fragmentShader='varying vec3 detailCoord;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 thread=detailCoord*960.;
   float twill=sin(thread.x+thread.z)*sin(thread.y);
   diffuseColor.rgb*=1.+.062*twill*(1.-smoothstep(.7,3.,length(fwidth(thread))));
  `)
 }
 const coat=pool(parent,loft([[.896,.01,.01],[.912,.199,.141],[.942,.208,.14],[.967,.204,.137],[.992,.211,.148],[1.038,.193,.135],[1.12,.184,.127],[1.25,.206,.134],[1.346,.222,.142],[1.4,.241,.126],[1.444,.209,.112],[1.48,.112,.088],[1.49,.086,.084],[1.495,.002,.002]],true),mat,130,true)
 const heads=pool(parent,loft([[1.54,.018,.032,.057],[1.557,.055,.069,.039],[1.593,.081,.091,.024],[1.636,.098,.107,.013],[1.673,.1,.108,.009],[1.711,.1,.111,.005],[1.765,.092,.095],[1.796,.057,.063],[1.807,.001,.001]]),mat,130,true)
 const hairCaps=pool(parent,loft([[1.623,.096,.108,-.011],[1.643,.108,.127,-.009],[1.692,.114,.133,-.008],[1.756,.108,.126,-.009],[1.805,.078,.087,-.011],[1.828,.032,.046,-.009],[1.83,.001,.001]],false,true),mat,130,true)
 const sleeves=pool(parent,loft([[-.5,.06,.06],[-.465,.73,.78],[-.41,.83,.82],[-.35,.87,.88],[-.31,.84,.84],[-.265,.89,.9],[-.06,.93,.95],[.18,1,1],[.3,.99,1],[.415,.83,.84],[.47,.57,.66],[.5,.02,.02]],true),mat,500,true)
 const straps=pool(parent,loft([[1.128,.007,.007,.062],[1.17,.024,.011,.097],[1.27,.025,.012,.113],[1.371,.025,.013,.127],[1.44,.024,.013,.097],[1.47,.024,.012,.042],[1.473,.023,.011,-.032],[1.441,.023,.014,-.125]]),mat,265,true)
 const denim=pool(parent,loft([[-.5,.8,.78],[-.47,.87,.86],[-.41,.83,.82],[-.31,.87,.87],[-.2,.82,.86],[.06,.97,.96],[.28,.99,1],[.47,.9,.93],[.5,.88,.88]],true),mat,500,true)
 
 let spheres=pool(parent,new T.SphereGeometry(1,14,10),mat,5600,true),parts=pool(parent,new T.CylinderGeometry(.93,1,1,10),mat,3500,true)
 let boxes=pool(parent,new T.BoxGeometry(),mat,2400,true)
 let shades=pool(parent,new T.PlaneGeometry(),shadeMat.clone(),155)
 shades.material.opacity=.94
 let packs=[0x25464b,0x984d2e,0x55483f,0x272c39,0xaba58c],hair=[0x241e20,0x221d1c,0x402d26,0x181923,0x382521]
 let jackets=[0xebede3,0x385969,0xbba283,0x5c737f,0x984443,0x657979,0xe3c5ae,0x7986ab,0x534c61,0x395844,0xa1796b,0xbdd0d4]
 let skin=[0xeab796,0xe6b496,0xd59b72,0xf2c3a4]
 let naiwa
 function reset(){if(naiwa)naiwa.root.visible=false;for(let p of [spheres,parts,boxes,shades,coat,heads,hairCaps,denim,sleeves,straps])p.count=0}
 function paint(id,x,y,z,a,step,power,role='学生',near=true,seated=false,jump=0,shirtIndex=0,riding=false,throwing=0,avatar=0,t=0,armed=false,tumble=0,gesture=null,travel=null){
  const hero=id===0,formal=role!=='学生',girl=!hero&&id%3===1,S=hero?1:(.96+.023*(id%5))*(girl?.95:1)
  const shirt=hero?[0xefece0,0xd97241,0x437b75,0x293448][shirtIndex]:formal?(role==='校长'?0x222d39:0x647d8f):jackets[id%jackets.length]
  const pant=hero?0x344458:[0x313948,0x43403e,0x34536d,0x7d7971][id%4],face=skin[id%4],black=hair[id%5],pack=hero?0x24434a:packs[id%5]
  let h=y+jump+(riding?.102:0)+(.032*Math.abs(sin(step*1.01))*power-(seated?.41:0))*S
  const c=cos(a),s=sin(a)
  const tilt=riding?bridgePitch(x,z,a):0
  const slope=bridgePitch(x,z)
  let headTurn=0
  const raw=(p,u,v,l,w,H,d,col,pitch=0,roll=0,turn=0)=>{
   if(headTurn){
    const oldU=u
    u=u*cos(headTurn)+l*sin(headTurn)
    l=l*cos(headTurn)-oldU*sin(headTurn)
    turn+=headTurn
   }
   if(tilt){
    const cv=cos(tilt),sv=sin(tilt),up=v*cv-l*sv
    l=v*sv+l*cv;v=up;pitch+=tilt
   }
   p.put(x+S*(u*c+l*s),h+S*v,z+S*(l*c-u*s),w*S,H*S,d*S,col,a+turn,pitch,roll)
  }
  const put=(p,u,v,l,w,H,d,col,pitch=0,roll=0)=>{
   if(gesture){
    const pivot=avatar===1?.62:avatar>=2?1.12:.973
    ;[u,v,l]=upperPoint(gesture,pivot,u,v,l)
    pitch+=gesture.flex
   }
   if(tumble){const dy=v-.94;v=.94+dy*cos(tumble)-l*sin(tumble);l=l*cos(tumble)+dy*sin(tumble);pitch+=tumble}
   raw(p,u,v,l,w,H,d,col,pitch,roll)
  }
  const round=(...q)=>put(spheres,...q),tube=(...q)=>put(parts,...q),box=(...q)=>put(boxes,...q)
  if(hero&&avatar===NAIWA){
   naiwa??=createNaiwa(parent)
   naiwa.draw(x,y,z,a,step,power,t,jump,riding,throwing,armed,gesture,travel)
   naiwa.root.rotation.set(tilt,a,0,'YXZ')
   shades.put(x,y+.033,z,1.45,1.24,1,null,slope?0:a,-PI/2+slope)
   if(gesture)for(const j of [-1,1]){
    const u=j*(.236+gesture.wide*.366),v=-j*(.118*gesture.brace+.048*gesture.wide)
    shades.put(x+u*c+v*s,y+.032,z+v*c-u*s,.51,.55,1,null,a,-PI/2)
   }
   return
  }
  shades.put(x,y+.033,z,.96,.7,1,null,slope?0:a,-PI/2+slope)
  if(gesture&&avatar!==2){
   const rock=avatar===3,leaf=avatar===4
   const colors=avatar===0?[shirt,pant,face,0xeaeae1]:avatar===1?[0xffefd6,0xffefd6,0xffefd6,0xfca15c]:
    [rock?0x353747:leaf?0x286451:0xd8ebee,rock?0x191c2a:leaf?0x234538:0x243b60,rock?0xa96136:leaf?0x437856:0x294975,rock?0x373948:leaf?0x286451:0x536579]
   poseLimbs(gesture,avatar,raw,spheres,parts,...colors)
  }
  if(avatar){suit(avatar,{round,tube,box},step,power,t,armed,gesture,travel);return}
  const build=girl?.87:formal?1.06:.96+.035*(id%4)
  put(coat,0,0,0,build,1,1,shirt)
  round(0,.917,0,.184,.096,.127,pant)
  tube(0,1.511,0,.059,.144,.061,face)
  headTurn=hero||tumble?0:.18*sin(.83*t+id*13)+.049*cos(step)
  const blink=1-.92*Math.pow(Math.max(0,cos((1.38+id%4*.12)*t+id*2+1.25)),420)
  put(heads,0,0,0,girl?.96:1,1,1,face)
  put(hairCaps,0,0,0,girl?1.055:1,1,1,black)
  if(girl){
   round(0,1.607,-.095,.107,.184,.067,black,.09)
   if(id%2)round(0,1.469,-.166,.069,.147,.05,black,.26)
  }
  const sx=build*.218
  if(near){

   round(0,1.652,.119,.011,.029,.012,face,-.19)
   round(0,1.634,.126,.012,.008,.012,face)
   round(0,1.598,.117,.025,.004,.005,0xb57463)
   if(gesture)round(0,1.595,.119,.023,.018*gesture.open+.001,.008,0x582d23)
   for(const j of [-1,1]){
    round(j*.1,1.653,-.002,.014,.031,.02,face)
    round(j*.041,1.672,.106,.017,blink*.0065,.006,0xcac1b5,0,0)
    round(j*.037,1.672,.111,.0055,blink*.006*(1-.77*(gesture?.laugh||0)),.004,black)
    round(j*.043,1.69,.108,.023,.004,.006,black,0,-.14*j)
    if(formal&&id%2){
     round(j*.043,1.671,.119,.034,.019,.004,0x26262b)
     round(j*.043,1.671,.122,.031,.016,.003,0x545659)
     box(0,1.675,.122,.021,.003,.005,black)
    }
    round(j*.05,1.696,.104,.018,.0026,.005,black,0,-.17*j)
    if(blink>.85)round(j*.037+.001,1.674,.115,.0015,.00145,.001,0xe2ded5)
   }
  }
  headTurn=0
  if(near){
   tube(0,1.48,0,.105,.033,.092,formal?0xe3ded3:shirt)
   if(!formal&&id%4!==2){
    round(0,1.434,-.104,.175,.069,.103,shirt)
    for(const j of [-1,1])tube(j*.053,1.359,.146,.0035,.182,.004,0xe8e6df,0,-j*.09)
   }
   if(!formal&&id%4===2)box(0,1.193,.142,.009,.466,.009,formal?0xf0ede4:0x424342)
   for(const j of [-1,1]){
    if(!formal&&(hero||id%5!==0)){
     put(straps,.144*j*build,0,0,1,1,1,pack)
    }
   }
   if(!formal&&id%3===0)round(-.026,1.786,.047,.087,.038,.077,black,-.21,.16)
  }
  for(let j of [-1,1]){
   if(gesture)continue
   const m=sin(step)*j*power,lateral=-.099*m*(travel?.side||0)
   let up=seated?-1.52:-m*.7*(travel?.forward??1)-jump*.44,knee=seated?0:up+.065+Math.max(0,cos(step)*j)*power*.88+jump
   if(riding){
    const down=.914+.102-(.35+.15*j*cos(step)+.115),forward=.1+.15*j*sin(step)
    const center=Math.atan2(forward,down),spread=Math.acos(Math.min(1,Math.hypot(down,forward)/.83))
    up=-center-spread;knee=spread-center
   }
   let ky=.914-.42*cos(up),kz=-.42*sin(up),fy=ky-.41*cos(knee),fz=kz-.41*sin(knee)
   if(near)round(j*.097+lateral*.5,ky,kz,.076,.078,.082,pant)
   put(denim,j*.097+lateral*.25,(.914+ky)/2,kz/2,.096,.457,.105,pant,up,lateral*1.19)
   put(denim,j*.097+lateral*.75,(ky+fy)/2,(kz+fz)/2,.078,.445,.083,pant,knee,lateral*1.22)
   round(j*.097+lateral,fy-.021,fz+.049,.084,.065,.149,formal?0x312928:0xd8d7ce)
   if(near){
    const foot=j*.097+lateral
    round(foot,fy-.065,fz+.044,.083,.026,.145,formal?0x1e1918:0xc5c4bb)
    if(!formal){
     round(foot,fy+.016,fz+.058,.063,.046,.083,0xafaead)
     for(let k=0;k<3;k++)round(foot,fy+.062-k*.007,fz+.065+k*.019,.044,.005,.005,0xf4f1e9)
    }
   }
   let arm=m*.57-(seated?.55:0)-jump*.55,elbow=arm-.18-power*.51-(seated?.77:0)
   if(armed){arm=-.98;elbow=-1.91}
   if(riding){arm=-.78;elbow=-.985}
   if(throwing){arm=-.92-throwing*1.16;elbow=-1.95-throwing*.85}
   let by=1.39-.296*cos(arm),bz=-.296*sin(arm),wy=by-.26*cos(elbow),wz=bz-.26*sin(elbow)
   put(sleeves,j*sx*.94,(1.39+by)/2+.004,bz/2,.078,.415,.086,shirt,arm,j*.09)
   put(sleeves,j*sx,(by+wy)/2,(bz+wz)/2,.067,.342,.073,shirt,elbow)
   round(j*sx,wy-.037,wz,.042,.072,.04,face,elbow)
   if(near){
    round(j*(sx-.015),wy-.03,wz+.036,.024,.043,.019,face,elbow)
    tube(j*sx,wy+.024*cos(elbow),wz+.024*sin(elbow),.059,.036,.061,shirt,elbow)
    if(formal)round(j*.097+lateral,fy-.025,fz+.043,.084,.071,.157,0x372d29)
   }
  }
  if(!formal&&(hero||id%5!==0)){
   round(0,1.213,-.202,.179,.255,.118,pack);box(0,1.189,-.2,.286,.339,.177,pack)
   if(near){
    round(0,1.145,-.287,.157,.125,.074,pack)
    box(0,1.2,-.352,.29,.014,.014,0x18292d)
    box(0,1.323,-.299,.086,.059,.01,0xe1ad67)
    box(0,1.323,-.305,.048,.01,.006,0xa06743)
    box(.104,1.18,-.363,.015,.064,.017,0xe2c490)
    for(let j of [-1,1])box(j*.194,1.151,-.18,.052,.165,.13,pack)
   }
  }else if(formal){round(0,1.396,.119,.071,.079,.014,0xf1efea);box(0,1.317,.147,.028,.278,.008,0x873e40);round(0,1.448,.141,.021,.017,.012,0x762f32)}
 }
 function finish(){for(let p of [spheres,parts,boxes,shades,coat,heads,hairCaps,denim,sleeves,straps]){p.instanceMatrix.needsUpdate=true;if(p.instanceColor)p.instanceColor.needsUpdate=true}}
 return {reset,paint,finish}
}
export function crowd(way,route){
 const names=[...'周林许苏王赵刘沈韩孙杨丁李唐郑冯何陈陆程夏吴孟孙']
 const first='远舟,雨桐,星野,书航,一帆,明月,晓峰,泽宇,嘉欣,思远,南星,向阳,晨曦,小满,夏,可心,知行,予安,简宁,宁,子墨,乐言,嘉树,诗语,婉晴,清和,时安'.split(',')
 const loops=[
 [[5,149],[6,61],[35,57],[39,152]],[[6,147],[7,68],[-8,57],[-6,146]],
 [[-6,55],[1,-47],[-58,-48],[-67,51]],[[6,145],[8,388],[-8,390],[-8,145]],
 [[-40,159],[-40,244],[-143,244],[-148,70],[-37,69]],
 [[-315,48],[-323,-187],[-238,-201],[-235,38]],
 [[-270,-57],[-277,17],[-148,69],[-231,70]],
 [[-226,-44],[-230,-218],[-58,-224],[-54,-50]],
 [[-221,61],[-303,154],[-302,321],[-141,325],[-147,80]],
 [[52,243],[129,242],[139,65],[48,68]],
 [[-300,61],[-57,61],[-42,12],[-198,-16]],
 [[-409,67],[-310,64],[-312,-196],[-412,-211]]
 ]
 let paths=loops.map(pts=>{
  let q=[]
  for(let i=0;i<pts.length;i++)q.push(...route(pts[i],pts[(i+1)%pts.length]))
  return q
 })
 let result=[]
 for(let id=1;id<=102;id++){
  let special=id<=6,role=id===1?'校长':id===2||id===3||id%13===0?'老师':'学生'
  let name=id===1?'顾校长':role==='老师'?names[id%names.length]+'老师':names[(id*7)%names.length]+first[(id*11)%first.length]
  let path=paths[(id-7+12)%12]
  if(special)path=[[[14,57],[16,57]], [[-41,184],[-38,184]], [[-99,-65],[-104,-66]], [[-278,-55],[-274,-55]], [[-374,49],[-369,49]], [[-5,92],[-7,86]]][id-1]
  let index=special?0:Math.floor(rand()*path.length),[x,z]=path[index]
  result.push({x,z,id,name,role,path,index:(index+1)%path.length,a:PI,speed:1.1+rand()*.67,step:id,pause:rand()*4})
 }
 return result
}

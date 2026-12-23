import * as T from 'three'
import {upperPoint,handTargets} from './gesture.js'

// The supplied front and profile views define a single pear-shaped surface.
// All dimensions below use the same metres and local +Z forward axis as the player.
export const NAIWA=6
const {sin,cos,PI,sqrt,abs,max,min}=Math
const mix=(a,b,t)=>a+(b-a)*t
function smooth(x){x=max(0,min(1,x));return x*x*(3-2*x)}
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const color=h=>new T.Color(h)
function spline(points,u){
 const p=u*(points.length-1),i=min(points.length-2,Math.floor(p)),t=p-i
 const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(i+2,points.length-1)]
 return b.map((v,k)=>v+.5*t*((c[k]-a[k])+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k]))))
}
function group(parent,name){
 const obj=new T.Group();parent.add(obj);obj.name=name;return obj
}
function mesh(parent,name,geometry,material){
 const obj=new T.Mesh(geometry,material)
 obj.name=name;obj.castShadow=obj.receiveShadow=true;parent.add(obj);return obj
}
const sphere=new T.SphereGeometry(1,32,20)
function oval(p,name,m,x,y,z,w,h,d){
 const obj=mesh(p,name,sphere,m)
 obj.scale.set(w,h,d);obj.position.set(x,y,z);return obj
}
function surface(rows,cols){
 const g=new T.BufferGeometry(),N=(rows+1)*cols,ix=[]
 const coords=new T.BufferAttribute(new Float32Array(3*N),3)
 const rgb=new T.BufferAttribute(new Float32Array(3*N),3)
 g.setAttribute('position',coords);g.setAttribute('color',rgb)
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const a=i*cols+j,b=i*cols+(j+1)%cols
  ix.push(a,b,a+cols,b,b+cols,a+cols)
 }
 g.setIndex(ix)
 return {g,coords,rgb}
}
// Drops smoothly from the crown through the neck to the broad lower belly.
// Each row gives height, half-width, front-to-back radius and forward offset.
const outline=[
 [.548,.001,.001,.018],[.556,.106,.113,.018],[.59,.219,.227,.018],
 [.66,.339,.345,.017],[.765,.425,.436,.017],[.886,.478,.488,.018],
 [1.035,.489,.502,.02],[1.18,.46,.469,.022],[1.31,.414,.408,.019],
 [1.425,.371,.35,.009],[1.52,.325,.31,.004],[1.61,.277,.268,.012],
 [1.703,.244,.239,.044],[1.792,.226,.216,.082],[1.876,.211,.201,.109],
 [1.935,.18,.174,.122],[1.978,.128,.13,.128],[2.003,.073,.077,.129],
 [2.012,.001,.001,.129]
]
function torso(){
 const rows=162,cols=160,{g,coords,rgb}=surface(rows,cols)
 const honey=color(0xf1a333),lemon=color(0xffeb59),butter=color(0xffdc4c)
 const ivory=color(0xffe9b8),shade=color(0xe4b978)
 for(let i=0;i<=rows;i++){
  const [y,w,d,z0]=spline(outline,i/rows)
  for(let j=0;j<cols;j++){
   const a=j*PI*2/cols,s=sin(a),f=cos(a),x=s*w
   // The pale bib follows the stomach and softens towards the lower edge.
   const radius=(x/.414)**2+((y-1.113)/.321)**2
   const bib=smooth((1.093-radius)/.208)*smooth((f-.25)*6)
   const tan=smooth((y-.66)/1.09)
   const c=honey.clone().lerp(butter,tan).lerp(lemon,smooth((y-1.62)*2.35))
   c.lerp(shade.clone().lerp(ivory,smooth((y-.76)/.54)),bib)
   const neck=Math.exp(-(((y-1.699)/.112)**2))*max(0,f)
   const armpit=Math.exp(-(((y-1.235)/.225)**2))*abs(s)**5
   c.multiplyScalar((1-.108*neck-.21*armpit)*(.71+.29*smooth((y-.54)*3)))
   const occlusion=Math.exp(-(((y-1.097)/.066)**2)-(((abs(x)-.213)/.154)**2))*max(0,f)
   c.multiplyScalar(1-.11*occlusion)
   const k=i*cols+j
   coords.setXYZ(k,x,y,z0+d*f+.004*bib)
   rgb.setXYZ(k,c.r,c.g,c.b)
  }
 }
 g.computeVertexNormals()
 return g
}
const bodyGeo=torso()
// Project a crescent-shaped laughing mouth onto the existing curved face.
function expression(upper){
 const face=group(upper,'笑脸')
 const bands=[]
 for(const [name,tone] of [['笑口',0x261720],['上齿',0xfffae8],['下齿',0xf4e6d1],['舌尖',0xb64a53]]){
  const g=new T.BufferGeometry(),indices=[],pos=new T.BufferAttribute(new Float32Array(41*7*3),3)
  for(let i=0;i<40;i++)for(let k=0;k<6;k++){
   const a=i*7+k;indices.push(a,a+7,a+1,a+7,a+8,a+1)
  }
  g.setIndex(indices);g.setAttribute('position',pos)
  const obj=mesh(face,name,g,new T.MeshLambertMaterial({color:tone,side:T.DoubleSide}))
  obj.castShadow=false;obj.frustumCulled=false;bands.push({pos,g})
 }
 const profile=y=>{
  let i=1;while(i<outline.length-1&&outline[i][0]<y)i++
  const a=outline[i-1],b=outline[i]
  return a.map((v,k)=>mix(v,b[k],(y-a[0])/(b[0]-a[0])))
 }
 return strength=>{
  face.visible=strength>.05
  if(!face.visible)return
  bands.forEach(({pos,g},n)=>{
   for(let j=0;j<=40;j++){
    const u=(j/20-1)*[1,.88,.69,.51][n],x=(.092+.042*strength)*u
    const top=1.749+.014*u*u+.027*strength
    const gap=(.011+.153*strength)*(1-u*u)**.8
    for(let k=0;k<=6;k++){
     const f=k/6
     let y=top-gap*[f,.059+f*.121,.855+f*.071,.733+f*.109][n]
     const [,w,r,z]=profile(y)
     pos.setXYZ(j*7+k,x,y,z+sqrt(max(0,1-(x/w)**2))*r+.006+n*.002)
    }
   }
   pos.needsUpdate=true;g.computeVertexNormals()
  })
 }
}

// Loft each limb around an animated centreline. Transport a local axis between
// sections so arms can bend across the belly without visible ball joints.
function limb(root,name,material,stops){
 const n=32,m=20,{g,coords,rgb}=surface(n,m)
 const o=mesh(root,name,g,material);o.frustumCulled=false
 coords.setUsage(T.DynamicDrawUsage)
 for(let i=0;i<=n;i++){
  const u=i/n
  let j=1;while(j<stops.length-1&&u>stops[j][0])j++
  const [a,A]=stops[j-1],[b,B]=stops[j]
  let c=color(A).lerp(color(B),smooth((u-a)/(b-a)))
  for(let k=0;k<m;k++)rgb.setXYZ(i*m+k,c.r,c.g,c.b)
 }
 const u=vec(),v=vec(),axis=vec()
 return points=>{
  // Corner cutting keeps the inside of thick elbows and knees from folding over.
  const curve=[points[0]]
  for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j]
   for(let f of [.25,.75])curve.push(a.map((v,k)=>mix(v,b[k],f)))
  }
  curve.push(points.at(-1))
  const path=Array.from({length:n+1},(_,i)=>spline(curve,i/n))
  u.set(1,0,0)
  for(let i=0;i<=n;i++){
   const [x,y,z,r]=path[i],a=path[max(0,i-1)],b=path[min(i+1,n)]
   axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
   if(abs(axis.dot(u))>.992)u.set(0,0,1)
   u.addScaledVector(axis,-axis.dot(u)).normalize()
   v.crossVectors(axis,u)
   for(let k=0;k<m;k++){
    const A=PI*2*k/m,h=r*cos(A),l=r*sin(A)
    coords.setXYZ(i*m+k,x+h*u.x+l*v.x,y+h*u.y+l*v.y,z+h*u.z+l*v.z)
   }
  }
  coords.needsUpdate=true;g.computeVertexNormals()
 }
}

export function createNaiwa(parent){
 const root=group(parent,'奶娃'),upper=group(root,'身躯')
 const velvet=new T.MeshStandardMaterial({vertexColors:true,roughness:.82})
 velvet.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 nap;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnap=position;')
  sh.fragmentShader='varying vec3 nap;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   float fibre=fract(sin(dot(floor(nap*640.),vec3(33.37,7.23,16.47)))*9531.);
   float closeUp=1.-smoothstep(.002,.009,length(fwidth(nap)));
   outgoingLight*=1.+(fibre-.5)*.105*closeUp;
   outgoingLight+=diffuseColor.rgb*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.)*.13;
   #include <opaque_fragment>`)
 }
 const matte=h=>new T.MeshStandardMaterial({color:h,roughness:.82})
 const shiny=h=>new T.MeshPhongMaterial({color:h,shininess:22,specular:0x212119})
 const lid=matte(0xf0da55),iris=shiny(0x78ae57),olive=matte(0x658c38),pupil=shiny(0x090f0a)
 const mouthMat=matte(0x643d26),palm=matte(0x785527),finger=matte(0x674721),nail=matte(0x5a411f)
 const glint=new T.MeshBasicMaterial({color:0xfffadd})
 const torsoMesh=mesh(upper,'头颈与肚皮',bodyGeo,velvet)
 let bendMesh
 // A smooth weight field around the waist leaves the belly facing forward while
 // the neck follows the full laugh. Each pose is sampled from the neutral surface.
 function bend(flex){
  if(!flex){torsoMesh.geometry=bodyGeo;return}
  if(!bendMesh) bendMesh=bodyGeo.clone()
  torsoMesh.geometry=bendMesh
  const src=bodyGeo.attributes.position.array,out=bendMesh.attributes.position
  for(let row=0;row<=162;row++){
   const start=row*160,end=start+160,dy=src[start*3+1]-1
   const a=-flex*.83*(1-smooth((dy+.319)/.94)),c=cos(a),s=sin(a)
   for(let j=start;j<end;j++){
    const i=j*3,z=src[i+2]
    out.setXYZ(j,src[i],1+dy*c-z*s,dy*s+z*c)
   }
  }
  out.needsUpdate=true;bendMesh.computeVertexNormals()
 }
 const smile=[]
 for(let i=-10;i<=10;i++){
  const k=i*.1
  smile.push(vec(k*.087,1.744+.009*k*k,.297-.016*k*k))
 }
 const mouth=new T.TubeGeometry(new T.CatmullRomCurve3(smile),24,.0048,8,false)
 const smileMesh=mesh(upper,'微笑',mouth,mouthMat),laughFace=expression(upper)
 const sets=[]
 for(let s of [-1,1]){
  const side=s>0?'左':'右'
  const eye=group(upper,side+'眼')
  eye.position.set(s*.126,1.868,.249);eye.rotation.y=s*.55;eye.rotation.x=-.055
  oval(eye,'眼周',lid,0,0,.001,.073,.071,.024)
  oval(eye,'外虹膜',olive,0,0,.009,.059,.060,.021)
  oval(eye,'绿眼睛',iris,0,.002,.014,.055,.057,.019)
  oval(eye,'瞳孔',pupil,-s*.006,-.003,.030,.030,.034,.010)
  oval(eye,'高光',glint,-.013,.011,.039,.0041,.0041,.002)
  const lidCurve=new T.CatmullRomCurve3(Array.from({length:9},(_,i)=>vec((i-4)*.013,.014-.0012*(4-i)**2,.007-.00095*(i-4)**2)))
  const closed=mesh(upper,'笑眼',new T.TubeGeometry(lidCurve,14,.0075,7,false),mouthMat)
  closed.position.set(.126*s,1.861,.271);closed.rotation.y=s*.55
  const arm=limb(root,side+'臂',velvet,[[0,0xffec6c],[.33,0xffdf57],[.66,0xfbc243],[.78,0xe8a534],[.97,0x805c27],[1,0x755023]])
  const leg=limb(root,side+'腿',velvet,[[0,0xd69531],[.36,0xf8b633],[.65,0xe4a32d],[.88,0x92601e],[1,0x765322]])
  const hand=group(root,side+'手')
  oval(hand,'手掌',palm,0,0,0,.078,.074,.051)
  for(let i=0;i<4;i++){
   const f=oval(hand,'手指 '+(i+1),finger,-s*(.06+.012*sin(i*.96)),.043-i*.029,.012,.055-i*.002,.018,.023)
   f.rotation.z=s*(i-1.5)*.076
  }
  oval(hand,'拇指',palm,-s*.017,.056,-.012,.053,.026,.032).rotation.z=-s*.4
  const foot=group(root,side+'脚')
  oval(foot,'脚掌',palm,0,-.031,.048,.093,.054,.151)
  oval(foot,'脚跟',palm,0,-.012,-.024,.078,.071,.077)
  for(let i=-1;i<=1;i++)oval(foot,'脚趾 '+(i+2),i?finger:nail,.053*i,-.047,.151-.012*abs(i),.036,.035,.066-.009*abs(i))
  sets.push({s,eye,closed,hand,foot,arm,leg})
 }
 root.visible=false
 function draw(x,y,z,yaw,step,power,t,jump=0,ride=false,throwing=0,armed=false,g=null,travel=null){
  root.visible=true;root.position.set(x,y+jump,z);root.rotation.y=yaw
  const cycle=sin(step),moving=min(1,power*1.55),gait=ride?0:moving
  const bounce=ride?.365:.046*abs(cycle)*power+.005*sin(t*2.68)
  const lean=ride?-.107:0,sideShift=.029*gait*cos(step)
  upper.position.set(sideShift,bounce,lean)
  upper.scale.y=1+.0046*sin(2.67*t)
  upper.rotation.x=g?.flex||0
  bend(upper.rotation.x)
  laughFace(g?.open||0);smileMesh.visible=!g||g.open<=.05
  if(g)upper.position.set(...upperPoint(g,1,0,0,0))
  const blink=1-.93*Math.exp(-((((t+.2)%4.17-3.97)/.063)**2))
  const greet=(!armed&&!ride&&!throwing&&!jump)?(1-moving)*smooth((sin(t*.84-1.52)-.61)/.29):0
  for(let {s,eye,closed,hand,foot,arm,leg} of sets){
   closed.visible=!!g&&g.laugh>.65;eye.visible=!closed.visible
   eye.scale.y=blink*(1-.9*(g?.laugh||0))
   if(g){
    const {palm:p,brace:w,grab:h}=g
    const X=s*(.236+g.wide*.366),H=.084+g.step*.113,F=-s*(.118*w+.048*g.wide)
    foot.position.set(X,H,F);foot.rotation.set(0,s*(.37+w*.48),0)
    const K=X*.87+s*.083*w
    leg([[s*.172,.856-g.drop,g.shift,.077],[s*.214,.687-g.drop,g.shift,.182],
     [K*.85,.508-.127*w,.126+F,.159],[K,.387-.098*w,.133+F,.132],
     [X,.224,.05+F,.079],[X,H+.012,F,.057],[X,H-.014,F,.022]])
    const {root:R,elbow:E,hand:D}=handTargets(g,s,1,1.443,.319,.499,.673)
    if(h>.001){
     const bendPose={...g,flex:g.flex*.44}
     const P=upperPoint(bendPose,1,s*.197,1.065,.497),L=upperPoint({...g,flex:g.flex*.6},1,s*.502,1.104,.203)
     for(let i=0;i<3;i++){D[i]=mix(D[i],P[i],h);E[i]=mix(E[i],L[i],h)}
    }
    const mid=(a,b,u,r)=>[...a.map((v,j)=>mix(v,b[j],u)),r]
    arm([[R[0]*.67,R[1],R[2],.084],[...R,.13],mid(R,E,.52,.132),[...E,.136],mid(E,D,.39,.119),mid(E,D,.8,.084),[...D,.061]])
    hand.position.set(...D)
    hand.rotation.set(g.flex*(1-.56*h),s*mix(.29,1.11,1-h)*(1-p)+.49*p,s*mix(-1.36*(1-h)-.1,s<0?-2.01:-.51,p),'YXZ')
    hand.scale.set(s>0?1-.32*p:1+.39*p,1+(s<0?p*.27:0),1+p*.14)
    continue
   }
   hand.scale.set(1,1,1)
   const pace=cycle*s*power,kick=max(0,-s*cos(step))*power
   const H=ride?.455+.15*s*cos(step):.084+.213*kick+.07*jump
   const lateral=-.196*pace*(travel?.side||0)
   const F=ride?.063+.15*s*cycle:.325*pace*(travel?.forward??1)-.13*jump
   const X=ride?.201:.236+.019*gait+s*lateral
   foot.position.set(s*X,H,F)
   foot.rotation.set(.19*kick,s*(ride?.05:.37-.21*gait),0,'YXZ')
   const knee=ride?.29+.06*s*sin(step):.071+.55*F+.153*kick
   const mid=ride?.823+.075*s*cos(step):.398+.45*(H-.084)
   const spread=ride?.311:.235+.035*gait+s*lateral*.49
   leg([[s*.196+sideShift,.824+bounce,lean,.066],[s*.215+sideShift,.672+bounce,lean,.168],
    [s*spread,mid+.132,knee*.67,.151],[s*spread,mid,knee,.122],
    [s*X,(mid+H)*.5,F*.53+knee*.47,.079],[s*X,H+.017,F,.051],[s*X,H-.024,F,.03]])
   let ex=.512,ey=1.145+bounce,ez=.213+lean,hx=.188,hy=1.102+bounce,hz=.496+lean
   let handYaw=.37,rz=-.115,rx=0
   if(ride){
    ex=.46;ey=1.40;ez=.182;hx=.307;hy=1.154;hz=.407;handYaw=1.18;rz=.22
   }else if(throwing){
    ex=.433;ey=1.272+.64*throwing;ez=.254
    hx=s<0?.403:-.118;hy=1.38+.716*throwing;hz=.554;rz=-.94;handYaw=.6
   }else if(armed){
    ex=.527;ey=1.087;ez=.211;hx=s<0?.501:.224;hy=s<0?1.19:1.118;hz=s<0?.60:.49;handYaw=s<0?1.24:.37;rz=-.19
   }else{
    const stride=min(1,gait+jump)
    ex+=.087*stride;ey+=stride*.048;ez-=.225*pace
    hx=mix(hx,.541,stride);hy+=.062*stride+.135*jump;hz-=pace*.35+.202*stride
    handYaw+=.89*stride;rz-=.32*stride
    if(s===1&&greet>0){
     const w=greet
     ex=mix(ex,.587,w);ey=mix(ey,1.39,w);ez=mix(ez,.082,w)
     hx=mix(hx,.822+.06*cos(7.2*t),w);hy=mix(hy,1.659+.038*sin(7.2*t),w);hz=mix(hz,.182,w)
     rz=mix(rz,-2.04+.29*sin(7.2*t),w);handYaw=mix(handYaw,.04,w)
    }
   }
   const sx=.287*s+sideShift,sy=1.453+bounce,sz=.019+lean
   ex=ex*s+sideShift;hx=hx*s+sideShift
   arm([[sx*.73,sy+.014,sz,.07],[sx,sy-.05,sz,.126],
    [mix(sx,ex,.64),mix(sy,ey,.52),mix(sz,ez,.40),.128],
    [ex,ey,ez,.126],[mix(ex,hx,.34),mix(ey,hy,.32)-.028,mix(ez,hz,.46),.114],
    [mix(ex,hx,.74),mix(ey,hy,.72)-.007,mix(ez,hz,.81),.086],
    [hx,hy,hz,.058]])
   hand.position.set(hx,hy,hz)
   hand.rotation.set(rx,s*handYaw,s*rz,'YXZ')
  }
 }
 return {root,draw}
}

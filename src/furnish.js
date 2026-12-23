// All rooms use metres. The south vestibule, door and clear central aisle
// follow the same coordinates for the walk camera and the Blender export.
export function entrances(data,places){
 const doors=places.filter(p=>['lib','class','lab','shop','home','food','hall','arena','eastQuad'].includes(p.id)).map(p=>({...p,r:p.r+2}))
 for(const [name,x,y,z] of data.signs){
  if(y<2||y>5.5)continue
  const id=/宿舍|春华苑/.test(name)?'home':/教学楼|尚德楼|立德楼|明德楼|崇德楼/.test(name)?'class':/实验楼|实训中心/.test(name)?'lab':/训练馆/.test(name)?'arena':/活动中心/.test(name)?'hall':/图 *书 *馆/.test(name)?'lib':null
  if(id)doors.push({id,name:name.replaceAll(' ',''),x,z:z+2,r:7})
 }
 return doors
}
export const types=['lib','class','lab','food','home','shop','hall','arena','eastQuad']
export function furnish(type){
 const boxes=[],panels=[],visitors=[],walls=[]
 const plan={boxes,panels,visitors,walls}
 const arena=type==='arena',hall=type==='hall',home=type==='home',shop=type==='shop',lib=type==='lib',food=type==='food',lab=type==='lab',studio=type==='eastQuad'
 const W=arena?12:home?5.5:shop?7:lib||food||hall?10:8
 const D=arena?19:lib?13:home?8:shop?6.5:10,H=arena?10:hall?6:lib?5.4:home?3.35:4.1
 Object.assign(plan,{W,D,H})
 const dark=0x30383c,metal=0x777e7b,wall=0xe5e2da,oak=0xb68960,white=0xf3f2ea,red=0x884036,green=0x23483e,blue=0x365465
 const b=(x,y,z,w,h,d,c=wall,m=0)=>boxes.push([x,y,z,w,h,d,c,m])
 const stop=(x,z,w,d)=>walls.push([x,z,w,d])
 const sign=(x,y,z,w,h,text,c=green,rot=0)=>panels.push([x,y,z,w,h,text,c,rot])
 const person=(id,x,z,angle=0,sit=false,role='学生')=>visitors.push([id,x,z,angle,sit,role])
 let seed=173
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const tones=[0xc7b68b,0x405974,0xa05b42,0x748871,0x7b4440,0xd8d0b9,0x3f5256]
 function pot(x,z){
  stop(x,z,.6,.6)
  b(x,.3,z,.47,.6,.47,0xc6b8a5)
  b(x,.6,z,.51,.08,.51,dark)
  for(let k=0;k<15;k++){
   const a=k*2.4,r=.12+rnd()*.27,h=.64+rnd()*.7
   b(x+Math.cos(a)*r*.43,.6+h/2,z+Math.sin(a)*r*.43,.028,h,.028,0x59653b)
   b(x+Math.cos(a)*r,.6+h,z+Math.sin(a)*r,.32,.15+rnd()*.17,.27,k%2?0x426140:0x627345,5)
  }
 }
 function seat(x,z,c=oak){
  b(x,.463,z,.48,.056,.46,c,1);b(x,.73,z+.2,.49,.36,.06,c,1)
  for(const i of [-1,1]){
   b(x+i*.2,.22,z-.16,.037,.44,.036,dark)
   b(x+i*.2,.38,z+.16,.039,.75,.036,dark)
  }
 }
 function screen(x,z){
  b(x,1,z,.047,.41,.054,dark)
  b(x,.804,z,.34,.023,.21,dark)
  b(x,1.22,z,.79,.45,.057,dark)
  b(x,1.22,z+.031,.75,.395,.01,0x152d40,3)
  for(let i=0;i<8;i++)b(x-.16+rnd()*.043,1.346-i*.036,z+.04,.115+.18*rnd(),.011,.01,i%3?0x94c6cc:0xefac6d,3)
  b(x,.804,z+.29,.45,.029,.133,dark);b(x+.32,.804,z+.3,.076,.04,.12,dark,5)
 }
 function desk(x,z,w,kind){
  stop(x,z+.3,w+.02,1.56)
  b(x,.748,z,w,.081,.86,oak,1)
  b(x,.69,z,w-.14,.063,.74,dark)
  for(let i of [-1,1]){
   for(let j of [-1,1])b(x+i*(w*.5-.12),.34,z+j*.31,.065,.69,.065,dark)
   const X=x+i*w*.25
   seat(X,z+.72,kind==='lab'?blue:oak)
   if(kind==='lab'||kind==='eastQuad')screen(X,z-.17)
   else if(kind==='food'){
    b(X,.81,z,.56,.038,.39,0x799a97)
    for(let k=0;k<3;k++)b(X-.18+k*.18,.85,z,.152,.068,.29,[0xd6a75b,0x719357,white][k],5)
   }else{
    b(X,.816,z,.42,.048,.28,tones[Math.floor(rnd()*tones.length)])
    b(X,.849,z,.41,.022,.27,white)
    b(X+.12,.866,z,.016,.014,.21,blue)
   }
  }
  if(kind==='lib'){
   b(x,1.021,z-.31,.035,.49,.035,dark)
   b(x,1.26,z-.31,w*.86,.07,.12,green);b(x,1.216,z-.31,w*.84,.025,.102,0xffe8b9,3)
  }
 }
 function shelves(x,z,w,count,products=false){
  stop(x,z,w,.55)
  b(x,.08,z,w,.16,.56,dark)
  for(const side of [-1,1])b(x+side*(w/2-.029),count*.19+.13,z,.058,count*.38+.19,.5,oak,1)
  for(let row=0;row<=count;row++){
   const y=.17+row*.38
   b(x,y,z,w,.046,.52,products?white:oak,1)
   if(row===count)break
   let u=-w/2+.065
   while(u<w/2-.2){
    let width=products?.16:.037+rnd()*.075,h=.165+.15*rnd(),X=x+u+width/2
    b(X,y+.024+h/2,z,width,h,.37,tones[Math.floor(rnd()*7)])
    if(rnd()>.45)b(X,y+.09,z+.19,width*.81,.043,.012,white)
    u+=width+.007
   }
  }
 }
 // real window openings along both sides, suspended strip lights and skirting
 b(0,-.075,0,2*W,.15,2*D,arena?0xba8754:home?0xbc976f:0xb4b5ae,arena||home?1:2)
 b(0,H+.1,0,2*W,.2,2*D,0xdad8ce,4)
 for(const s of [-1,1]){
  b(0,H/2,s*D,W*2,H,.18,wall)
  b(0,.114,s*(D-.105),2*W,.218,.067,dark)
  b(s*W,.405,0,.27,.81,D*2,wall)
  b(s*W,H-.29,0,.33,.58,D*2,wall)
  b(s*(W-.16),.82,0,.44,.074,D*2,0xbbb9b0)
  b(s*(W-.17),.1,0,.08,.2,2*D,dark)
  for(let j=0;j<=2*D;j++){
   const x=s*(W-.04),z=j-D
   b(x,H*.5,z,.19,H,.074,dark)
   if(j%5===0)b(x-s*.21,H*.5,z,.43,H,.43,wall)
  }
  for(const y of [1.04,H-.98])b(s*(W-.05),y,0,.17,.07,D*2,dark)
  for(let k=0;k<4;k++)b(s*(W-.225),H-.62-.093*k,0,.145,.026,2*D,0xb9ae94)
  for(let j=-D+1;j<D;j+=4){
   b(s*(W-.33),H/2,j,.16,H,.31,0xc0b8a6)
   for(let k=0;k<5;k++)b(s*(W-.35-.038*(k%2)),H*.49,j-.32+.14*k,.12,H*.91,.14,0xd5cbbb)
  }
 }
 for(let z=-D+2;z<D;z+=3.7){
  b(0,H-.11,z,2*W,.21,.29,0xb5b2ab)
  for(let x=-W+2.25;x<W-1;x+=4.45){
   b(x,H-.31,z,2.33,.17,.38,metal);b(x,H-.406,z,2.23,.03,.32,0xfff2d9,3)
  }
 }
 b(0,1.36,D-.17,2.62,2.72,.18,dark)
 for(let s of [-1,1]){
  b(s*.635,1.315,D-.27,1.236,2.6,.05,oak,1)
  b(s*.635,1.73,D-.304,.72,1.08,.02,blue)
  b(s*.121,1.13,D-.36,.05,.56,.067,metal)
 }
 sign(0,2.97,D-.23,1.26,.32,'安全出口   EXIT',green,Math.PI)
 if(lib){
  for(const s of [-1,1]){
   for(const z of [-9,-6,-3,0,3,6]){
    shelves(s*5.48,z,3.62,6)
    desk(s*2.04,z,2.47,'lib')
    if(z%2===0)person(11+z+s*6,s*2.04+.61,z+.73,Math.PI,true)
   }
   for(let j=0;j<13;j++)b(s*(1.78+j*.49),H/2,-D+.18,.17,H,.26,oak,1)
   pot(s*7.9,9.73)
  }
  sign(0,3.22,-D+.36,5.62,.91,'图 书 馆     /     综合阅览室')
  for(let s of [-1,1]){
   b(s*2.79,4.43,1.93,.027,1.84,.027,dark)
   sign(s*2.79,3.09,2,2.75,.54,s>0?'T   工业技术':'I    文 学')
  }
 }else if(home){
  // four loft beds and desks in two bays, wardrobe and wash area at the entrance
  for(const s of [-1,1]){
   for(let i=0;i<2;i++){
    const z=-5.6+3.23*i,x=s*2.32
    stop(x-s*.22,z,2.04,2.74)
    for(const t of [-1,1])for(const a of [-1,1])b(x+t*.62,1.212,z+a*1.28,.071,2.42,.071,metal)
    b(x,1.87,z,1.3,.15,2.62,oak,1);b(x,2.018,z,1.238,.17,2.54,white)
    b(x,2.17,z-.88,1.01,.16,.62,0xebe7dd,5)
    b(x,2.24,z+.48,1.24,.284,1.51,s>0?blue:0x567361)
    for(let j=0;j<3;j++)b(x,2.385,z+.07+.28*j,1.24,.021,.028,0x9faeae)
    for(let y of [2.2,2.43])b(x-s*.635,y,z-.36,.045,.042,1.84,metal)
    for(let j=0;j<8;j++)b(x-s*.69,.23+j*.24,z+.97,.092,.039,.52,dark)
    b(x,.75,z,1.218,.08,2.48,oak,1)
    b(x,.899,z-1,1.26,1.79,.44,0x936849,1)
    screen(x,z-.42);seat(x,z+.38)
   }
   b(s*3.39,1.28,2.42,2.9,2.56,.78,oak,1);stop(s*3.39,2.42,2.9,.8)
   for(let k=0;k<4;k++){
    b(s*(2.32+k*.71),1.28,2.83,.68,2.48,.052,0xd5c4a7)
    b(s*(2.51+k*.71),1.18,2.89,.044,.27,.056,dark)
   }
   b(s*3.49,H/2,4.1,4.02,H,.19,wall);stop(s*3.49,4.1,4.02,.2)
  }
  sign(0,2.51,-D+.11,2.1,.43,'春华苑   ·   四人寝')
 }else if(shop){
  for(const x of [-4.1,-1.84,1.84,4.1])for(const z of [-2.86,.34,3.58])shelves(x,z,1.81,4,true)
  b(0,.52,-5,10,1.04,.98,oak,1);stop(0,-5,10,.98)
  sign(0,2.76,-D+.11,4,.67,'校园便利店      收银处')
  person(11,0,-5.93)
 }else if(food){
  for(let j=-2;j<=2;j++){
   const x=j*3.42
   b(x,1.65,-8.95,3.36,3.3,.46,j%2?red:green)
   sign(x,2.9,-8.68,3.3,.69,['早餐面点','豫味小炒','自选快餐','砂锅米线','饮品'][j+2],j%2?red:green)
   b(x,.56,-6.85,3.41,1.12,.86,0xb2aba0,2)
   b(x,1.14,-6.85,3.41,.08,.96,white)
   b(x,1.82,-6.85,3.41,.086,.57,metal)
   for(const s of [-1,1])b(x+s*1.58,1.46,-6.85,.042,.89,.06,dark)
   for(let k=0;k<6;k++)b(x-1.36+k*.54,1.245,-6.8,.48,.112,.54,tones[k],5)
   person(7+j,x,-7.84)
  }
  stop(0,-7.85,17.16,3.1)
  for(const x of [-6.12,-2.3,2.3,6.12])for(let i=0;i<4;i++){
   const z=-3.5+i*2.86;desk(x,z,2.72,'food')
   if(rnd()>.25)person(i*13+Math.round(x+10),x-.68,z+.72,Math.PI,true)
  }
 }else if(hall){
  b(0,.32,-7.23,17,.64,5.42,0x996342,1);stop(0,-7.23,17,5.42)
  for(let i=-32;i<=32;i++)b(i*.28,2.99,-9.54,.28,5.96,.41+.08*Math.cos(i*2),i%2?0x742127:0x922c2e)
  sign(0,3.42,-9.23,9.1,2.9,'校园摄影展    /    鹤壁',0x203c53)
  b(-4.95,1.21,-5.95,1.34,1.14,.74,oak,1)
  for(let z=-2.7;z<7;z+=1.34)for(let s of [-1,1]){
   stop(s*4.26,z,6.2,.65)
   for(let i=0;i<9;i++)seat(s*(1.5+i*.69),z,red)
  }
 }else if(arena){
  for(const x of [-7.5,7.5])b(x,.009,0,.08,.017,28,white)
  for(let z of [-14,0,14])b(0,.011,z,15,.02,.08,white)
  for(let s of [-1,1]){
   b(0,1.86,s*15,.36,3.72,.37,blue);stop(0,s*15,.4,.4)
   b(0,3.65,s*13,1.86,1.08,.13,white)
   b(0,3.41,s*14,.116,.21,2,metal)
   for(let i=0;i<3;i++)b(s*(9+i),.24+i*.21,0,.99,.46+i*.42,27,i%2?blue:0x667985)
   stop(s*10,0,3,27)
  }
  sign(0,5,-D+.13,5,1.55,'主队    36     42    客队',dark)
 }else{
  b(0,.12,-8.43,12,.24,2.85,0x886749,1);stop(0,-8.43,12,2.85)
  b(0,1.83,-D+.18,10,2.59,.15,oak,1)
  sign(0,1.85,-D+.27,9.76,2.38,lab?'Python      /      for i in range(5)':'数据结构      /      队列与栈')
  b(-2.88,.81,-7.7,1.8,1.15,.8,oak,1);person(2,.5,-6.36,0,false,'老师');stop(.5,-6.36,.54,.54)
  for(const x of [-4.66,-1.95,1.95,4.66])for(let i=0;i<5;i++){
   const z=-4.45+i*2.23
   desk(x,z,2.35,type)
   if(rnd()>.46)person(6+Math.floor(rnd()*72),x-.58,z+.72,Math.PI,true)
  }
  if(studio)for(let i of [-1,1])shelves(i*4.66,7.77,3.1,4)
  for(let s of [-1,1])pot(s*6.6,-8)
 }
 return plan
}
export function passable(plan,x,z,r=.31){
 return Math.abs(x)<plan.W-r-.61&&Math.abs(z)<plan.D-r-.37&&!plan.walls.some(([a,b,w,d])=>Math.abs(x-a)<w/2+r&&Math.abs(z-b)<d/2+r)
}


// Indices 0 through 5 are stable save data. The default character has a separate lofted mesh.
export const suits=[
 ['本校学生','帆布包 · 日常着装','#427363'],
 ['奶糖团子','奶油兔装 · 橘子挎包','#d5854c'],
 ['潮汐鲸','星点背鳍 · 水泡尾灯','#1875ad'],
 ['玄岩领主','熔岩纹铠 · 黑曜石角','#9d4a32'],
 ['森屿巨灵','青苔石甲 · 树冠','#397752'],
 ['流星巡航员','月白机甲 · 蓝焰双翼','#3c5993'],
 ['奶娃','默认 · 绿眼睛和圆肚皮','#eaaa2d']
]
export function suit(n,p,step,move,t,armed,g,travel=null){
 const forward=travel?.forward??1,side=travel?.side||0
 const {round:r,tube:c,box:b}=p,S=Math.sin,C=Math.cos,ivory=0xffefd6,black=0x1b2335,gold=0xfbaa3a
 if(n===1){
  // A cream rabbit mascot with a tangerine pouch and a curled tuft.
  let bounce=.034*S(3*t)
  r(0,.62,0,.411,.53,.362,ivory)
  r(0,1.21+bounce,-.02,.563,.548,.52,0xfff3e0)
  r(0,1.18+bounce,.22,.475,.44,.362,0xffc99d)
  r(0,1.557+bounce,.443,.085,.095,.035,0xa86037)
  r(0,1.084+bounce,.578,.048,.035,.016,0x9b5241)
  c(0,.812,0,.436,.113,.39,0xe87649)
  for(let s of [-1,1]){
   let roll=s*(.23+.047*S(t*3))
   r(.26*s,1.78+bounce,0,.126,.325,.141,ivory,.11,roll)
   r(.26*s,1.81+bounce,.098,.073,.216,.06,0xf6b8ae,.11,roll)
   r(.176*s,1.246+bounce,.556,.041,.069,.028,black)
   r(.178*s,1.272+bounce,.581,.016,.02,.014,0xffffff)
   r(.304*s,1.12+bounce,.496,.072,.042,.021,0xff8876)
   if(!g){
   r(.371*s,.608,.08,.131,.205,.136,ivory,armed?-1.15:S(step)*move*s*.66,roll)
   const swing=s*S(step)*move
   r(.208*s-.052*swing*side,.255,.01,.174,.245,.195,ivory,-swing*.65*forward,-swing*side*.37)
   r(.208*s-.112*swing*side,.122,.044+.115*swing*forward,.159,.133,.186,0xfca15c)
   }else if(g.open>.01)r(0,1.084+bounce,.584,.073,g.open*.065,.026,0x432a20)
   b(s*.215,.726,-.313,.058,.39,.06,0xe8793d,0,s*.2)
  }
  r(0,.492,-.38,.25,.24,.13,0xff862e)
  r(.07,.714,-.447,.1,.045,.045,0x4a9b5d,0,.38)
  r(0,.498,-.51,.05,.043,.025,ivory)
  return
 }
 if(n===2){
  const y=1.12+S(t*2.9)*.078,blue=0x1776aa
  r(0,y,0,.74,.647,.94,blue);r(0,y-.17,.045,.718,.503,.897,0xeaf9eb)
  r(0,y+.29,-.46,.054,.421,.248,0x105078,-.6)
  let h=.128*S(4.2*t)
  r(0,y-.04+h*.47,-.866,.219,.194,.507,blue,h)
  for(let s of [-1,1]){
   r(.287*s,y+h,-1.24,.352,.079,.194,0x2c9ac4,.11,s*.28)
   if(g){
    const open=g.palm*(s<0?1:0),fold=1-open
    const lift=g.grab*.38+g.palm*.28
    r(s*(.679+.217*open-.117*g.grab),y-.151+lift,.28*fold,.42,.128,.26,0x12517c,.19,s*(.31+open*.61+g.shake*.22))
    r(s*(.54+.565*open),y-.276+lift+.557*open,.557*fold,.216,.122,.216,0x155781,.33,s*(.03+1.11*open))
   }else r(s*.709,y-.064,-.136,.347,.098,.217,0x12517c,0,s*(.38+.29*S(3*t)))
   r(s*.382,y+.041,.79,.069,.093,.067,black);r(s*.364,y+.085,.833,.021,.028,.025,0xffffff)
   r(s*.458,y-.069,.722,.078,.042,.034,0xf38784)
   for(let j=0;j<5;j++)r((.42+.058*S(j))*s,y+.46+.029*C(j*2),-.36+j*.153,.041,.029,.047,0x89d9e8)
  }
  r(0,y-.116,.92,.108,.02+(g?.open||0)*.084,.017,0x164a5b)
  for(let j=0;j<3;j++){
   let a=(t*.74+j/3)%1
   r(.14*S(t*3+j),y+.64+.55*a,.14,.086-a*.06,.086-a*.06,.086-a*.06,0x7acbeb)
  }
  return
 }
 let rock=n===3,leaf=n===4,w=rock?.497:leaf?.53:.354
 let base=rock?0x353747:leaf?0x286451:0xd8ebee,trim=rock?0xe58431:leaf?0x9cce50:0x28b7e2,core=rock?0x191c2a:leaf?0x234538:0x243b60
 let th=leaf?1.04:1
 c(0,1.368,0,w*.92,.7,w*.61,base)
 r(0,1.579,0,w*1.12,.364,w*.688,base);r(0,1.063,0,w*.82,.241,w*.578,core)
 c(0,1.194,0,w,.118,w*.639,trim)
 r(0,2.027,0,w*.614,.325,w*.606,core)
 r(0,2.147,-.018,w*.65,.284,w*.665,base)
 b(0,2.031,w*.531,w*.86,.063,.089,trim)
 for(let s of [-1,1]){
  let a=move*s*S(step)*.6,off=s*w
  if(!g){
  const lateral=.29*S(a)*side
  c(off*.49+lateral*.28,.71,-.19*S(a)*forward,w*.353,.586,w*.362,core,a*forward,lateral)
  r(off*.49+lateral*.58,.517,-.37*S(a)*forward,w*.34,.17,w*.362,trim)
  c(off*.49+lateral*.8,.334,-.46*S(a)*forward,w*.332,.404,w*.376,base,a*.29*forward,lateral)
  r(off*.49+lateral,.147,.059-.51*S(a)*forward,w*.389,.153,w*.537,core)
  c(off*1.06,1.47,.08*S(a),w*.385,.53,w*.365,core,-a,s*.15)
  r(off,1.705,0,w*.558,.274,w*.535,base)
  let q=armed?-1.3:-a-.17
  c(off*1.16,1.28-.196*C(q),-.23*S(q),w*.42,.47,w*.427,base,q)
  r(off*1.17,1.28-.403*C(q),-.438*S(q),w*.4,.188,w*.416,core)
  }
  for(let d of [-1,1]){
   b(s*.114,1.62,w*.625*d,.092,.435,.058,trim,0,-s*.68)
   if(!g)b(s*w,1.775,d*w*.47,w*.674,.091,.064,trim,0,-s*.36)
  }
  if(rock){
   b(off,1.913,0,.35,.28,.42,0x554549,0,-s*.43)
   c(s*.256,2.329,0,.098,.451,.122,0xa86238,0,-s*.67)
   b(s*.213,2.176,.123,.137,.321,.15,core,0,-s*.46)
   for(let i=0;i<3;i++)b(s*.146,1.124+i*.17,-.278,.261,.133,.102,0x444554,0,s*.27)
  }else if(leaf){
   for(let i=0;i<4;i++)r(off*(.82+i*.12),1.948-S(i)*.04,(i-1.5)*.084,.152,.178,.159,i%2?0x60923f:0x8bae45)
   c(.23*s,2.39,-.029,.036,.47,.044,0x78512f,0,-s*.55)
   for(let i=0;i<3;i++)r(s*(.17+i*.1),2.49+.09*S(i),-.026,.146,.139,.14,i%2?0x7ba534:0x3d7536)
   b(s*.13,1.589,-.326,.12,.62,.13,0x775737,0,s*.42)
  }else{
   b(s*.318,1.71,-.249,.234,.968,.14,0x294975,0,-s*.52)
   b(s*.365,1.812,-.323,.082,.734,.071,trim,0,-s*.52)
   r(s*.206,2.078,0,.09,.121,.105,trim)
   b(s*.13,2.295,-.099,.083,.33,.246,0x486eab,-.47,0)
  }
 }
 r(0,1.552,-w*.72,.122,.153,.084,trim)
}

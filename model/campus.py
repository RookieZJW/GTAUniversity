"""GTA校园版 | Blender 4.3 / CPython 3.11 + bpy 4.3
Local axes X east, Z toward the south gate, Y up, metres. See README for survey limits.
Run with blender -b -t 4 --factory-startup --python campus.py
"""
import sys, os, random, json, gzip, math
from pathlib import Path
from math import cos,sin,pi,sqrt
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base.parent/'.build/blender'))
random.seed(52)
r=random.uniform
C={'limestone':'e9e5da','pearl':'f5f4ec','concrete':'babbb4','plinth':'969894','aluminium':'c7cfd2','roof':'434e5d','ridge':'637486','frame':'303b47','glass':'38546b','glass2':'53778c','glass3':'7496a5','lit':'e7c895','brass':'be8a51','wood':'995c39','oak':'bc8552','stone':'c6c3bd','pave':'d6d2c8','tile':'d5d1c5','road':'646970','line':'efe9d0','water':'469eae','grass':'84a957','lawn':'9fbb62','hedge':'4f873d','red':'ba553f','turf':'468956','paint':'f5f1de','rubber':'498e93','soft':'337e87','lamp':'fff0b9','ink':'263e43','book':'3b6b70','brick':'b88266','cherry':'ac3f53','light':'d5bf8c'}
C.update(shade='101723',sand='e5dac4',joint='c2b59d',slate='535f74',clay='aa7262',basalt='4d515b',blueway='3175a5',redway='b04540',mint='3cb59f',apricot='efa947',wine='923f42',goldleaf='dfc243',solar='334960',ochre='e69837',shell='f1f2f2',reading='5b7585',water='407f70')
C.update(grass='728d51',lawn='829d52',hedge='456435',glass='263644',glass2='375266',glass3='4c6373',ochre='c98146',road='585b60',water='376558')
C.update(soffit='595d62',bridgeBand='818990')
groups=[]; solids=[];trees=[]; signs=[]; lamps=[]; bushes=[]; areas=[]; tracks=[]; channels=[]
def group(name,kind='楼宇'):
 global g
 g={'name':name,'kind':kind,'b':[],'q':[]}
 groups.append(g)
def B(x,y,z,w,h,d,m):
 g['b'].append([m,x,y,z,w,h,d])
def Q(m,*v):
 g['q'].append([m,*[j for p in v for j in p]])
def block(x,z,w,d,h=20):
 solids.append([x,z,w,d,h])
paving=[]
def area(x,z,w,d,m='pave',y=.025):
 B(x,y-.07,z,w,.14,d,m);areas.append([x,z,w,d,m]);paving.append((g,g['b'][-1],y))
def sign(t,x,y,z,w=6,a=0,style=0):
 signs.append([t,x,y,z,w,a,style])
def span(x,z,u,v,width,m,y):
 a=math.atan2(v-z,u-x);dx=-sin(a)*width/2;dz=cos(a)*width/2
 Q(m,(x+dx,y,z+dz),(u+dx,y,v+dz),(u-dx,y,v-dz),(x-dx,y,z-dz))
def strip(x,z,a,b,w,m,y,steps=64):
 for i in range(steps):
  t=i*2*pi/steps;s=t+2*pi/steps
  Q(m,(x+(a+w)*cos(t),y,z+(b+w)*sin(t)),(x+a*cos(t),y,z+b*sin(t)),(x+a*cos(s),y,z+b*sin(s)),(x+(a+w)*cos(s),y,z+(b+w)*sin(s)))
def grove(x,z,scale=1):
 trees.append([x,z,r(.86,1.17)*scale,random.randrange(9)])
def row(x,z,u,v,n,k=1):
 for i in range(n+1):grove(x+(u-x)*i/n,z+(v-z)*i/n,k)
def lamp(x,z):
 lamps.append([x,z])
 B(x,2.48,z,.12,4.96,.12,'ink'); B(x,.38,z,.22,.76,.22,'frame')
 B(x,5.03,z,.48,.34,.48,'lamp'); B(x,5.25,z,.68,.1,.68,'ink')
def bench(x,z):
 for i in range(4): B(x,.51,z+i*.14,2.3,.075,.115,'oak')
 for i in range(3): B(x,.72+i*.135,z+.49,2.3,.112,.07,'wood')
 for a in [-.88,.88]:
  B(x+a,.245,z+.21,.1,.49,.54,'frame');B(x+a,.76,z+.52,.075,.56,.08,'frame')
 block(x,z+.21,2.35,.65,1.1)
def bed(x,z,w,d,k=0):
 B(x,.22,z,w,.4,d,'plinth');B(x,.44,z,w-.35,.37,d-.35,'hedge')
 bushes.append([x,z,w-.4,d-.4,k]);block(x,z,w,d,.64)
def roof(x,z,w,d,y):
 # Rolled eaves and gable boards. At the main avenue the long gable faces the promenade.
 along=w>=d
 length=max(w,d)/2+1.15; depth=min(w,d)/2+1.12
 featured=abs(x)==62 and w<d
 def p(a,h,u):return (x+a,y+h,z+u) if along else (x+u,y+h,z+a)
 B(x,y-.22,z,w+1.54,.42,d+1.54,'basalt')
 def shape(u):return 3.64*(1-u)**1.44+.31*u**9
 for s in [-1,1]:
  # A double pitched section with a lifted lower edge.
  for j in range(12):
   a,b=j/12,(j+1)/12;A=depth*s*a;D=depth*s*b
   h,k=shape(a),shape(b)
   Q('slate',p(-length,h,A),p(length,h,A),p(length,k,D),p(-length,k,D))
   for i in [-1,1]:
    l=i*length
    Q('pearl',p(l,h,A),p(l,k,D),p(l,k-.44,D),p(l,h-.44,A))
    l=i*(length-.84)
    Q('clay',p(l,h,A),p(l,k,D),p(l,-.21,D),p(l,-.21,A))
  Q('ridge',p(-length,.31,depth*s),p(length,.31,depth*s),p(length,-.065,depth*s),p(-length,-.065,depth*s))
  for j in range(-3,4):
   a=depth*j/4
   Q('basalt',p((length-.76)*s,0,a-.095),p((length-.76)*s,shape(abs(j)/4),a-.095),p((length-.76)*s,shape(abs(j)/4),a+.095),p((length-.76)*s,0,a+.095))
 B(x,y+3.66,z,2*length if along else .43,.19,.43 if along else 2*length,'roof')
 if featured:
  # A second cross gable above the long brick attic, visible at 01:35.
  t=-1 if x>0 else 1
  for i in [-1,1]:
   for j in range(24):
    a,b=j/24,(j+1)/24
    A,D=length*a*i,length*b*i
    h,k=shape(a)+.28,shape(b)+.28
    Q('slate',p(A,h,depth*t*1.07),p(D,k,depth*t*1.07),p(D,k,0),p(A,h,0))
    u=(depth-.69)*t
    Q('clay',p(A,h,u),p(D,k,u),p(D,-.13,u),p(A,-.13,u))
    u=depth*t*1.07
    Q('pearl',p(A,h,u),p(D,k,u),p(D,k-.52,u),p(A,h-.52,u))
    if j%3==0:
     u=(depth-.51)*t
     Q('basalt',p(A-.14,h,u),p(A+.14,h,u),p(A+.14,-.09,u),p(A-.14,-.09,u))
def solar(x,z,w,d,y):
 n=max(1,int(d/3.3))
 for i in range(n):
  v=z+3.3*(i-(n-1)*.5)
  Q('solar',(x-w*.5,y+1.03,v-1.14),(x+w*.5,y+1.03,v-1.14),(x+w*.5,y+.22,v+1.14),(x-w*.5,y+.22,v+1.14))
  B(x,y+1.03,v-1.14,w,.065,.11,'aluminium')
  for k in range(int(w/4)+1):
   u=x-w*.5+4*k
   Q('aluminium',(u,y+1.06,v-1.14),(u+.065,y+1.06,v-1.14),(u+.065,y+.25,v+1.14),(u,y+.25,v+1.14))
   B(u,y+.51,v-1,.088,1.02,.09,'aluminium')
def hall(x,z,w,d,f=5,home=False,hip=True,entry=False):
 modern=x< -150 and hip and z>100
 h=f*(3.47 if home else 4.47); dh=h/f
 block(x,z,w,d,h)
 B(x,h*.5,z,w,h,d,'limestone')
 B(x,.5,z,w+.18,.98,d+.18,'plinth')
 B(x,h-.12,z,w+.7,.58,d+.7,'pearl')
 if hip and not modern:roof(x,z,w,d,h+.35)
 else:
  B(x,h+.21,z,w-.8,.06,d-.8,'concrete')
  if not home:B(x,h+.9,z,w*.28,1.8,d*.34,'stone')
 # West-cluster flat roofs, courtyard walkways and recessed orange window reveals.
 if modern:
  for s in [-1,1]:
   B(x,h+.37,z+s*(d*.5-.14),w,.74,.28,'pearl')
   B(x+s*(w*.5-.14),h+.37,z,.28,.74,d-.56,'pearl')
   B(x,.69*dh,z+s*d/2,w,dh*.56,.61,'glass')
   B(x+s*w/2,.69*dh,z,.61,dh*.56,d,'glass')
  for k in range(-2,3):
   X=x+(k*3.2 if w>d else 0);Z=z+(k*3.2 if w<=d else 0)
   B(X,h+1.29,Z,2.44,.83,2.44,'aluminium')
   B(X,h+1.75,Z,1.82,.12,1.82,'frame')
 if home:
  solar(x,z,w-5,d-3,h+.39)
  for side in [-1,1]:
   B(x,h+.15,z+side*(d/2+.55),w+.79,.92,2.13,'pearl')
   B(x+w*.492*side,h*.5,z,w*.018,h,d+3.1,'pearl')
   B(x+w*.456*side,h+1.3,z,4.28,2.3,6.4,'stone')
   B(x+w*.456*side,h+2.56,z,4.72,.24,6.88,'pearl')
  for s in [-1,1]:
   # Solid end walls with one stair light and building lettering.
   B(x+s*w*.5,h*.51,z,1.04,h*.986,d+.16,'pearl')
   for k in range(f):
    B(x+s*(w/2+.58),(k+.5)*dh,z-4,.21,dh*.7,1.58,'glass')
    B(x+s*(w/2+.68),(k+.13)*dh,z-4,.6,.19,2.3,'stone')
 for side in range(4):
  if home and side%2:continue
  l=(w if side%2==0 else d);s=1 if side<2 else -1
  def fac(a,b,c,A,H,D,m):
   if side%2==0:B(x+a,b,z+s*(d/2+c),A,H,D,m)
   else:B(x+s*(w/2+c),b,z+a,D,H,A,m)
  if not home and not modern and hip:
   fac(0,h-dh*.5,.084,l,dh-.14,.16,'clay')
   fac(0,h-1.03,.194,l,.36,.27,'basalt')
   fac(0,1.99,.13,l,3.78,.27,'basalt')
  n=max(2,int(l/(4.4 if home else 4.3)));unit=(l-2)/n
  for floor in range(f):
   yy=(floor+.54)*dh
   fac(0,dh*floor+.12,.08,l,.21,.25,'concrete' if floor else 'plinth')
   for i in range(n):
    u=(i-(n-1)/2)*unit
    if entry and side==0 and floor==0 and abs(u)<4:continue
    ww=unit*(.81 if home else .75 if modern else .62); wh=dh*(.76 if home else .62)
    if home:
     # Balconies with deep masonry reveals, screens, railings and clothes rails.
     fac(u,yy,.08,unit-.12,wh+.07,.14,'shade')
     fac(u-.26,yy,.19,ww-.26,wh-.06,.116,['glass','glass2','glass','glass3'][(floor*5+i*7+int(x))%4])
     fac(u-.15,yy,.275,.07,wh,.08,'frame')
     fac(u+ww*.5-.14,yy,.64,.32,wh,1.13,'ochre')
     fac(u-unit*.5,yy,.77,.44,dh,1.55,'pearl')
     fac(u,yy-1.52,.76,unit,.63,1.56,'pearl')
     fac(u,yy-.43,1.39,unit-.39,.09,.1,'aluminium')
     fac(u,yy-1.23,1.36,unit-.4,.17,.11,'plinth')
     for k in range(1,12):
      fac(u+(k/12-.5)*(unit-.42),yy-.84,1.36,.034,.78,.046,'frame')
     if (floor+i)%3==0:
      fac(u+.64,yy-.83,.7,.78,.56,.42,'aluminium')
      for k in range(4):fac(u+.64,yy-.99+k*.108,.92,.63,.045,.035,'basalt')
     if (i+floor*3)%4==0 and floor>0:
      fac(u-.87,yy+.75,1.03,1.15,.045,.05,'aluminium')
      fac(u-.89,yy+.34,1.03,.64,.8,.038,['clay','reading','sand','pearl','slate'][(i+floor)%5])
     continue
    if modern and floor>=2:
     fac(u+ww*.41,yy,.29,.47,wh+.6,.36,'ochre')
    if modern and floor==1:fac(u,yy,.161,ww+.5,wh*.63,.25,'glass')
    front_offset=.327 if modern or floor==0 else .194
    fac(u,yy,front_offset,ww,wh,.12,random.choice(['glass','glass2','glass2','glass3','glass','glass','glass2','lit']))
    # Recessed lintel, anodised perimeter, projecting sill with drip edge.
    for jamb in [-1,1]:
     fac(u+jamb*(ww/2-.021),yy,front_offset+.088,.065,wh,.096,'frame')
     fac(u+jamb*(ww/2+.064),yy,front_offset+.146,.086,wh+.13,.32,'limestone')
    fac(u,yy+wh*.5,front_offset+.137,ww+.21,.106,.41,'pearl')
    fac(u,yy+wh*.5-.083,front_offset+.146,ww,.056,.188,'frame')
    fac(u,yy,front_offset+.094,.093,wh,.075,'frame')
    if floor and i%4==2 and not modern:
     fac(u,yy-wh/2-.43,.414,.94,.58,.52,'concrete')
     for slat in range(5):fac(u,yy-wh/2-.63+.096*slat,.687,.81,.046,.037,'frame')
    fac(u,yy-wh/2,front_offset+.095,ww+.18,.14,.32,'pearl')
    fac(u,yy+wh*.23,front_offset+.09,ww,.08,.06,'frame')
  if not home:
   fac(0,h-.7,.48,l+.55,.29,.96,'pearl')
   fac(0,h-.96,.3,l,.15,.55,'frame')
   for i in range(0,n+1,2):fac(-l*.5+1+unit*i,h*.5,.2,.52,h,.5,'pearl')
   if modern:fac(0,h*.41,.42,l,.43,.91,'pearl')
 if entry:
  Z=z+d/2
  B(x,1.78,Z+.3,7.2,3.55,.42,'glass')
  for a in [-3.55,-1.8,0,1.8,3.55]:B(x+a,1.7,Z+.55,.12,3.4,.12,'aluminium')
  B(x,3.83,Z+1.4,11,.41,3.4,'pearl')
  B(x,2.65,Z+.63,7.22,.083,.08,'frame')
  for k in [-1,1]:
   for j in [0,1]:
    B(x+k*(.14+1.53*j),1.17,Z+.72,.044,.72,.066,'brass')
    for level in [.87,1.48]:B(x+k*(.14+1.53*j),level,Z+.641,.044,.046,.155,'brass')
   B(x+4.86*k,2.68,Z+2.27,.26,.62,.12,'frame')
   B(x+4.86*k,2.69,Z+2.35,.17,.51,.07,'lamp')
  B(x,.064,Z+1.56,6,.035,1.34,'basalt')
  for a in [-4.8,4.8]:B(x+a,1.9,Z+2,.42,3.8,.42,'concrete')
def school(name,x,z,orientation=1,f=5):
 group(name)
 area(x-23*orientation,z,80,82,'stone')
 hall(x,z,17,67,f)
 for s in [-1,1]:hall(x-orientation*33,z+s*25,49,17,f,entry=s==1)
 sign(name,x-orientation*33,4.36,z+36.7,9.7)
 if x< -150:sign(name,x+orientation*9.16,6.8,z,8,orientation*pi/2)
 for i in [-1,1]:
  grove(x-28*orientation,z+i*7,.9);bench(x-39*orientation,z+i*9)
 area(x-24*orientation,z+41,79,11)
def lib():
 group('图书馆 · 架空基座与主阶','图书馆')
 area(0,0,156,135,'tile',.05)
 for sx in [-1,1]:
  for sz in [-1,1]:
   B(36*sx,2.2,sz*21,32,4.4,18,'plinth')
   B(31.5*sx,8.72,sz*21,16.8,8.26,17.4,'glass')
   B(45.5*sx,8.72,sz*15.83,11,8.26,3.63,'glass')
   block(36*sx,sz*21,32,18,33)
   block(15.85*sx,sz*29.71,8.31,.28,10)
   block(51.77*sx,sz*9.57,.25,4.9,10)
   B(36*sx,4.36,sz*22,34,.48,20,'pearl')
   for i in range(3):
    B((22+i*12)*sx,2.14,sz*30,1.3,4.3,1.6,'concrete')
   for k in range(4):
    for a in range(10):
     B(sx*(23+7*k),4.88+a*.23,sz*15,4,.17,.35,'wood' if a%3 else 'book')
    for e in [-2,2]:B(sx*(23+7*k+e),6,sz*15,.08,2.5,.43,'wood')
  B(sx*27.5,2.25,0,16,4.5,24,'stone')
  B(sx*15.2,2.25,0,9.6,4.5,60,'stone')
  B(sx*35.3,2.25,0,1,4.5,61,'pearl')
 for s in [-1,1]:
  B(0,2.25,s*16,22,4.5,32,'tile')
  B(0,4.42,s*32,104,.36,4,'pearl')
  for i in range(30):
   y=4.58*(1-i/30);a=34+(i+.5)*.65
   B(0,y/2,s*a,22,y,.66,'stone')
   for x in [-10.9,-4.2,4.2,10.9]:B(x,y+.075,s*a,1.05,.16,.67,'hedge' if abs(x)<7 else 'pearl')
  for sx in [-1,1]:
   B(sx*30,2.18,s*32,40,4.36,3.96,'concrete')
   block(sx*31.8,s*32,41,4,4.6)
   if s==1:
    for i in range(30):
     y=4.58*(1-i/30)
     B(sx*(35.5+i*.60),y/2,0,.61,y,23.96,'stone')
   B(sx*28,4.52,s*11.4,15,.16,.38,'aluminium')
 B(0,4.41,0,72,.32,24,'tile')
 # The crossing is a playable, open interpretation of the glazed lobby.
 group('图书馆 · 四向拱券与中庭','图书馆')
 for side in range(4):
  s=1 if side<2 else -1;front=side%2==0
  D=30.65 if front else 52.7;R=23.1 if front else 14.1
  def p(u,y,z):return (u,y,s*(D+z)) if front else (s*(D+z),y,u)
  def arch(x):return 4.6+6.4*(1-(x/R)**2)
  for i in range(48):
   a=R*(i/24-1); b=a+R/24; h=arch(a); k=arch(b)
   Q('pearl',p(a,h,0),p(b,k,0),p(b,k+1.05,0),p(a,h+1.05,0))
   Q('oak',p(a,h,0),p(b,k,0),p(b,k,-9),p(a,h,-9))
   base_y=4.6 if abs((a+b)*.5)>=R/2 else 7.9
   if min(h,k)>base_y:
    Q('reading',p(a,base_y,-.92),p(b,base_y,-.92),p(b,k,-.92),p(a,h,-.92))
   elif h==base_y:Q('reading',p(a,h,-.92),p(b,base_y,-.92),p(b,k,-.92))
   elif k==base_y:Q('reading',p(a,h,-.92),p(a,base_y,-.92),p(b,k,-.92))
   Q('limestone',p(a,h+1.05,0),p(b,k+1.05,0),p(b,k+1.05,-.56),p(a,h+1.05,-.56))
   Q('glass',p(a,h+1.01,-.51),p(b,k+1.01,-.51),p(b,14,-.51),p(a,14,-.51))
   if i%2==0:Q('brass',p(a,h-.05,0),p(a+.08,h-.05,0),p(a+.08,h-.05,-8.9),p(a,h-.05,-8.9))
  # Arch transoms and jambs frame a broad open doorway.
  for k in range(-7,8):
   u=k*R/8;H=arch(u)-4.6
   if abs(u)<R/2 and H>3.32:
    B(*p(u,7.92+(H-3.32)/2,-.76),.115,H-3.32,.115,'aluminium')
   elif abs(u)>=R/2:B(*p(u,4.6+H/2,-.76),.135,H,.135,'brass')
  for sy in [8,10.15]:
   w=R*sqrt(1-(sy-4.6)/6.4)*2
   B(*p(0,sy,-.76),w if front else .125,.145,.125 if front else w,'aluminium')
  if front:
   for x in [-18,-14,14,18]:
    B(x,5.48,s*22,.18,1.82,.18,'frame')
  for i in range(-3,4):B(*p(i*2.6,11.6,-6),.48,.11,.48,'lamp')
 B(0,13.27,0,79,.74,58,'pearl')
 for s in [-1,1]:B(s*45.25,13.27,0,11.5,.74,35,'pearl')
 for s in [-1,1]:
  for i in range(3):
   B(0,12.7,s*(12+i*5),57,.41,.31,'oak')
  for i in range(5):
   B(s*(23+5*i),12.7,0,.34,.41,23,'oak')
  for x in range(-10,11,4):B(x,12.81,8*s,1,.21,1,'lamp')
 B(0,12.88,0,31,.1,8,'glass3')
 group('图书馆 · 中庭回廊与书墙','图书馆')
 # Two tiers of balcony fascias around a central skylight.
 for y,dx,dz in [(9.32,17.85,10.7),(11.5,15.25,8.5)]:
  for sx in [-1,1]:
   for sz in [-1,1]:
    def arc(i,extra,h):
     t=i*pi/44
     return (sx*(dx+extra+7.3*(1-cos(t))),y+h,sz*(dz+extra+7.3*(1-sin(t))))
    for k in range(22):
     Q('pearl',arc(k,0,0),arc(k+1,0,0),arc(k+1,0,.83),arc(k,0,.83))
     Q('limestone',arc(k,0,0),arc(k+1,0,0),arc(k+1,4,0),arc(k,4,0))
     Q('brass',arc(k,0,.83),arc(k+1,0,.83),arc(k+1,0,.93),arc(k,0,.93))
     if k%4==2:B(*arc(k,1.65,-.03),.23,.1,.23,'lamp')
 for sx in [-1,1]:
  for sz in [-1,1]:
   for j in range(6):
    X=sx*(21.5+j*1.99)
    Z=11.68*sz
    B(X,6.47,Z,1.96,3.76,.25,'wood')
    for u in range(5):
     B(X,4.83+u*.58,Z-.16*sz,1.96,.063,.45,'oak')
     for k in range(10):B(X-.83+k*.18,5.08+u*.58,Z-.29*sz,.165,.36+.14*random.Random(j*31+k+u).random(),.22,['book','red','stone','light','ink','brick'][(k+j+u*j)%6])
   sign('阅览区',sx*25,8.79,sz*11.53,4,pi if sz>0 else 0)
   for j in range(3):
    X=sx*(14+3*j);Z=sz*20
    B(X,5.36,Z,2,.11,1.07,'oak')
    for k in [-.85,.85]:B(X+k,4.96,Z,.12,.78,.92,'frame')
    for k in [-.79,.79]:
     B(X,5.02,Z+k,1.6,.095,.38,'oak')
     B(X,4.8,Z+k,1.3,.4,.12,'aluminium')
    B(X,5.46,Z-.19,.43,.045,.37,'pearl')
    B(X+.48,5.63,Z,.14,.49,.14,'light')
    block(X,Z,2.1,2.06,6)
 for j in range(-8,9):
  B(j*1.78,12.77,0,.105,.11,7.9,'aluminium')
 for j in range(-2,3):B(0,12.74,j*1.52,30,.13,.089,'aluminium')
 group('图书馆 · 分层竖向遮阳','图书馆')
 # The main facades terminate at the cut-away terraces, not at the bounding box.
 for side in range(4):
  s=1 if side<2 else -1;front=side%2==0
  L,D,R=(43,30,23.1) if front else (21,52,14.1)
  def f(a,y,d,w,h,t,m):
   if front:B(a,y,s*(D+d),w,h,t,m)
   else:B(s*(D+d),y,a,t,h,w,m)
  for j in range(6):
   y0=4.6+4.04*j;top=y0+4.04
   for i in range(-L,L):
    u=i+.5
    low=max(y0,5.51+6.4*(1-(u/R)**2)) if abs(u)<R else y0
    h=top-low
    if h<.05:continue
    f(u,low+h*.5,-.26,1,h,.29,('glass','glass2','glass2','glass3')[(i*13+i*i+j//2)%4])
    f(u+.47,low+h*.5,-.029,.071,h,.13,'frame')
    if (i+j%2)%2==0:
     breadth=.57+.64*min(1,abs(u)/L)**1.7
     f(u,low+h*.5,.26,breadth,h,.79,'pearl')
    if low==y0:f(u,low,.12,1,.19,.94,'aluminium')
    if h>2.8:f(u,top-.57,-.027,1,.058,.089,'frame')
  for k in [-1,1]:f(k*(L-.06),16.72,.06,.38,24.3,1.16,'pearl')
  f(0,29.09,0,L*2+.42,.56,1.08,'pearl')
  f(0,30.46,-1.36,2*L,2.44,.39,'glass')
  for k in range(-L,L,2):f(k,30.43,-1.14,.12,2.33,.17,'basalt')
  f(0,29.37,-.51,L*2,.17,2.04,'stone')
 group('图书馆 · 四角退台与玻璃护栏','图书馆')
 for sx in [-1,1]:
  for sz in [-1,1]:
   def corner(t,y,d=0):
    return sx*(43+9*t-d*.7071),y,sz*(30-9*t-d*.7071)
   def face(a,b,y,h,d,m):
    Q(m,corner(a,y,d),corner(b,y,d),corner(b,y+h,d),corner(a,y+h,d))
   for j in range(7):
    y=4.6+4.04*j
    face(0,1,y-.26,.52,-.33,'pearl')
    for v in [-.26,.26]:Q('stone',corner(0,y+v,-.33),corner(1,y+v,-.33),corner(1,y+v,3.9),corner(0,y+v,3.9))
    if j==6:
     face(0,1,y+.26,2.55,1.24,'glass')
     continue
    for a in [0,1]:
     Q('limestone',corner(a,y,-.33),corner(a,y,3.9),corner(a,y+4.04,3.9),corner(a,y+4.04,-.33))
    for i in range(10):
     a=i*.1;b=a+.1
     face(a,b,y+.21,3.65,2.83,'reading')
     face(a,a+.008,y+.21,3.65,2.76,'frame')
     face(a,a+.005,y+.2,1.01,.01,'frame')
    face(0,1,y+1.26,.069,.01,'frame')
    face(0,1,y+.46,.05,.01,'aluminium')
    face(0,1,y+2.86,.085,2.75,'frame')
    face(.03,.97,y+3.59,.074,2.7,'lamp')
 group('图书馆 · 四瓣金属卷顶','图书馆')
 # Four ruled surfaces share radial seams. The exposed throat is open to the courtyard.
 for front in (True,False):
  for s in [-1,1]:
   def local(x,h,d):return (x,h,d*s) if front else (d*s,h,x)
   def rim(k,t,dy=0):
    L,D,U,V,sag=(57,33,39,21,17) if front else (33,57,21,39,9)
    a=L+(U-L)*t
    b=D+(V-sag*(1-k*k)-D)*t
    return local(k*a,32.48+dy+4.55*(1-k*k)*t**2.5,b)
   def inside(k,y,off):return local(k*(39 if front else 21),y,(21 if front else 39)-(17 if front else 9)*(1-k*k)+off*math.pow(max(0,1-k*k),.75))
   n=72 if front else 40
   for i in range(n):
    a=2*i/n-1;b=a+2/n
    for j in range(9):
     u,v=j/9,(j+1)/9
     Q('shell',rim(a,u),rim(a,v),rim(b,v),rim(b,u))
     Q('oak' if j>=5 else 'sand',rim(a,u,-.48),rim(b,u,-.48),rim(b,v,-.48),rim(a,v,-.48))
    for t in [0,1]:
     Q('pearl',rim(a,t),rim(b,t),rim(b,t,-.48),rim(a,t,-.48))
    Q('glass',inside(a,27.32,8.85),inside(a,30.98,8.85),inside(b,30.98,8.85),inside(b,27.32,8.85))
    Q('wood',inside(a,30.98,8.85),inside(a,32.31,8.85),inside(b,32.31,8.85),inside(b,30.98,8.85))
    Q('hedge',inside(a,27.48,4.23),inside(b,27.48,4.23),inside(b,27.48,8.85),inside(a,27.48,8.85))
    if i%2==0:
     for m,h,d in [('brass',-.46,0),('oak',-.68,.003)]:
      Q(m,inside(a+d,28.4,8.71),inside(a+.008+d,28.4,8.71),rim(a+.008+d,1,h),rim(a+d,1,h))
    if i%3==0:Q('basalt',rim(a,0,-.5),rim(a+.006,0,-.5),rim(a+.006,.24,-.5),rim(a,.24,-.5))
   for j in range(3):
    width=56-j*1.09 if front else 32-j*1.09
    B(*local(0,31.94,(32 if front else 56)-j*1.09),2*width if front else .17,.15,.17 if front else 2*width,'brass' if j!=1 else 'lamp')
 group('图书馆 · 天空合院采光顶','图书馆')
 B(0,27.14,0,85,.5,48,'stone')
 for i in range(-20,20):
  x=1.48*i
  z=3.92+9.36*(x/30)**2
  B(x,27.67,0,1.419,.27,z*2,'glass3')
  B(x+.74,27.7,0,.055,.3,z*2,'aluminium')
 for k in range(-2,3):B(0,27.855,k*1.43,58.8,.06,.082,'frame')
lib()
group('图书馆 · 主阶与绿坡','图书馆')
for j in [-1,1]:
 for sx in [-1,1]:
  # Sloping planted shoulders, flanking the monumental stair.
  def sl(u,y,z):return (sx*u,y,j*z)
  Q('hedge',sl(31,4.53,34),sl(50.4,4.53,34),sl(50.4,.1,53),sl(45,.1,53))
  Q('pearl',sl(30,4.67,34),sl(31,4.67,34),sl(45,.21,53),sl(44,.21,53))
  Q('concrete',sl(30,4.67,34),sl(44,.21,53),sl(44,.06,53),sl(30,.06,34))
  for i in range(29):
   hy=4.45*(1-i/29)
   B(sx*52,hy/2,j*(34.3+i*.65),3.2,hy,.66,'stone')
  block(sx*43,j*42,19,15,3.8)
  for i in range(29):
   B(sx*(11+i*1.25),5,j*33.86,.065,1.04,.065,'aluminium')
  B(sx*28.5,5.53,j*33.85,35,.1,.11,'frame')
  for n in range(8):
   B(sx*(13.1+2*n),2,j*34.03,1.9,3.9,.12,'glass')
   B(sx*(13.9+2*n),2,j*34.13,.11,4,.13,'brass')
  for n in range(30):
   t=n/30;B(10.63*sx,4.6*(1-t)+.79,j*(34.2+19.4*t),.086,1.48,.075,'aluminium')
  Q('brass',sl(10.63,6.12,34),sl(10.63,1.48,53.5),sl(10.63,1.59,53.5),sl(10.63,6.23,34))
for i in [-1,1]:sign('图  书  馆',i*20.7,2.6,34.28,6)

# The site plan is rotated into the local ceremonial axis.
for s in [-1,1]:
 for i in range(2):
  school(('第'+('一' if s<0 else '二')+('教学楼' if not i else '实验楼')),s*62,189+i*118,-s)
 group('公共教学组团 · 中轴柱廊 '+str(s))
 # Lower open colonnades flank a taller link. The two entrances stay aligned with the map.
 for z,label in [(189,'教学楼'),(307,'实验楼')]:
  B(s*50.3,8.75,z,7.43,.75,65.5,'sand')
  B(s*50.3,9.26,z,7.66,.29,65.88,'pearl')
  B(s*50.3,9.49,z,7.89,.17,66.18,'stone')
  B(s*50.3,9.67,z,8.01,.15,66.3,'pearl')
  for k in range(-7,8):
   if not k:continue
   Z=z+k*4.42
   B(s*47.3,4.24,Z,.91,8.46,.65,'limestone')
   B(s*47.3,.36,Z,1.08,.66,.89,'stone')
   B(s*47.25,7.55,Z,1.03,1.7,.77,'pearl')
   block(s*47.3,Z,.96,.77,8.7)
  Z=z+(-29.8 if z==189 else 29.8)
  B(s*50.27,4.46,Z,7.06,8.81,6.13,'sand')
  block(s*50.27,Z,7.06,6.13,9.8)
  for k in [-1,0,1]:
   for y in [2.43,6.66]:B(s*46.71,y,Z+k*1.26,.116,2.86,.52,'glass')
  sign(label+('①' if s<0 else '②'),s*46.62,5.68,Z+2.31,1.12,-s*pi/2,3)
  for k in range(-7,8):B(s*50,8.32,z+k*4.2,1.72,.14,.29,'lamp')
 B(s*53,14.05,248,12.5,1.27,54,'sand')
 B(s*53,14.81,248,12.95,.29,54.39,'pearl')
 B(s*53,15.1,248,13.22,.29,54.67,'stone')
 B(s*57.1,9.39,248,3.26,8.5,48,'glass')
 B(s*56.9,5.07,248,4.03,.61,48.1,'stone')
 for k in [-1,1]:
  Z=248+k*23.99
  B(s*52.6,6.91,Z,11.4,13.78,5.6,'sand')
  block(s*52.6,Z,11.4,5.6,15.2)
  for j in range(3):
   for rowid in range(5):
    for col in range(4):
     B(s*46.87,3.34+j*4.12+rowid*.36,Z+(col-1.5)*.89+rowid%2*.22,.097,.19,.68,'frame')
 for k in range(-4,5):
  for x in [47.6,57.8]:
   Z=248+k*4.94
   B(s*x,6.91,Z,1.15,13.78,1.04,'pearl');block(s*x,Z,1.15,1.04,14.75)
 hall(s*92,370,59,18,3)
 area(s*93,390,75,18)
for i,name in enumerate(['尚德楼','立德楼','明德楼','崇德楼']):
 x=-271 if i%2==0 else -346
 school(name,x,166+i//2*111,(1 if i%2 else -1),4)
group('工程实训中心')
hall(-370,361,72,38,3,hip=False,entry=True);sign('工程实训中心',-370,4.4,383.3,9)
hall(-245,359,70,29,4);area(-304,390,196,20)

group('春华苑 · 学生公寓','生活区')
homes=[(-371,32-42*i) for i in range(6)]+[(-279,-178),(-279,-136)]
for i,(x,z) in enumerate(homes):
 group('春华苑 '+str(i+1)+' 号楼','生活区');hall(x,z,66,19,6,True,False,True)
 sign('春华苑'+str(i+1)+'号',x+33.78,13,z+2.8,1.45,pi/2,3)
 sign('春华苑  '+str(i+1)+' 号楼',x,4.34,z+12.67,8)
 area(x,z+14,74,10);row(x-30,z+21,x-10,z+21,3,.72);row(x+10,z+21,x+30,z+21,3,.72)
group('学生餐厅 · 三层','生活区')
# Set-back third storey, roof garden, orange screen and dining hall piers (01:13 / 01:43).
def dining(x,z):
 block(x,z,60,50,17.3)
 for y,w,d,h in [(0,60,50,9.75),(10.46,48,36,4.75)]:
  B(x,y+h/2,z,w,h,d,'glass')
  B(x,y+h+.34,z,w+1.38,.74,d+1.38,'pearl')
  for s in [-1,1]:
   if not y:
    B(x,4.86,z+s*25,60,1.54,.32,'ochre')
    B(x+s*30,4.86,z,.32,1.54,50,'ochre')
   for a in range(-int(w/2),int(w/2)+1,3):
    B(x+a,y+h/2,z+s*(d/2+.24),.94,h,1.06,'pearl')
   for a in range(-int(d/2),int(d/2)+1,3):
    B(x+s*(w/2+.24),y+h/2,z+a,1.06,h,.94,'pearl')
  B(x,y+h+.78,z,w,.17,d,'concrete')
 for s in [-1,1]:
  B(x,11.59,z+24.92*s,60,1.66,.24,'ochre')
  B(x+29.92*s,11.59,z,.24,1.66,49.6,'ochre')
  for u in range(-29,30):
   B(x+u,11.65,z+25.11*s,.116,1.76,.23,'light')
  for i in range(5):
   X=x+(i-2)*10.7
   B(X,11.17,z+21.5*s,9.6,.4,3.38,'hedge')
   for k in range(10):
    B(X-4+k*.88,11.41+.12*cos(k),z+(21.3+.68*cos(i+k))*s,.92,.49,1.42,['goldleaf','wine','hedge'][i%3])
 B(x,2,z+25.83,10,4,.4,'glass2')
 B(x,4.29,z+26.48,12,.48,4.3,'pearl')
 for k in range(-2,3):B(x+2*k,2,z+26.1,.14,4,.21,'frame')
 B(x-21.6,13,z+18.99,5.62,6.5,1.7,'pearl')
 sign('桑园餐厅',x-21.6,13,z+19.91,1.02,0,3)
 solar(x-2,z,39,26,16.11)
 for k in range(5):
  B(x-15+6*k,16.73,z-15,4.33,1.54,3.2,'aluminium')
  for n in [-1,1]:B(x-15+6*k+n,17.56,z-15,1.6,.09,1.6,'frame')
dining(-277,-90);sign('学生餐厅',-277,4.36,-61.81,9)
area(-277,-48,79,33);area(-277,-125,78,19)
hall(-283,-235,60,29,3,False,False,True)
B(-283,13.83,-235,57,.22,26,"lawn")
sign('学生活动中心',-283,4.3,-217.26,9)
group('生活服务站','生活区')
hall(-260,-3,23,14,1,False,False,True);sign('校园便利店',-260,4.35,7.21,8)
area(-260,11,31,14)
for i in range(5):bench(-289+i*8,-35)
# Matching the supplied aerial plan. Names for unbuilt groups describe the massing.
def drum(x,z,r0,lo,hi,mat,segments=80,rz=None):
 rz=rz or r0
 for j in range(segments):
  a=j*pi*2/segments;b=(j+1)*pi*2/segments
  def uv(t,y):return x+r0*cos(t),y,z+rz*sin(t)
  Q(mat,uv(a,lo),uv(a,hi),uv(b,hi),uv(b,lo))
  Q(mat,(x,hi,z),uv(b,hi),uv(a,hi))
def wing(x,z,w,d,f,skin='limestone',cap='roof',school=False):
 h=f*(4 if school else 3.45)
 block(x,z,w,d,h+1.4)
 B(x,h*.5,z,w,h,d,skin)
 B(x,.61,z,w+.46,1.22,d+.45,'plinth')
 for i in range(f):
  B(x,(i+.55)*h/f,z,w+.26,h/f*.61,d+.26,'glass2' if i%3 else 'glass')
  B(x,(i+.214)*h/f,z,w+.5,.16,d+.5,'pearl')
 for s in [-1,1]:
  for along in [True,False]:
   length=w if along else d;step=4.3 if school else 3.65
   cnt=math.ceil(length/step)
   for j in range(cnt+1):
    a=length*(j/cnt-.5);l=.58 if j%3==0 else .22
    if along:B(x+a,h/2,z+s*(d/2+.14),l,h,.53,skin)
    else:B(x+s*(w/2+.14),h/2,z+a,.53,h,l,skin)
 B(x,h+.17,z,w+1.18,.53,d+1.18,'pearl')
 B(x,h+.65,z,w+.78,.5,d+.78,cap)
 for s in [-1,1]:
  B(x,h+.97,z+s*d/2,w+.88,.33,.36,'ridge')
  B(x+w*s/2,h+.97,z,.37,.33,d+.82,'ridge')
 if min(w,d)>19:
  B(x,h+1.18,z,w*.51,.54,d*.51,'frame')
  B(x,h+1.56,z,w*.46,.42,d*.46,'glass3')
  for j in range(9):B(x+(j-4)*w*.052,h+1.8,z,.17,.12,d*.462,'aluminium')
 return h
def link(x,z,w,d):
 B(x,4.6,z,w,.54,d,'limestone')
 B(x,7.76,z,w+.52,.39,d+.5,'brass')
 B(x,6.19,z,w-.46,2.89,d-.46,'glass3')
 for s in [-1,1]:
  for j in [-1,1]:B(x+s*(w/2-.43),2.34,z+j*(d/2-.39),.5,4.68,.5,'concrete')
def courtpair(x,z):
 area(x,z,38,34,'soft',.062)
 for d in [-9,9]:
  a=x+d
  B(a,.083,z,15,.03,29,'turf')
  for s in [-1,1]:
   B(a+7.27*s,.118,z,.102,.02,28.72,'paint')
   B(a,.115,z+s*14.27,14.64,.022,.11,'paint')
   B(a,1.45,z+14*s,.17,2.9,.17,'frame')
   B(a,3.23,z+13.85*s,1.84,1.03,.1,'pearl')
  B(a,.12,z,14.62,.02,.1,'paint');strip(a,z,1.81,1.81,.094,'paint',.128,24)
def quad(x,z,s=1,green=False):
 cap='lawn' if green else 'roof'
 area(x,z,75,77,'stone')
 wing(x+28*s,z,14,66,4,'limestone',cap,True)
 for signum in [-1,1]:
  if x==387 and z==355 and signum==1:wing(378,381,24,14,4,'limestone',cap,True)
  else:wing(x-7*s,z+signum*26,56,14,4,'limestone',cap,True)
 area(x-6*s,z,40,30,'lawn',.056)
 for n in [-1,1]:grove(x-13*s,z+n*8,.83)
 B(x-15*s,4,z+34,12,.4,2.1,'brass')
group('北区 · 天际公寓与屋顶球馆','二期北区')
# Higher residences along the north avenue, with a low court building at the centre.
for x in [-371,-281,-191,75,177]:
 wing(x,-318,65 if x<0 else 79,17,12 if x<0 else 13,'pearl','ridge')
 area(x,-305,73,8,'tile')
for x in [68,180]:
 wing(x,-243,72,18,8,'limestone','roof')
 area(x,-226,78,15,'tile')
link(124,-243,39,6)
wing(-84,-259,70,58,4,'pearl','lawn',True)
for j in range(-2,3):B(-84+6.3*j,17.94,-259,5.35,.25,26,'glass2')
courtpair(-89,-209);courtpair(-47,-209)
for x,z in [(-368,-251),(-191,-259)]:
 wing(x,z,66,17,8,'limestone','ridge');area(x,z+12,68,6,'tile')
# Small north-east atrium pavilions and staggered campus blocks.
group('二期 · 庭院与共享连廊','二期北区')
for x,z in [(60,-148),(99,-174),(102,-133),(142,-150)]:
 area(x,z,36,36,'tile');wing(x,z,28,26,3,'pearl','pearl',True)
for x,z,w,d in [(79,-148,10,5),(102,-153,6,16),(122,-145,14,5)]:link(x,z,w,d)
area(107,-199,174,10,'pave')
area(89,-100,106,9,'tile');area(61,-116,8,30,'pave')
group('二期 · 东北生活院落','二期北区')
wing(214,-164,64,58,4,'limestone','pearl',True)
area(214,-127,82,19,'pave')
for j,z in enumerate([-91,-40,11]):
 wing(278,z,41,17,6,'limestone','roof')
 area(278,z+13,44,7,'tile')
 if j==2:
  wing(191,30,77,17,6,'limestone','roof')
  area(191,43,79,7,'tile')
  link(243,30,26,5)
  link(258,26,5,12)
 if j<2:link(284,z+25.5,5,33)
for z in [-209,-254,-299]:wing(271,z,54,18,6,'limestone','ridge')
link(270,-114,5,33)
# East sports complex, a fluted long-span arena, grandstand and second running track.
group('二期 · 体育馆与训练馆','二期运动区')
def gym(x,z,w,d,h):
 area(x,z,w+14,d+16,'tile')
 B(x,h/2,z,w,h,d,'glass');block(x,z,w,d,h+4)
 for s in [-1,1]:
  for i in range(21):B(x+s*w/2,h/2,z+d*(i/20-.5),.68,h,.43,'limestone')
  for i in range(25):B(x+w*(i/24-.5),h/2,z+s*d/2,.43,h,.65,'limestone')
  B(x,4.75,z+s*(d/2+2.7),w*.53,.58,6,'pearl')
 def top(u,v):return (x+u*(w/2+2),h+3.2*(1-u*u),z+v*(d/2+2))
 for i in range(50):
  a=i/25-1;b=a+.04
  Q('roof',top(a,-1),top(a,1),top(b,1),top(b,-1))
  for s in [-1,1]:
   U,Y,Z=top(a,s);X,H,_=top(b,s)
   Q('ridge',(U,h-1,Z),top(a,s),top(b,s),(X,h-1,Z))
  u,y,v=top(a,0);B(u,y+.07,z,.11,.17,d+4,'ridge')
 for s in [-1,1]:
  B(x,h+3.21,z+s*d*.17,w*.28,.54,d*.191,'aluminium')
  B(x,h+3.53,z+s*d*.17,w*.248,.13,d*.169,'glass3')
gym(367,-259,82,78,21)
sign('体育馆',367,7.6,-219.4,9)
wing(364,32,68,43,3,'pearl','roof',True)
sign('训练馆',364,5.3,54.08,8)
area(367,60,82,11,'pave')
# 01:28 in the film is a rendering. The white fan is a planned exterior.
group('会堂 · 扇形屋面与弧廊','会堂')
ax,az=161,270
def fan(t,r,h):
 return ax+r*cos(t),h,az-r*sin(t)
for j in range(48):
 a=j*pi/96;b=(j+1)*pi/96
 def ring(r,R,y,Y,m):
  Q(m,fan(a,r,y),fan(a,R,Y),fan(b,R,Y),fan(b,r,y))
 Q('tile',fan(a,60,.058),fan(b,60,.058),(ax,.058,az))
 ring(51,51,.058,8.78,'glass2')
 ring(51,54,8.78,9.07,'pearl')
 ring(54,54,9.07,9.59,'concrete')
 ring(54,44,9.59,11.23,'shell')
 ring(44,44,11.23,12.45,'glass')
 ring(44,36,12.45,13.47,'pearl')
 ring(36,35,13.47,15.23,'glass2')
 ring(35,22,15.23,18.1,'shell')
 Q('pearl',fan(a,22,18.1),fan(b,22,18.1),(ax,20,az))
 X,Y,Z=fan(a,51.14,4.43)
 B(X,Y,Z,.34,8.8,.34,'pearl' if j%3 else 'brass')
 if j%4==0:
  for u,v,y,Y in [(44,54,11.33,9.69),(36,44,13.58,12.56),(22,35,18.21,15.34)]:
   Q('aluminium',fan(a,u,y),fan(a,v,Y),fan(a+.005,v,Y),fan(a+.005,u,y))
for a in [0,pi/2]:
 for r1,r2,h,k in [(0,22,20,18.1),(22,35,18.1,15.23),(35,44,13.47,12.45),(44,51,11.23,10)]:
  Q('sand',fan(a,r1,.06),fan(a,r2,.06),fan(a,r2,k),fan(a,r1,h))
 for j in range(16):
  X,Y,Z=fan(a,1.6+j*3.09,4.29)
  B(X,Y,Z,2.52 if a==0 else .29,8.32,.29 if a==0 else 2.52,'glass')
 for k in range(8):
  X,Y,Z=fan(a,3+k*6.15,4.31)
  B(X,Y,Z,.57,8.4,.57,'pearl')
for k in range(17):
 d=sqrt(51**2-(k*3+1.5)**2)
 block(ax+1.5+k*3,az-d/2,3,d,20)
B(183,5.58,271.8,15,.49,4.67,'limestone');sign('会 堂',183,6.87,270.23,7)
for k in [-1,1]:B(183+6*k,2.79,273,.5,5.58,.5,'pearl')
span(139,248,162,248,8,'pave',.131)
span(183,270,183,282,7,'pave',.117)
span(183,282,199,287,6,'pave',.119)
span(199,287,199,326,6,'pave',.121)
group('二期 · 东南学院与屋顶庭院','二期东南区')
for j,z in enumerate([166,261,355]):
 quad(288,z,1)
 quad(387,z,-1,True)
 if j<2:
  link(316,z+47.5,6,30);link(359,z+47.5,6,30)
for z in [166,261,355]:link(338,z,37,6)
quad(192,355,1)
link(239,355,29,6)
wing(404,376,25,23,7,'glass2','ridge',True)
courtpair(174,306)
area(240,245,10,232,'pave')
for z in [211,307]:area(338,z,185,8,'pave')
# East arboretum, auxiliary courts and terraced lawns.
group('二期 · 林园步道与球场','二期东南区')
for u,v in [((136,154),(168,168)),((168,168),(191,149)),((191,149),(227,172)),((227,172),(236,209)),((236,209),(201,221)),((168,168),(161,206)),((161,206),(185,219)),((213,246),(241,248))]:
 span(*u,*v,4.8,'tile',.075)
for x,z in [(164,161),(210,180),(225,228)]:
 B(x,3.12,z,9,.46,7,'lawn')
 for s in [-1,1]:
  for d in [-1,1]:B(x+3.7*s,1.56,z+2.7*d,.25,3.12,.25,'wood')
group('西区 · 低层绿顶与架空通廊','楼宇')
for z in [166,277]:
 link(-309,z,58,7)
for z in [167,276]:wing(-185,z,34,37,3,'pearl','lawn')
for z in [166,277]:span(-226,z,-183,z,6,'tile',.057)
for s in [-1,1]:B(-368,14.25,361+9*s,62,.31,15,'lawn')


# Independent concrete bridges between the four west teaching blocks (01:31).
group('西区 · 架空步廊和双色慢行道','楼宇')
for x in [-271,-346]:
 link(x,221.5,5.1,45)
 for z in [166,277]:
  a=x+(32 if x>-300 else -32)
  area(a,z,34,27,'lawn',.059)
  for i in [-1,1]:
   B(a,6.45,z+i*14,29,.53,4.2,'sand')
   for u in [-12,-4,4,12]:
    B(a+u,3.21,z+i*14,.55,6.42,.59,'pearl');block(a+u,z+i*14,.55,.59,6.5)
for z in [126,214,322]:
 area(-305,z,198,5.4,'blueway' if z!=322 else 'redway',.091)
 for s in [-1,1]:B(-305,.106,z+s*2.84,198,.027,.21,'paint')
for x in [-408,-319,-215]:
 area(x,224,4.7,201,'redway' if x!=-319 else 'blueway',.082)
 B(x-2.65,.086,224,.72,.025,201,'apricot')
 for i in range(13):
  z=132+i*15
  if all(abs(z-a)>6 for a in [166,214,277,322]):grove(x+5,z,.72)
# A two-tone garden loop by the west pavilion; angled, sheltered walkway to the dorms.
for radius,m in [(24,'redway'),(26,'apricot'),(27,'blueway')]:strip(-187,163,radius,radius*.86,1.36,m,.107,84)
group('春华苑 · 连廊与餐厅前庭','生活区')
def gallery(x,z,w,d):
 B(x,4.65,z,w,.45,d,'pearl')
 B(x,4.92,z,w-.16,.12,d-.16,'sand')
 along=w>d
 for t in [-1,1]:
  B(x if along else x+t*(w/2-.08),5.02,z+t*(d/2-.08) if along else z,w if along else .14,.13,.14 if along else d,'ochre')
  B(x if along else x+t*(w/2-.08),6.02,z+t*(d/2-.08) if along else z,w if along else .13,.105,.13 if along else d,'ochre')
  for j in range(int(max(w,d)*3)):
   a=(j+.5)/3-max(w,d)/2
   B(x+(a if along else t*(w/2-.08)),5.51,z+(t*(d/2-.08) if along else a),.055,.96,.055,'ochre')
  for j in range(3):
   a=(j-1)*(max(w,d)*.5-1.35)
   X=x+(a if along else 1.72*t);Z=z+(1.72*t if along else a)
   if -334<X<-318:continue
   B(X,2.22,Z,.42,4.46,.42,'pearl');block(X,Z,.42,.42,4.7)
for j in range(5):
 z=11-42*j
 gallery(-341,z,4.4,21.7)
 area(-370,z,45,10,'lawn')
 for xx in [-387,-357]:grove(xx,z,.86)
for z in [-178,-136]:gallery(-325,z,24.6,4.4)
gallery(-309,-157,4.4,21.7)
gallery(-309,-120.5,4.4,9.9)
# Green courtyards, a walkway to the canteen and shaded seating
for x in [-318,-240]:
 area(x,-144,4.2,100,'tile')
 for z in [-186,-168,-148,-130,-108]:grove(x+2.9,z,.78)
for j in range(6):
 z=32-42*j
 area(-411,z,5,41,'tile')
 for a in [-12,0,12]:grove(-407,z+a,.9)
for x in [-299,-286,-268,-255]:
 for z in [-54,-42]:
  bed(x,z,6,6,0)
for x in [-318,-311]:
 for i in range(12):B(x,.075,-27+i*1.43,4.9,.028,.69,'paint')
for z in [-32,-14]:
 for i in range(8):B(-326+i*1.62,.068,z,.79,.024,4.66,'paint')
for x in [-310,-242]:
 for z in [-51,-31]:
  B(x,4.23,z,.24,8.46,.24,'basalt')
  for k in range(6):
   a=k*pi/3
   B(x+.63*cos(a),8.21,z+.63*sin(a),.31,.86,.32,'brass')
   B(x+.63*cos(a),8.81,z+.63*sin(a),.33,.42,.33,'lamp')
  B(x,7.89,z,1.53,.19,1.53,'wood')
  B(x,8.69,z,.53,1.54,.53,'wood');B(x,9.53,z,.38,.54,.38,'lamp')
for j in [-1,1]:
 for z in [147,235,301,383]:
  area(j*32,z,8,4.2,'redway',.106)
 for i in range(10):
  z=158+i*24
  if min(abs(z-k) for k in [189,245,307])>8:
   bed(39*j,z,1.17,11,0)
# A staggered office terrace and a solar roof on the west building beside the transfer road.
group('西区 · 屋顶平台与连廊','楼宇')
for z in [167,276]:
 B(-185,13.1,z,27,.63,29,'sand')
 B(-185,15.7,z,27,4.7,28,'pearl')
 B(-185,17.96,z,28,.37,29,'stone')
 for s in [-1,1]:
  B(-185+s*13.58,14.85,z,.28,1.4,26,'ochre')
  for i in range(-4,5): B(-185+2.55*i,16.1,z+14.13*s,1.46,.73,.14,'glass')
 link(-217,z,31,4.2)

# The two tracks share markings and start geometry.
def running_track(cx,cz,name):
 group(name,'运动区')
 area(cx,cz,103,196,'turf')
 for j in range(14):B(cx,.045,cz-45.5+7*j,64,.02,7,'turf' if j%2 else 'hedge')
 for j in range(9):
  q=36.5+j*1.22
  for s in [-1,1]:
   if j<8:B(cx+s*(q+.61),.06,cz,1.24,.052,85,'red')
   B(cx+s*q,.09,cz,.085,.015,85,'paint')
   for i in range(38):
    a=pi*i/38;b=a+pi/38
    def pp(t,u,y):return (cx+u*cos(t),y,cz+s*(42.5+u*sin(t)))
    for m,y,w in [('red',.086,1.24),('paint',.101,.096)]:
     if j<8 or m=='paint':Q(m,pp(a,q,y),pp(b,q,y),pp(b,q+w,y),pp(a,q+w,y))
 for s in [-1,1]:
  B(cx+32*s,.072,cz,.12,.02,101,'paint')
  B(cx,.072,cz+50*s,64,.02,.13,'paint')
  B(cx,.072,cz+34*s,39,.02,.13,'paint')
  for d in [-1,1]:
   B(cx+19.5*d,.072,cz+42*s,.13,.02,16,'paint')
   B(cx+3.66*d,1.25,cz+50*s,.13,2.5,.13,'paint')
  B(cx,2.5,cz+50*s,7.4,.13,.13,'paint')
 B(cx,.072,cz,64,.02,.13,'paint');strip(cx,cz,9,9,.13,'paint',.079)
 B(cx+41.4,.107,cz,9.5,.01,.28,'paint')
running_track(-174,-131,'田径场 · 400 米跑道')
running_track(364,-100,'二期 · 东田径场')
group('篮球场','运动区')
area(-90,-125,54,118,'soft')
for x in [-101,-80]:
 for z in [-85,-124,-163]:
  area(x,z,15,28,'rubber',.05)
  for s in [-1,1]:
   B(x+s*7.48,.068,z,.11,.03,28,'paint')
   B(x,.068,z+s*14,15,.03,.12,'paint')
   B(x,.069,z+s*11,4.6,.022,6,'red')
   strip(x,z+8*s,1.78,1.78,.1,'paint',.09,28)
   B(x,1.64,z+s*14.4,.18,3.28,.18,'ink')
   B(x,3.27,z+s*13.9,.15,.14,1.17,'ink')
   B(x,3.48,z+s*13.25,1.8,1.06,.11,'pearl')
   B(x,3.4,z+s*13.18,.65,.48,.03,'red')
   B(x,3.4,z+s*13.15,.55,.38,.03,'pearl')
   strip(x,z+s*12.84,.24,.24,.054,'red',3.05,24)
   for k in range(9):
    u=2*pi*k/9
    B(x+.217*sin(u),2.89,z+s*12.84+.217*cos(u),.014,.32,.014,'pearl')
  B(x,.073,z,15,.03,.1,'paint');strip(x,z,1.8,1.8,.10,'paint',.09,28)
group('校园道路与草坪','景观')
# Cut the basin out of the grass, instead of drawing water over a solid field.
for x0,x1,z0,z1 in [(-2750,2750,-2750,68),(-2750,2750,329,2750),(-2750,-170,68,329),(294,2750,68,148),(-154,2750,148,329)]:
 B((x0+x1)/2,-.17,(z0+z1)/2,x1-x0,.3,z1-z0,'grass')
def road(x,z,w,d):
 area(x,z,w+5,d+5,'stone',.004);area(x,z,w,d,'road',.013)
 if w>d:
  for a in range(0,w,8):B(x+a-w/2,.019,z,3,.009,.13,'line')
 else:
  for a in range(0,d,8):B(x,.019,z+a-d/2,.13,.009,3,'line')
for x,z,w,d in [(-422,49,12,714),(-326,-113,11,324),(-232,-115,10,337),(-148,228,12,352),(-303,227,12,348),(-96,-300,658,12),(-192,-22,268,10),(-271,-205,305,10),(-285,222,276,11),(0,402,864,10),(138,217,12,366),(-29,-59,224,10),(0,245,294,11),(0,348,293,10),(-238.5,71,375,10),(238.5,71,375,10),(433,47,12,710),(304,-178,8,238),(240,261,9,266),(287,71,308,10),(251,-104,6,180),(237,-248,6,104),(244,-196,14,4)]:road(x,z,w,d)
# Paths join the hills at the outermost two-metre terrain grid.
for a,b,c,d in [(82,-48,88,-39.26),(250,-52.74,254,-52.74),(-232,35,-222,35.38),(-88,30.63,-52,3),(-286,37.8,-303,38),(-240,34.2,-232,34.2),(138,34,145,23)]:
 span(a,b,c,d,4.35,'pave',.064)
# Walkways only, across the residential quarter and the west campus.
for x,z,w,d in [(-273,8,106,8),(-279,-156,92,7),(-276,-24,14,63),(-90,-40,66,58),(-174,-33,110,16),(-327,118,202,10),(-210,212,94,8),(-211,365,8,78),(-377,315,86,11),(-261,319,100,12),(-171,0,137,9),(0,-189,23,244)]:
 area(x,z,w,d)
# Recess the central pool. The old full-width ground and road slabs would
# otherwise fill the arch openings right up to the paving.
group('中心水池 · 水面与驳岸','景观')
waterline=-1.62
# Cross sections digitised by eye from the supplied master plan.
# The main waterway and west garden arm use one water level and meet at z=113.
def profile(t,keys):
 for (x,a,b),(u,c,d) in zip(keys,keys[1:]):
  if x<=t<=u:
   f=(t-x)/(u-x);f=f*f*(3-2*f)
   return a+(c-a)*f,b+(d-b)*f
 return 0,-1000
def river(x):
 if abs(x)<=40:return 108,40*sqrt(1-(x/41.4)**2)
 return profile(x,[(-170,108,0),(-166,106,7),(-158,106,7),(-124,101,7),(-84,99,10),(-42,105,9),(42,108,10),(70,106,12),(105,102,8),(144,109,9),(177,111,6),(216,100,5),(255,94,4.5),(284,92,4),(294,90,0)])
def creek(z):
 return profile(z,[(113,-162,4),(134,-162,3.3),(163,-159.8,2.2),(198,-164,3.1),(231,-159.6,2.4),(255,-163,3.4),(281,-159.8,2.3),(302,-162,3),(321,-165,4),(329,-164,0)])
def section(i,fn,lo,hi,arm=False):
 a,b=fn(i);c,d=fn(i+2)
 def pt(x,y,z):return (z,y,x) if arm else (x,y,z)
 def surface(m,*points):
  points=list(dict.fromkeys(points))
  if len(points)>2:
   a,b,c=points[:3]
   if (b[2]-a[2])*(c[0]-a[0])<(b[0]-a[0])*(c[2]-a[2]):points.reverse()
   Q(m,*points)
 surface('water',pt(i,waterline,a+b),pt(i+2,waterline,c+d),pt(i+2,waterline,c-d),pt(i,waterline,a-b))
 for side in [-1,1]:
  u=a+side*b;v=c+side*d;edge=hi if side==1 else lo
  if not arm and side==1 and i< -154:
   if -166<=i< -158:continue
   edge=113
  formal=not arm and -44<=i<44
  for y,Y,m in [(waterline-.08,-1.28,'basalt'),(-1.28,-.16,'plinth' if formal else 'basalt'),(-.16,.05,'stone')]:
   Q(m,pt(i,y,u),pt(i+2,y,v),pt(i+2,Y,v),pt(i,Y,u))
  level=.05 if formal else -.02
  surface('pave' if formal and -32<=i<32 else 'grass',pt(i,level,u),pt(i+2,level,v),pt(i+2,level,edge),pt(i,level,edge))
  w=.51 if formal else .32
  Q('pearl' if formal else 'stone',pt(i,.062,u),pt(i+2,.062,v),pt(i+2,.062,v+side*w),pt(i,.062,u+side*w))
  if not formal and i%4==0:
   # Low riverbank planting
   for j in range(3):
    t=.15+j*.32
    x,y,z=pt(i+2*t,.17,u+(v-u)*t+side*(.72+.13*sin(i+j)))
    if abs(x+148)<10 or abs(x-138)<10 or abs(x-270)<10 or arm and any(abs(z-h)<6 for h in [118,166,212,222,277,322]):continue
    B(x,y,z,.77,.32+.13*sin(x+z),.74,'hedge' if j else 'grass')
channels=[[i,*river(i)] for i in range(-170,295,2)]
tributary=[[z,*creek(z)] for z in range(113,330,2)]
for i,*_ in channels[:-1]:section(i,river,68,148)
for z,*_ in tributary[:-1]:section(z,creek,-170,-154,True)
# Carry the perimeter walk over the two canal mouths on thin stone slabs.
strip(0,108,41.63,40.28,3.24,'tile',.074,128)
for s in [-1,1]:
 def rim(t,d,y):return (s*(41.63+d)*cos(t),y,108+(40.28+d)*sin(t))
 for i in range(-9,9):
  a,b=i*pi/64,(i+1)*pi/64
  Q('plinth',rim(a,0,-.3),rim(a,3.24,-.3),rim(b,3.24,-.3),rim(b,0,-.3))
  for d in [0,3.24]:
   Q('stone',rim(a,d,-.3),rim(a,d,.074),rim(b,d,.074),rim(b,d,-.3))
# Short paved links between the ends of the east-west road and the library.
for side in [-1,1]:area(side*41.5,71.75,19,8.5,'pave',.056)

# West garden footbridges also serve the old paths.
crossings=[(118,8),(166,6),(212,8),(222,11),(277,6),(322,6)]
for z,d in crossings:
 area(-162,z,16,d,'tile',.116)
 for j in [-1,1]:
  if (z,j) in [(212,1),(222,-1)]:continue
  B(-162,.75,z+j*(d/2-.14),13,.11,.1,'oak')
  block(-162,z+j*(d/2-.14),13,.12,.9)
  for k in range(7):B(-168+2*k,.44,z+j*(d/2-.14),.14,.76,.14,'frame')

group('东西支路 · 跨渠桥','景观')
for x in [-148,138,270]:
 if x==270:
  area(x,101,12,57,'tile',.108)
  for j in [-1,1]:
   B(x+5.85*j,.88,94,.19,.14,21,'concrete');block(x+5.85*j,94,.21,21,1)
   for k in range(-5,6):B(x+5.85*j,.49,94+2*k,.16,.93,.16,'pearl')
  continue
 area(x,108,18,49,'tile',.108)
 for s in [-1,1]:
  X=x+s*8.75
  B(X,.86,108,.16,.18,34,'concrete')
  B(X,.48,108,.07,.07,34,'aluminium')
  block(X,108,.43,34,1.08)
  for k in range(-17,18,2):
   B(X,.56,108+k,.24,1,.24,'pearl')
   if (k+17)%8==0:B(X,1.13,108+k,.32,.15,.32,'lamp')

# Tianlai Bridge. Span count and rise are estimates, not surveyed dimensions.
# All deck components and the game sample the same half-metre longitudinal section.
def tianlai():
 start,end,step,rise=64,152,.5,1.9
 width=24
 spans=[(72,83.5),(85,98),(100,116),(118,131),(132.5,144)]
 levels=[round(.108+rise*sin(pi*i*step/(end-start))**2,4) for i in range(round((end-start)/step)+1)]
 def deck(z):
  t=max(0,min(len(levels)-1,(z-start)/step))
  i=min(int(t),len(levels)-2)
  return levels[i]+(levels[i+1]-levels[i])*(t-i)
 def line(x,z,y=0):return x,deck(z)+y,z
 # Continuous sloping beam, with separate underside and end caps.
 def beam(x,w,z0,z1,lo,hi,m,division=1):
  n=math.ceil((z1-z0)/division)
  def section(z):
   return [line(x+dx,z,y) for dx,y in [(-w/2,lo),(w/2,lo),(w/2,hi),(-w/2,hi)]]
  old=section(z0);Q(m,*old[::-1])
  for i in range(1,n+1):
   new=section(z0+(z1-z0)*i/n)
   for k in range(4):Q(m,old[k-1],old[k],new[k],new[k-1])
   old=new
  Q(m,*old)
 group('天赉桥 · 微拱桥面','天赉桥')
 areas.append([0,108,width,end-start,'tile'])
 for i in range(len(levels)-1):
  a=start+i*step;b=a+step
  Q('tile',line(-12,a),line(-12,b),line(12,b),line(12,a))
  for s in [-1,1]:
   Q('pearl',line(12*s,a),line(12*s,b),line(12*s,b,-.23),line(12*s,a,-.23))
   Q('bridgeBand',line(12*s,a,-.23),line(12*s,b,-.23),line(11.72*s,b,-.33),line(11.72*s,a,-.33))
   for center,w,m in [(11.26,.36,'plinth'),(10.86,.09,'brass'),(2.46,.18,'stone')]:
    u=s*(center-w/2);v=s*(center+w/2)
    Q(m,line(u,a,.009),line(u,b,.009),line(v,b,.009),line(v,a,.009))
 for z in [start,end]:
  Q('stone',line(-12,z),line(12,z),(12,-.03,z),(-12,-.03,z))
 group('天赉桥 · 五孔贯通拱券','天赉桥')
 # A solid stone spandrel only ABOVE each opening. The extruded inner arc
 # connects the two fascias. Water is visible all the way through each vault.
 def intrados(z,a,b):
  t=2*(z-a)/(b-a)-1
  return waterline-.04+(deck(z)-.87-waterline+.04)*max(0,1-t*t)**.63
 soffit=[waterline-.04]*len(levels)
 for i in range(len(levels)-1):
  z=start+step*i;v=z+step
  span=next(((a,b) for a,b in spans if a<=z and v<=b),None)
  if span:
   a,b=span
   h,k=intrados(z,a,b),intrados(v,a,b)
   soffit[i]=h;soffit[i+1]=k
   Q('soffit',(-11.72,h,z),(11.72,h,z),(11.72,k,v),(-11.72,k,v))
   for s in [-1,1]:
    X=11.72*s;outer=11.94*s
    Q('bridgeBand',(X,h,z),(outer,h,z),(outer,k,v),(X,k,v))
    Q('stone' if int((z-a)*2)%3 else 'limestone',(outer,h,z),(outer,k,v),(outer,k+.41,v),(outer,h+.41,z))
    Q('pearl',(X,h+.41,z),(outer,h+.41,z),(outer,k+.41,v),(X,k+.41,v))
    Q('bridgeBand',(X,h+.41,z),(X,k+.41,v),(X,k+.48,v),(X,h+.48,z))
  else:h=k=waterline-.04
  for s in [-1,1]:
   X=11.72*s;trim=.48 if span else 0
   Q('concrete',(X,h+trim,z),(X,k+trim,v),line(X,v,-.33),line(X,z,-.33))
 for s in [-1,1]:
  # A projecting, dressed pier on each bank and between adjacent arches.
  for z,w in [(70,2.8),(84.25,1.45),(99,1.92),(117,1.92),(131.75,1.45),(146,2.8)]:
   y=deck(z)-.39
   B(s*11.86,(y+waterline)/2,z,.56,y-waterline,w,'stone')
   B(s*12.04,waterline+.16,z,.94,.44,w+.23,'basalt')
   B(s*12.04,waterline+.44,z,.92,.17,w+.18,'plinth')
   B(s*11.89,y-.085,z,.73,.17,w+.1,'limestone')
  for a,b in spans:
   z=(a+b)/2;h=intrados(z,a,b)
   B(s*11.97,h+.25,z,.15,.55,.43,'pearl')
 group('天赉桥 · 随坡石栏与灯座','天赉桥')
 lights=[]
 for s in [-1,1]:
  X=11.75*s
  for w,lo,hi,m in [(.42,.005,.16,'stone'),(.11,.36,.45,'concrete'),(.17,.81,.97,'limestone'),(.235,.97,1.035,'pearl')]:
   beam(X,w,66,150,lo,hi,m)
  # Low collision heights are relative to this bridge, never building heights.
  block(X,108,.44,84,1.29)
  for z in range(66,151,2):
   y=deck(z);bright=(z-68)%8==0
   B(X,y+.57,z,.29,1.12,.29,'limestone')
   B(X,y+.2,z,.37,.17,.37,'concrete')
   B(X,y+1.13,z,.37,.11,.37,'stone')
   if bright:
    B(X,y+1.255,z,.313,.15,.313,'lamp')
    B(X,y+1.354,z,.38,.061,.38,'bridgeBand')
    lights.append([X,y+1.255,z])
 group('天赉桥 · 桥心花池','天赉桥')
 for z in [89,129]:
  a=z-10.5;b=z+10.5
  beam(0,4,a,b,-.04,.37,'plinth',.5)
  beam(0,4.08,a,b,.37,.45,'stone',.5)
  beam(0,3.68,a+.18,b-.18,.45,.598,'hedge',.5)
  bushes.append([0,z,3.6,20.6,1]);block(0,z,4.08,21,.76)
 return dict(start=start,end=end,step=step,levels=levels,halfWidth=width/2,soffit=soffit,spans=spans,lights=lights,water=waterline)
bridge=tianlai()
group('礼仪轴 · 沿岸步道与树阵','景观')
for s in [-1,1]:
 for z in [67,150]:lamp(s*13,z)
 for z in [55,156,202,274,318,365]:
  if z!=55:
   bed(s*22,z,5,26,1 if z in (156,274) else 0)
  for j in [-1,1]:lamp(s*18,z+j*10)
  if z>160:bench(s*17,z-6)
 row(s*33,156,s*33,388,25,1.06);row(s*38,155,s*38,387,18,.63)
 row(s*60,53,s*111,53,5,.86)
 row(s*61,-38,s*125,-38,6)
 row(s*23,-283,s*23,-54,21)
 for i in range(5):
  grove(s*(25+7*i),61,1);bed(s*30,47,21,5,1) if i==0 else None
 for i in range(6):
  grove(s*(33+6*i),-56,.85)
 for x in [148,303]:
  row(s*x+10,132,s*x+10,391,22)
 for z in [180,232,270,319,374]:
  area(s*41,z,31,8,'tile')
area(0,279.25,61,262.5,'tile',.057)
area(0,58,140,16,'tile',.061)
for z in [185,220,265,305]:
 bed(0,z,5.9,26,1)
# South gate and formal axis, aligned to the 00:33 and 00:53 aerial views.
group('南门 · 三跨石材门楼','南门广场')
area(0,436,148,68,'tile',.064)
# A wide vehicle bay flanked by pedestrian gates and stone-clad lodges.
for s in [-1,1]:
 for at,w in [(16.25,8.5),(32.75,8.5)]:
  X=s*at
  B(X,4.21,415.5,w,8.2,10.2,'sand')
  B(X,.52,415.5,w+.17,.9,10.38,'basalt')
  block(X,415.5,w+.17,10.4,10.8)
  for side in [-1,1]:
   z=415.5+side*5.115
   for j in range(1,8):B(X,.5+j*.94,z,w,.026,.024,'joint')
   for j in range(1,6):B(X-w/2+j*w/6,4.52,z,.026,7.14,.023,'joint')
   if at<20:
    B(s*16.94,3.37,z+side*.046,1.14,3.75,.085,'glass')
    for j in range(6):B(s*16.94,1.69+j*.66,z+side*.11,1.17,.066,.093,'basalt')
    B(s*14,4.16,z+side*.058,.95,5.8,.12,'pearl')
    sign('河南信息科技学院',s*14,4.16,z+side*.15,.84,0 if side>0 else pi,3)
   else:
    for x in [-2.42,2.42]:B(X+x,4.42,z+side*.047,.25,7.15,.17,'limestone')
  for k in [-1,1]:
   u=X+k*(w/2+.043)
   B(u,3.17,415.5,.093,4.58,5.9,'glass')
   for i in range(-2,3):B(u+k*.08,3.14,415.5+i*1.37,.12,4.55,.079,'aluminium')
  for j in [-1,1]:
   B(X,7.76,415.5+j*5.2,w+.12,.24,.39,'pearl')
   B(X,7.55,415.5+j*5.29,w,.083,.12,'brass')
  bed(X,421.46,w-.14,1.36)
 for j in range(4):
  x=s*(21.26+j*2.1)
  B(x,.58,417,.36,1.04,1.13,'aluminium');B(x,1.14,417,.38,.11,1.17,'frame')
  B(x,1.206,417.3,.24,.04,.27,'lamp')
 # Folded gates in the open position leave a clear central passage.
 for k in range(12):
  x=s*(8.62+k*.273)
  B(x,.89,418.2,.078,1.66,.45,'frame')
  for j in [-1,1]:
   Q('ridge',(x,.24,418.2+j*.23),(x+.07,.24,418.2+j*.23),(x+.34*s,1.54,418.2+j*.23),(x+.34*s-.07,1.54,418.2+j*.23))
 for j in [8.5,11.66]:block(j*s,418.2,.23,.63,1.8)
 block(s*10.12,418.2,3.18,.54,1.7)
 for j in range(6):
  X=s*(39+5.65*j)
  B(X,1.1,414,.46,2.18,.55,'pearl');B(X,2.24,414,.64,.16,.7,'ridge')
  if j<5:
   B(X+s*2.82,1.44,414,5.64,.12,.14,'frame')
   B(X+s*2.82,.27,414,5.64,.51,.46,'limestone')
   for k in range(16):B(X+s*(.29+k*.34),1,414,.055,1.2,.065,'frame')
 block(53*s,414,29,.55,2.1)
 for k in [30,38,44]:grove(k*s,424,.67)
 for k in [24,39,57]:lamp(k*s,425)
group('南门 · 叠檐与三组透空格栅','南门广场')
for x,w in [(0,24),(-24.5,8),(24.5,8)]:
 B(x,8.32,415.5,w,1.34,10.2,'sand')
 for j in [-1,1]:
  B(x,7.78,415.5+j*5.18,w,.22,.34,'pearl')
  B(x,7.61,415.5+j*5.11,w,.108,.22,'basalt')
 for j in range(-2,3):B(x+j*w*.18,7.56,415.5,.22,.13,8.8,'lamp')
for s in [-1,1]:
 B(s*24.1,8.59,415.5,27.6,.65,10.36,'sand')
 B(s*24.1,8.96,415.5,29.4,.31,11.45,'basalt')
 B(s*24.1,9.21,415.5,30.3,.25,12.43,'ridge')
 B(s*32.95,9.36,415.5,7.7,.1,9.4,'pearl')
 B(s*32.8,8.77,415.5,9.1,.095,12,'lamp')
 B(0,9.46,415.5+s*5.16,53,.96,.32,'sand')
 B(0,9.99,415.5+s*5.6,56,.26,1.72,'basalt')
 B(0,10.17,415.5+s*5.88,57,.18,1.76,'ridge')
 B(s*16.27,9.79,415.5,10.54,.84,10.1,'ridge')
 B(s*27.48,9.79,415.5,2,.84,10.12,'ridge')
 # Retain the interactive horizontal name panel, flush with the lintel.
 sign('河南信息科技学院',0,8.57,415.5+s*5.21,18.8,0 if s>0 else pi,2)
for x,w,n in [(0,22,9),(-24,5,2),(24,5,2)]:
 B(x,9.45,415.5,w,.16,10,'shade')
 for j in range(n+1):B(x+w*(j/n-.5),9.7,415.5,.22,1.03,10.05,'aluminium')
 for j in range(4):B(x,9.73,410.52+j*3.32,w,.99,.22,'ridge')
# Curved approach road, matching the crescent shaped median in the promotional film.
group('南门 · 弧形车道与花境','南门广场')
for k in range(100):
 def p(t,v,y):return (t*74,y,444+23*t*t+v)
 a=k/50-1;b=(k+1)/50-1
 for v,w,m,y in [(-8,16,'road',.085),(-8.5,.5,'stone',.091),(8,.5,'stone',.091),(-7.55,.15,'line',.096),(7.4,.15,'line',.096)]:
  Q(m,p(a,v,y),p(a,v+w,y),p(b,v+w,y),p(b,v,y))
 if k%5<3:Q('line',p(a,-.08,.098),p(a,.08,.098),p(b,.08,.098),p(b,-.08,.098))
for s in [-1,1]:
 for x in [12,33,48]:
  drum(s*x,461+x*x*.0025,5.5,.069,.31,'hedge',36,2.6)
  strip(s*x,461+x*x*.0025,3,1.1,1,'goldleaf',.35,36)
  trees.append([s*x,461+x*x*.0025,.68,4])
# Sunken circular flower motif. The radial paths meet a low central bed.
group('礼仪轴 · 同心圆庭与曲线花带','景观')
drum(0,359,16,.062,.105,'pave',96)
for j in range(7):
 strip(0,359,3.4+j*1.83,3.4+j*1.83,.25 if j!=4 else .65,'brass' if j in [4,6] else 'plinth',.122,96)
drum(0,359,3.25,.105,.45,'hedge',60)
strip(0,359,3,3,.32,'goldleaf',.472,64)
block(0,359,5.7,5.7,.51)
for s in [-1,1]:
 for x,w,m in [(44.1,8.3,'blueway'),(34.3,4.65,'redway'),(29,5.3,'pave'),(24.55,3.3,'hedge')]:
  area(s*x,273,w,247,m,.093)
 for x in [31.8,36.75,39.8]:B(s*x,.1,273,.16,.046,247,'sand')
 for x in [4.95,5.6,15.25]:B(s*x,.088,273,.19,.026,247,'stone')
 for lo,hi in [(197,234),(253,289),(297,343),(375,397)]:
  for i in range(48):
   def stripe(k,u,y):
    a=k/48;v=sin(pi*a*4+.48)*1.08
    return (s*(5.9+u+v*min(1,u*.5)),y,lo+(hi-lo)*a)
   for left,right,m,y in [(0,4.1,'lawn',.14),(4.1,5.8,'goldleaf',.19),(5.8,7.1,'wine',.157),(7.1,10,'hedge',.152)]:
    Q(m,stripe(i,left,y),stripe(i+1,left,y),stripe(i+1,right,y),stripe(i,right,y))
 for z in [184,245,307,397]:
  area(s*43,z,20,8,'blueway',.108)
  for k in range(-3,4):B(s*(32+k*1.19),.122,z,.61,.018,6.6,'paint')
area(0,398,248,6,'blueway',.099)
area(0,404,248,5,'redway',.111)
group('西门 · 门廊','景观')

for s in [-1,1]:
 B(-430,2.2,71+18*s,7,4.4,14,'limestone')
 B(-430,4.67,71+18*s,10,.55,18,'roof')
 block(-430,71+18*s,7,14)
B(-429,5.3,71,9,1.2,44,'concrete');sign('河南信息科技学院',-424.4,5.36,71,14,pi/2,1)
area(-430,71,22,46)
group('沿路绿化','景观')
for i in range(32):
 x=-410+26*i
 for z in [60,80,-288,394]:
  if not(abs(x)<58 or abs(x+303)<10 or abs(x+148)<9 or abs(x-138)<8):
   grove(x,z);lamp(x+3,z)
for x in [-411,-337,-316,-222,-156,157,258,425]:
 for i in range(22):
  z=-270+i*30
  if (-228<x<-120 and -233<z<-25) or (x>246 and z<80) or (135<x<230 and 125<z<400):continue
  if abs(z-106)<21 or any(abs(x-a)<w/2+4 and abs(z-b)<d/2+5 for a,b,w,d,h in solids):continue
  grove(x,z);lamp(x,z+4)
for _ in range(1850):
 x=r(-422,425);z=r(-295,398)
 if abs(x)<70 and z>-65 or abs(river(x)[0]-z)<river(x)[1]+1.5:continue
 if any(abs(x-a)<w/2+3 and abs(z-b)<d/2+4 for a,b,w,d,h in solids):continue
 if any(abs(x-a)<w/2+1 and abs(z-b)<d/2+1 for a,b,w,d,m in areas):continue
 if any((x-a)**2+(z-b)**2<39 for a,b,*_ in trees):continue
 grove(x,z,r(.73,1.3))
for s in [-1,1]:
 row(s*449,-340,s*449,428,84,1.3)
 row(-449,s*390+58,446,s*390+58,94,1.3)
def stand(cx,cz,name):
 group(name,'运动区')
 for i in range(6):
  B(cx-50.5-i, .16+i*.22, cz-1,1.04,.31+i*.44,104,'stone')
  for n in range(39):
   B(cx-50.45-i,.39+i*.44,cz-49+n*2.5,.58,.16,2,'rubber' if (n//5+i)%3 else 'glass3')
 block(cx-53,cz-1,6.4,105,2.9)
 for z in range(cz-49,cz+52,12):
  B(cx-56.5,3.26,z,.38,6.52,.38,'frame')
 B(cx-52.6,6.5,cz-1,9.5,.43,108,'pearl')
 for x in [cx-47,cx+48]:
  for z in [cz-91,cz+92]:
   B(x,9,z,.24,18,.24,'frame')
   for xx in [-1,0,1]:B(x+xx*1.2,18,z,1,1.16,.52,'lamp')
stand(-174,-131,'田径场 · 看台及遮阳棚')
stand(364,-100,'二期 · 东场看台与顶棚')
group('教学楼门廊','楼宇')
for m,z in enumerate([189,307]):
 for s in [-1,1]:
  B(53*s,1.88,z,.42,3.76,8,'glass')
  for w in [-3.9,-2,0,2,3.9]:B(52.72*s,1.88,z+w,.16,3.76,.12,'aluminium')
  for w in [-4.6,4.6]:B(49.3*s,2.26,z+w,.5,4.52,.5,'limestone')
  B(51*s,4.55,z,6.1,.4,11,'pearl')
  B(50*s,4.33,z,3.5,.09,8,'oak')
  area(s*43,z,22,10,'tile',.068)
  for w in [-8,8]:bed(s*49,z+w,3,4,1)
  block(s*49.3,z-4.6,.58,.58,4.5);block(s*49.3,z+4.6,.58,.58,4.5)
# Exclude vegetation from stadium, sidewalks, entrances and the occupied footprints.
trees[:]=[(x,z,s,i) for x,z,s,i in trees if not(-237<x<-60 and -228<z<-32) and not(34<abs(x)<53 and min(abs(z-189),abs(z-307))<8)
 and not any(abs(x-a)<w/2+.45 and abs(z-b)<d/2+.45 for a,b,w,d,h in solids)
 and not any(abs(x-a)<w/2 and abs(z-b)<d/2 for a,b,w,d,m in areas if m=='road')
 and not any(abs(x-a)<4 and abs(z-b)<4 for a,b in [(-48,189),(-47,307),(-371,47),(-277,-58),(-260,10),(14,57)])]
# The campus project documents give the four road names. Lane and junction layout is estimated.
group('微子大街 · 钜新路 · 八一路 · 淇水关东路','外围道路')
avenues=[('微子大街',-470,64,24,842),('钜新路',482,64,24,842),('八一路',6,-356,976,24),('淇水关东路',6,484,976,24)]
for name,x,z,w,d in avenues:
 horizontal=w>d;length=max(w,d)
 area(x,z,w+9,d+9,'stone',.014);area(x,z,w,d,'road',.044)
 def roadbox(a,b,y,L,W,H,m):
  if horizontal:B(x+a,y,z+b,L,H,W,m)
  else:B(x+b,y,z+a,W,H,L,m)
 for s in [-1,1]:
  for dd in [1.5,10.9]:roadbox(0,s*dd,.055,length-65,.17,.018,'line')
  for u in range(-int(length/2)+26,int(length/2)-26,9):
   roadbox(u,s*6,.056,4.2,.16,.016,'paint')
  for u in range(-int(length/2)+39,int(length/2)-21,32):
   if abs(u)<27:continue
   roadbox(u,s*12.5,4.6,.18,.18,9.2,'frame')
   roadbox(u,s*10.8,9.1,.17,3.7,.17,'frame')
   roadbox(u,s*9,9,.67,1.76,.19,'lamp')
   lamps.append([x+u if horizontal else x+s*9,z+s*9 if horizontal else z+u])
  for dist in [length/2-30,21]:
   for i in range(-10,11):roadbox(s*dist,i*1.04,.064,4.9,.48,.026,'paint')
  roadbox(s*40,s*14,1.91,.15,.15,3.82,'frame')
  if horizontal:sign(name,x+s*40,3.8,z+s*14,7.3,0)
  else:sign(name,x+s*14,3.8,z+s*40,7.3,pi*.5)
  mid=(length/2-57)
  roadbox(s*(mid/2+25),0,.19,mid,2.4,.35,'concrete')
  roadbox(s*(mid/2+25),0,.38,mid-.4,1.86,.4,'hedge')
  for u in range(31,int(length/2)-32,15):
   if horizontal:grove(x+s*u,z+18*s,.81)
   else:grove(x+18*s,z+s*u,.81)
for x,z,w,d in [(-442,71,33,16),(0,468,60,11),(0,-323,19,44),(450,71,52,12)]:
 area(x,z,w,d,'road',.05)
for s in [-1,1]:
 for i in range(5):B(s*(14+i*2),.076,444,.17,.015,11,'line')
# Landscaping based on a continuous height field. The game interpolates exactly these samples.
landforms=[];paths=[];blooms=[]
def terrain(x,z):
 for x0,z0,n,m,vals in landforms:
  a=(x-x0)/2;b=(z-z0)/2
  if a<0 or b<0 or a>=n-1 or b>=m-1:continue
  i=int(a);j=int(b);u=a-i;v=b-j;idx=i+j*n
  h0,h1,h2,h3=[vals[idx+k] for k in (0,1,n,n+1)]
  return h0+(h1-h0)*u+(h3-h1)*v if u>v else h0+(h2-h0)*v+(h3-h2)*u
 return 0.
def park(x0,z0,n,m,rolls,title):
 group(title,'起伏花园')
 def sample(i,j):
  x=x0+i*2;z=z0+j*2
  edge=min(1,min(i,j,n-1-i,m-1-j)/9)
  natural=sum(h*math.exp(-((x-a)/w)**2-((z-b)/d)**2) for a,b,w,d,h in rolls)
  return (edge**2*(3-2*edge))*(natural+.32+.19*cos(x*.15+z*.19))
 vals=[sample(i,j) for j in range(m) for i in range(n)]
 landforms.append([x0,z0,n,m,vals])
 def vertex(i,j):return (x0+2*i,vals[i+n*j]+.01,z0+2*j)
 for i in range(n-1):
  for j in range(m-1):
   Q('grass',vertex(i,j),vertex(i,j+1),vertex(i+1,j+1),vertex(i+1,j))
 def lane(a,off=0):
  return (x0+a*2*(n-1),z0+(m-1)*(1+.28*sin(2*pi*a)+.095*cos(5*pi*a))+off)
 def pt(a,w):
  x,z=lane(a,w);return (x,terrain(x,z)+.069,z)
 for j in range(144):
  a=j/144;b=(j+1)/144
  for k,l,mx in [(-2.14,-2,'pearl'),(-2,0,'mint'),(0,2,'blueway' if x0<0 else 'apricot'),(2,2.14,'pearl')]:
   Q(mx,pt(a,k),pt(a,l),pt(b,l),pt(b,k))
  x,z=lane(a);paths.append([x,z])
  if j%12==4:
   for s in [-1,1]:
    X,Z=lane(a,2.43*s);Y=terrain(X,Z)
    B(X,Y+.36,Z,.17,.72,.17,'ink');B(X,Y+.78,Z,.2,.18,.2,'lamp')
  if j%4==2:
   for s in [-1,1]:
    X,Z=lane(a,4.45*s+sin(j*.2))
    blooms.append([X,Z,s+j%3])
 for a in [.11,.27,.58,.84]:
  for s in [-1,1]:
   x,z=lane(a,7*s);grove(x,z,1.22)
park(-222,8,68,26,[(-191,38,21,15,4.5),(-139,26,26,18,5.9),(-110,47,14,11,2.6)],'西花园 · 林坡与石径')
park(88,-117,82,72,[(132,-83,23,26,6.5),(182,-42,29,34,8.9),(211,-93,28,20,6),(139,-5,28,16,4),(224,6,17,20,3.8)],'东花园 · 起伏草坡')
park(-286,17,24,20,[(-264,36,14,13,3.6)],'生活区 · 绿丘')
trees[:]=[(x,z,s,i) for x,z,s,i in trees if not(any((x-a)**2+(z-b)**2<10 for a,b in paths))
 and not(abs(x)<14 and (z<-305 or z>423)) and not (x< -428 and abs(z-71)<10) and not(x>422 and abs(z-36)<11)
 and not (143<x<220 and 211<z<284) and not(306<x<419 and -204<z<5) and not(abs(x)<58 and z>404) and not (x>410 and abs(z-71)<10)]
group('花境 · 季节花带','起伏花园')
for x,z,k in blooms:
 for j in range(9):
  a=x+r(-1.65,1.65);b=z+r(-.75,.75);y=terrain(a,b)
  B(a,y+.16,b,.48,.32,.45,'hedge')
  B(a,y+.377,b,.21,.15,.22,['cherry','light','pearl','red','brass'][k])
# A pergola near the summit, with an open center.
group('东花园 · 观景廊','起伏花园')
for j in range(8):
 for d in [-1,1]:
  x=172+j*3;z=-41+3*d;y=terrain(x,z)
  B(x,(y+13)*.5,z,.29,13-y,.29,'wood');block(x,z,.33,.33,14)
  B(x,12.83,z,.36,.2,.38,'lamp')
for j in range(34):B(170+j*.76,13.5,-41,.22,.31,8.6,'oak')
for d in [-1,1]:B(182.6,13.16,-41+d*3,25.8,.43,.42,'wood')
# The deck follows the garden along the crest and connects the pavilion to the main walk.
group('东花园 · 双环游径与木平台','起伏花园')
def footpath(points,w,mat):
 poly=[]
 for (x,z),(a,b) in zip(points,points[1:]):
  n=math.ceil(math.hypot(x-a,z-b)*1.35)
  for j in range(n):poly.append((x+(a-x)*j/n,z+(b-z)*j/n))
 poly.append(points[-1]);paths.extend([[x,z] for x,z in poly])
 last=None
 for j,(x,z) in enumerate(poly):
  a,b=poly[max(0,j-1)];c,d=poly[min(len(poly)-1,j+1)]
  yaw=math.atan2(d-b,c-a)
  def section(t):
   u=x+t*sin(yaw);v=z-t*cos(yaw)
   return (u,terrain(u,v)+.093,v)
  edge=[section(-w-.11),section(-w),section(0),section(w),section(w+.11)]
  if last:
   for k in range(4):Q(mat if k in (1,2) else 'stone',last[k],last[k+1],edge[k+1],edge[k])
  last=edge
  if j%24==13:
   u,y,v=section(w+.54)
   B(u,y+.29,v,.13,.75,.13,'ink');B(u,y+.73,v,.16,.14,.16,'lamp')
footpath([(115,-34),(122,-17),(130,-8),(144,-4),(158,-10),(166,-24),(170,-35),(171,-41)],1.32,'tile')
footpath([(194,-41),(201,-46),(212,-61)],1.32,'tile')
footpath([(145,26),(144,-4)],1.35,'pave')
footpath([(171,-41),(194,-41)],2.62,'wood')
footpath([(129,-31),(128,-47),(135,-64),(151,-78),(173,-83),(186,-78),(192,-68)],1.04,'pave')
trees[:]=[(x,z,s,i) for x,z,s,i in trees if (not (85<x<253 and -119<z<28) or not any((x-a)**2+(z-b)**2<8 for a,b in paths)) and not(168<x<197 and -47<z<-35)]
# Tall lights along the streets and short lamps in both gardens.
for s in [-1,1]:
 for j in range(0,7):
  x=172.8+j*3;z=-41+2.81*s
  B(x,12.98,z,2.34,.07,.075,'lamp')
# Retain circulation where it crosses a landscaped patch.
for mesh in groups:
 if mesh['name']=='沿路绿化':
  for b in mesh['b']:b[2]+=terrain(b[1],b[3])
# Planned foliage bands on both banks; entrance court and sports surfaces stay unobstructed.
def avenue(points,n,tint,scale=1):
 for (x,z),(a,b) in zip(points,points[1:]):
  m=max(1,round(math.hypot(x-a,z-b)/n))
  for j in range(m):
   t=j/m;X=x+(a-x)*t;Z=z+(b-z)*t
   if any(abs(X-u)<w*.5+1 and abs(Z-v)<d*.5+1 for u,v,w,d,h in solids):continue
   if any((X-u)**2+(Z-v)**2<10 for u,v in paths):continue
   if any((X-u)**2+(Z-v)**2<6 for u,v,*_ in trees):continue
   trees.append([X,Z,scale*r(.86,1.09),tint])
for side in [-1,1]:
 avenue([(side*29,155),(side*29,389)],7.15,3,.84)
 avenue([(side*16,-290),(side*16,-78),(side*28,-61)],5.8,9,1.15)
 avenue([(side*78,53),(side*100,63),(side*173,61),(side*228,47),(side*264,49)],5.7,9)
 avenue([(side*20,164),(side*20,380)],6.1,9,.795)
 for d,k in [(0,9),(12,10),(23,9)]:
  avenue([(side*76,8+d),(side*111,15+d),(side*149,11+d),(side*185,5+d),(side*216,-7+d)],5.3,k,.905)
 avenue([(side*77,86),(side*170,86),(side*235,81)],6.1,9,.78)
 avenue([(side*71,422),(side*84,446),(side*134,448)],5.6,9)
for z in [129,214,301,392]:avenue([(241,z),(434,z)],6.2,2,.91)
for x in [426,441]:avenue([(x,-302),(x,49)],6.1,5,1.2)
for x in [-449,-434,451]:avenue([(x,-306),(x,58)],6.3,2,1.18)
avenue([(-404,-333),(-52,-333),(16,-333),(408,-333)],6.4,3,1.24)
for d in range(3):avenue([(-244+d*7,-202),(-250+d*7,-69)],6,5)
for j in range(100):
 x=r(145,234);z=r(129,215)
 if all((x-u)**2+(z-v)**2>40 for u,v,*_ in trees):grove(x,z,r(.82,1.35))
for k,(x,z,sc,i) in enumerate(trees):
 if abs(abs(x)-33)<.3 and 156<=z<=388:trees[k]=[31.25*(1 if x>0 else -1),z,sc*.51,3]
 elif abs(abs(x)-23)<.1 and -282<z<-61:trees[k]=[x,z,sc,4]
# Tree belts around the perimeter and the low planting on either side of the entry.
for x in [-440,442]:
 for z0,z1 in [(-325,51),(96,422)]:avenue([(x,z0),(x,z1)],5,6,1.34)
for z in [415,425,437,454]:
 for d in [-1,1]:
  avenue([(d*79,z),(d*409,z+4*sin(z))],6.6,3 if z!=454 else 5,1.29)
for x in [125,-127]:
 for v in [0,1]:avenue([(x,141+v*120),(x,230+v*120)],5.6,3,1.12)
for j in range(320):
 x=r(154,230);z=r(128,216)
 if all((x-u)**2+(z-v)**2>26 for u,v,*_ in trees):grove(x,z,.96)
for s in [-1,1]:
 for x in [s*28,s*38]:
  avenue([(x,-290),(x,-81)],7.6,3,.96)
for x in [255,323,346,425]:
 for z0 in [128,226,323]:avenue([(x,z0),(x,z0+62)],5.6,3,.85)
for s in [-1,1]:
 for i in range(3):
  avenue([(s*69,5+i*9),(s*97,20+i*9),(s*161,11+i*9),(s*203,-4+i*9)],5.1,9 if i!=1 else 10,.86)
# Main navigation points need enough free space for walking onto the plaza.
checkpoints=[(0,465),(405.4,-100),(367,-209),(183,277),(6.4,109),(181,-42),(-139,26),(76,-119),(273,207),(-48,189),(-47,307),(-371,47),(-277,-58),(-260,10),(14,57)]
trees[:]=[(x,z,s,i) for x,z,s,i in trees if not (26<abs(x)<40 and 149<z<396 and min(abs(z-h) for h in [189,245,307,394])<4) and not any((x-u)**2+(z-v)**2<13 for u,v in checkpoints) and not (abs(x)<53 and 404<z<466 and not (z>460 and abs(x) in (12,33,48))) and not (x>409 and abs(z-71)<10) and not(abs(x)<12 and z< -295)]
# Fictional neighbourhood beyond the playable ring. Keep main roads continuous in the air.
group('淇滨 · 城市路网','远景')
for x in [-875,-680,-470,-225,0,247,482,675,880]:
 for a,b in ([(-1290,1280)] if x< -490 or x>495 else [(-1290,-368),(496,1280)]):
  B(x,-.061,(a+b)*.5,19,.146,b-a,'road')
  B(x,.014,(a+b)*.5,.36,.006,b-a,'line')
for z in [-960,-745,-546,-356,-154,68,292,484,670,875]:
 for a,b in ([(-1370,1370)] if z<-370 or z>500 else [(-1370,-482),(494,1370)]):
  B((a+b)*.5,-.064,z,b-a,.146,18,'road')
  B((a+b)*.5,.013,z,b-a,.006,.35,'line')
group('远景 · 街区与屋顶','远景')
for ix,(L,R) in enumerate(zip([-875,-680,-470,-225,0,247,482,675],[-680,-470,-225,0,247,482,675,880])):
 for a,b in zip([-960,-745,-546,-356,-154,68,292,484,670],[-745,-546,-356,-154,68,292,484,670,875]):
  if -470<=L<482 and -356<=a<484:continue
  if r(0,1)<.13:continue
  tall=r(16,65);skin=random.choice(['limestone','plinth','brick','concrete','pearl','stone'])
  B((L+R)/2,-.07,(a+b)/2,R-L-35,.165,b-a-36,random.choice(['lawn','hedge','grass','hedge']))
  for j in range(4):
   if j and r(0,1)<.18:continue
   x=L+(R-L)*(.26+.48*(j%2))+r(-9,9);z=a+(b-a)*(.27+.46*(j//2))+r(-9,9)
   w=r(27,55);d=r(18,33);h=3+4*int(tall*r(.56,1.45)/4)
   B(x,h/2,z,w,h,d,skin)
   B(x,h+.4,z,w+.86,.9,d+.86,'ridge')
   B(x+3,h+1.8,z,w*.32,3.6,d*.5,'concrete')
   B(x,2.6,z,w+7,5.2,d+4,'glass')
   for q in range(7,h,4):
    B(x,q,z,w+.18,1.89,d+.18,'glass3' if ix%2 else 'glass2')
   for s in (-1,1):
    B(x+w*.36*s,h/2,z,2.43,h,d+.65,skin)
    B(x,h/2,z+d*.3*s,w+.7,h,1.6,skin)
    B(x,h+.8,z+s*(d/2-.3),w,.91,.5,'pearl')
# Set the trees inside the raised beds after clearing routes and roadways.

# Run once after all land parcels, path strips, street approaches and rows exist.
def clear(x,z):
 if -201<z<24 and (abs(x+341)<5 or abs(x+309)<5 and z<-114):return False
 if -344<x<-305 and min(abs(z+178),abs(z+136))<5:return False
 for u,v,w,d,m in areas:
  if m not in ('road','blueway','redway','rubber','soft','turf','tile','pave'):continue
  gap=1.05 if m=='road' else .44
  if abs(x-u)<w/2+gap and abs(z-v)<d/2+gap:return False
 a,b=river(x);c,d=creek(z)
 if abs(z-a)<b+1.25 or abs(x-c)<d+1.25:return False
 if any(abs(x-u)<w/2+.82 and abs(z-v)<d/2+.82 for u,v,w,d,h in solids):return False
 if any((x-u)**2+(z-v)**2<7.3 for u,v in paths):return False
 return True
trees[:]=[t for t in trees if clear(*t[:2])]
for x in range(-167,294,5):
 if abs(x)<49:continue
 a,b=river(x)
 for sign0 in [-1,1]:
  z=a+sign0*(b+2.9+.6*sin(x))
  if clear(x,z) and all((x-u)**2+(z-v)**2>12 for u,v,*_ in trees):trees.append([x,z,.68+.12*cos(x),3 if x%3 else 9])
for x in [-299,-286,-268,-255]:
 for z in [-54,-42]:
  trees.append([x,z,.87,2 if z==-54 else 1])
for j in [-1,1]:
 for k in range(33):
  z=155+k*7.27
  if min(abs(z-a) for a in [184,189,245,307,348])<8:continue
  trees.append([j*25.37,z,.93+.095*sin(k*7),9 if k%4 else 3])
# Layered horizon ridges fade into the sky behind the distant skyline.
group('远景 · 天际线','远景')
for ring in range(3):
 def rim(angle,top):
  rr=1030+ring*137+55*sin(8*angle)
  y=top*(97+ring*24+44*cos(3*angle+.7*ring)+27*cos(11*angle+ring)+11*sin(31*angle)+4*sin(94*angle))
  return(rr*cos(angle),y-13,rr*sin(angle))
 for j in range(256):
  a,b=pi*j/128,pi*(j+1)/128
  Q('ridge',rim(a,0),rim(a,1),rim(b,1),rim(b,0))
# Library aisle desks and public reading rooms are separate from circulation.
# Paving courses meet edge-to-edge even where one course is a few cm higher.
# The map and path solver retain the original footprints in areas[].
def trim_paving():
 original={id(o) for _,o,_ in paving}
 for g in groups:g['b']=[o for o in g['b'] if id(o) not in original]
 placed=[]
 for g,o,y in sorted(paving,key=lambda p:-p[2]):
  mat,x,h,z,w,t,d=o
  rect=(x-w/2,x+w/2,z-d/2,z+d/2)
  parts=[rect]
  for A,B,C,D,Y in placed:
   if y>=Y:continue
   if rect[1]<=A or rect[0]>=B or rect[2]>=D or rect[3]<=C:continue
   remainder=[]
   for a,b,c,d in parts:
    l,r,u,v=max(a,A),min(b,B),max(c,C),min(d,D)
    if l>=r or u>=v:remainder.append((a,b,c,d));continue
    if a<l:remainder.append((a,l,c,d))
    if r<b:remainder.append((r,b,c,d))
    if c<u:remainder.append((l,r,c,u))
    if v<d:remainder.append((l,r,v,d))
   parts=remainder
  for a,b,c,d in parts:
   if min(b-a,d-c)>.0002:g['b'].append([mat,(a+b)/2,h,(c+d)/2,b-a,t,d-c])
  placed.append((*rect,y))
trim_paving()
# Stable scene interchange. Each entry represents one editable mesh in Blender.
def compact(v):
 if isinstance(v,float):return round(v,4)
 if isinstance(v,list):return [compact(q) for q in v]
 if isinstance(v,dict):return {k:compact(q) for k,q in v.items()}
 return v
data=compact(dict(groups=groups,palette=C,trees=trees,signs=signs,lamps=lamps,solids=solids,bushes=bushes,areas=areas,river=channels,creek=tributary,crossings=crossings,bridge=bridge,landforms=landforms,paths=paths,blooms=blooms,avenues=avenues))
# Exact coplanar cleanup for both the game and Blender. Smaller details take
# precedence. Ground materials use explicit priority so paths stop at the field.
def trim_faces(source):
 from collections import defaultdict
 seen=set()
 for group in source:
  for kind in ('q','b'):
   clean=[]
   for o in group[kind]:
    key=(kind,tuple(o[1:]) if kind=='b' else tuple(sorted(zip(*[iter(o[1:])]*3))))
    if key in seen:continue
    seen.add(key);clean.append(o)
   group[kind]=clean
 del seen
 # Work in 0.05 mm units, exactly half the quantisation used by compact().
 boxes=[(g,o) for g in source for o in g['b']]
 cuts={};count=0
 def corners(plane,side,value,a,b,c,d):
  def xyz(x,y):
   p=[x,y];p.insert(plane,value)
   return [u/20000 for u in p]
  q=[xyz(a,c),xyz(b,c),xyz(b,d),xyz(a,d)]
  if side!=(-1 if plane==1 else 1):q.reverse()
  return q
 def subtract(parts,rect):
  A,B,C,D=rect
  out=[]
  for a,b,c,d in parts:
   l,r,t,u=max(A,a),min(B,b),max(C,c),min(D,d)
   if l>=r or t>=u:out.append((a,b,c,d));continue
   if l>a:out.append((a,l,c,d))
   if b>r:out.append((r,b,c,d))
   if t>c:out.append((l,r,c,t))
   if d>u:out.append((l,r,u,d))
  return out
 dims=[]
 for g,o in boxes:
  p=[round(t*10000) for t in o[1:]]
  dims.append([(2*p[k]-p[k+3],2*p[k]+p[k+3]) for k in range(3)])
 order={'turf':6,'soft':6,'redway':5,'blueway':5,'tile':4,'pave':3,'stone':2,'grass':1}
 for axis in range(3):
  a,b=[i for i in range(3) if i!=axis]
  for side in (-1,1):
   planes=defaultdict(list)
   for idx,dim in enumerate(dims):
    y=dim[axis][int(side>0)]
    if axis==1 and side<0 and y<0:continue
    planes[y].append(idx)
   for y,ids in planes.items():
    if len(ids)<2:continue
    def priority(i):
     p=dims[i]
     rank=order.get(boxes[i][1][0],0) if axis==1 and y<=2600 else 0
     return -rank,(p[a][1]-p[a][0])*(p[b][1]-p[b][0]),i
    prior=defaultdict(list)
    for i in sorted(ids,key=priority):
     rect=(*dims[i][a],*dims[i][b])
     left,right,top,bottom=rect
     cells=range(left//160000,1+(right-1)//160000)
     parts=[rect]
     for cell in cells:
      for other in prior[cell]:
       if other[1]<=left or other[0]>=right or other[3]<=top or other[2]>=bottom:continue
       parts=subtract(parts,other)
       if not parts:break
      if not parts:break
     for cell in cells:prior[cell].append(rect)
     if parts!=[rect]:
      cuts.setdefault(i,{})[axis,side]=parts;count+=1
 q_start=[len(g['q']) for g in source]
 for g in source:g['b']=[]
 for i,(g,o) in enumerate(boxes):
  if i not in cuts:g['b'].append(o);continue
  for axis in range(3):
   a,b=[k for k in range(3) if k!=axis]
   for side in (-1,1):
    y=dims[i][axis][int(side>0)]
    if axis==1 and side<0 and y<=0:continue
    for rect in cuts[i].get((axis,side),[(*dims[i][a],*dims[i][b])]):
     points=corners(axis,side,y,*rect)
     g['q'].append([o[0],*[t for p in points for t in p]])
 # Discard both sides of interior partitions exposed by the split above.
 # Keep the authored face where a generated boundary meets a custom panel.
 lookup={};drop=set()
 for j,g in enumerate(source):
  for i,q in enumerate(g['q']):
   key=tuple(sorted(zip(*[iter(q[1:])]*3)))
   if key in lookup:
    u,v=lookup[key]
    if v>=q_start[u] and i>=q_start[j] and j==u:
     drop.add((u,v));drop.add((j,i))
    elif i<q_start[j]:drop.add((u,v))
    else:drop.add((j,i))
   else:lookup[key]=(j,i)
 for j,g in enumerate(source):
  g['q']=[q for i,q in enumerate(g['q']) if (j,i) not in drop]
 print('Coplanar faces trimmed:',count,'internal faces removed:',len(drop),flush=True)
trim_faces(data['groups'])
with gzip.open(base/'assets/site.json.gz','wb',compresslevel=6) as out:out.write(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode())
print(len(trees),'trees',sum(len(g['b']) for g in groups),'solids',flush=True)
if '--game-only' in sys.argv:sys.exit()


import bpy, mathutils
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.name='GTA校园版 | 河南信息科技学院 · 概念复原'
bpy.context.preferences.filepaths.save_version=0
def linear(m):
 k=bytes.fromhex(m)
 return tuple((v/255)**2.2 for v in k)+(1.,)
mats={}
for key,c in {**C,**{'叶绿':'52913a','叶浅':'88ac45','树皮':'67513f'} }.items():
 ma=bpy.data.materials.new(key)
 ma.diffuse_color=linear(c);ma.roughness=.29 if key.startswith('glass') else .78
 mats[key]=ma
def coll(k):
 if k not in bpy.data.collections:
  c=bpy.data.collections.new(k);scene.collection.children.link(c)
 return bpy.data.collections[k]
def create(mesh,name,kind,pos=(0,0,0)):
 obj=bpy.data.objects.new(name,mesh);coll(kind).objects.link(obj);obj.location=pos;return obj
def make(g):
 verts=[];faces=[];keys=[]
 def add(p):verts.append((p[0],-p[2],p[1]))
 for m,x,y,z,w,h,d in g['b']:
  i=len(verts)
  for a in [0,1]:
   for b,c in [(0,0),(0,1),(1,1),(1,0)]:add((x+(b-.5)*w,y+(a-.5)*h,z+(c-.5)*d))
  for f in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
   faces.append(tuple(i+j for j in f));keys.append(m)
 for m,*points in g['q']:
  i=len(verts)
  for k in range(0,len(points),3):add(points[k:k+3])
  faces.append(tuple(range(i,len(verts))));keys.append(m)
 mesh=bpy.data.meshes.new(g['name']);mesh.from_pydata(verts,[],faces)
 indexes={m:i for i,m in enumerate(sorted(set(keys)))}
 for m in indexes:mesh.materials.append(mats[m])
 mesh.polygons.foreach_set('material_index',[indexes[m] for m in keys])
 mesh.update()
 origin=mathutils.Vector(((min(p[0] for p in verts)+max(p[0] for p in verts))/2,(min(p[1] for p in verts)+max(p[1] for p in verts))/2,0))
 mesh.transform(mathutils.Matrix.Translation(-origin))
 return create(mesh,g['name'],g['kind'],origin)
for g in data['groups']:
 if g['b'] or g['q']:make(g)
# Use linked trees instead of thousands of unrelated meshes.
import bmesh
tree=bpy.data.meshes.new('行道树 · 共享网格')
for k in ['树皮','叶绿','叶浅']:tree.materials.append(mats[k])
bm=bmesh.new()
bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=8,radius1=.25,radius2=.095,depth=5,matrix=mathutils.Matrix.Translation((0,0,2.5)))
for i in range(7):
 pos=mathutils.Matrix.Translation((1.55*cos(i*1.05),1.55*sin(i*1.05),4.4+i%2)) if i<6 else mathutils.Matrix.Translation((0,0,6.7))
 res=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=2 if i<6 else 2.5,matrix=pos)
 for v in res['verts']:
  v.co*=r(.965,1.035)
  for face in v.link_faces:face.material_index=1+i%2
bm.to_mesh(tree);bm.free()
colortrees={0:tree}
for k,tint in [(9,'f4cc43'),(10,'ce6650')]:
 other=tree.copy();other.name='彩叶树 '+str(k)
 for slot in [1,2]:
  m=bpy.data.materials.new('彩叶 '+str(k)+'-'+str(slot));m.diffuse_color=linear(tint)
  if slot==1:m.diffuse_color=tuple(v*.73 for v in m.diffuse_color[:3])+(1.,)
  other.materials[slot]=m
 colortrees[k]=other
for x,z,s,i in trees:
 obj=create(colortrees.get(i,tree),'行道树','树木 · 链接实例',(x,-z,terrain(x,z)));obj.scale=(s,s,s);obj.rotation_euler.z=i
font_path=Path('C:/Windows/Fonts/msyh.ttc')
if font_path.exists():
 try:
  font=bpy.data.fonts.load(str(font_path))
  font.filepath=str(font_path)
  for t,x,y,z,w,a,style in signs:
   c=bpy.data.curves.new(t,'FONT');c.body='\n'.join(t) if style==3 else t;c.align_x='CENTER';c.align_y='CENTER';c.font=font
   c.size=(.92*w if style==3 else 1.08 if style==2 else min(1.2,w/(len(t)+1)));c.extrude=.064 if style==2 else .035;c.materials.append(mats['wood'] if style in (2,3) else mats['brass'] if style else mats['ink'])
   obj=create(c,t,'标识牌',(x,-z,y));obj.rotation_euler=(pi/2,0,a)
 except Exception as exc:print('Sign font',exc)
def view(pos,focus,label,lens):
 ca=bpy.data.cameras.new(label);ob=create(ca,label,'镜头',pos)
 ob.rotation_euler=(mathutils.Vector(focus)-ob.location).to_track_quat('-Z','Y').to_euler()
 ca.clip_end=4000;ca.lens=lens
 return ob
scene.camera=view((165,-500,290),(-42,-42,0),'校园鸟瞰',32)
view((0,-539,53),(0,-231,11),'南门中轴 · 影片 00分53秒',44)
view((-188,-75,69),(-331,92,10),'春华苑 · 宿舍与连廊',38)
view((-105,48,35),(-277,90,9),'春华苑与学生餐厅',44)
view((-46,-108,2.55),(0,-108,.82),'天赉桥 · 五孔侧视',17)
view((4,-128,9),(0,0,15),'图书馆南立面',37)
view((232,-317,65),(184,-249,8),'扇形会堂',36)
view((1,-466,6),(0,-416,8),'南门礼宾广场',28)
view((283,-24,154),(318,146,0),'东田径场与体育馆',28)
view((343,-572,232),(277,-233,0),'二期东南院落',32)
view((256,-1005,849),(0,-42,0),'总体布局对照',40)
view((129,29,20),(192,40,8),'东花园',35)
view((0,0,1010),(0,0,0),'校区总览',30)
lt=bpy.data.lights.new('晨光','SUN');lt.energy=2.6;lt.angle=.12
create(lt,'晨光','镜头').rotation_euler=(.6,.42,1)
scene.world=bpy.data.worlds.new('天光');scene.world.color=(.5,.65,.86)
for screen in bpy.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':
   space=a.spaces.active;space.clip_end=5000;space.overlay.show_overlays=False
   space.shading.color_type='MATERIAL';space.shading.show_cavity=True
   space.region_3d.view_distance=240;space.region_3d.view_location=(0,-30,12)
   space.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
scene.render.engine='CYCLES';scene.cycles.samples=16
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(relative_remap=False,filepath=str(base/'model'/'河南信息科技学院.blend'),compress=True)
print('Blender',bpy.app.version_string, len(bpy.data.objects),'objects',flush=True)

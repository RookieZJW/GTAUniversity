import {Quaternion,Euler,Vector3} from 'three'
const {sin,cos,abs,min,max,PI}=Math
const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const lerp=(a,b,u)=>a+(b-a)*u
const tween=(a,b,u)=>a.map((q,i)=>lerp(q,b[i],u))
// Time in seconds from the supplied reference, forward flexion in radians.
// Each reversal has its own dwell. The step and the palm strike start separately.
const beats=[[0,-.056],[.23,.05],[.79,1.19],[1.01,1.18],[1.32,.01],[1.91,-.985],[2.17,-.956],[2.57,-.02],[3.12,1.24],[3.39,1.21],[3.82,.025],[4.39,-.97],[4.56,-.961],[5.01,-.16],[5.26,.135],[5.49,.118],[5.79,-.04],[5.99,.01],[9.813,0]]
export const gestureDuration=10.22
export function gestureAt(t){
 const ramp=(a,b)=>ease((t-a)/(b-a))
 let flex=0
 for(let i=1;i<beats.length;i++){
  const [a,y]=beats[i-1],[b,z]=beats[i]
  if(t<=b){flex=lerp(y,z,ramp(a,b));break}
 }
 const fade=1-ramp(9.813,gestureDuration),laugh=ramp(.015,.22)*(1-ramp(4.95,5.245))
 const brace=ramp(5.48,5.76)*fade,palm=ramp(5.54,5.83)*fade
 const shake=laugh*(.58+.42*abs(flex))*sin(t*24)
 flex+=shake*.029
 return {time:t,flex,laugh,shake,brace,palm,fade,
  open:(.83+.15*sin(24*t))*laugh,
  grab:ramp(.04,.47)*(1-ramp(5.13,5.47)),
  wide:(.39+.61*ramp(5.46,5.75))*fade,step:sin(PI*ramp(5.46,5.76)),
  drop:(.108*abs(flex)+.142*brace+.009*sin(t*4.9)*palm+.012*shake)*fade,
  shift:(-.103*flex+.038*palm)*fade}
}
export function upperPoint(g,pivot,x,y,z){
 const C=cos(g.flex),S=sin(g.flex),dy=y-pivot
 return [x,pivot-g.drop+C*dy-S*z,g.shift+S*dy+C*z]
}
// The last hand position is held in character space as in the end of the clip.
export function handTargets(g,s,pivot,shoulder,width,belly,reach){
 const up=(x,y,z)=>upperPoint(g,pivot,x*s,y,z)
 let root=up(width,shoulder,0)
 const hold=g.grab,relax=g.time<1?1:0
 let hand=tween(up(width*1.17,shoulder-reach*.88,relax?.12:belly*.79),up(width*.59,pivot+.046,belly),hold)
 let elbow=tween(up(width*1.22,shoulder-reach*.45,.06),up(width*1.54,pivot+.115,belly*.35),hold)
 const left=s<0
 const aim=left?[s*(width+reach*.71),shoulder+.178-g.drop,reach*.52]:[s*width*.47,shoulder-.164-g.drop,belly+.073]
 const guard=left?[s*(width+reach*.395),shoulder-.075-g.drop,reach*.23]:[s*(width+.092),shoulder-.284-g.drop,belly*.48]
 const w=g.palm
 hand=tween(hand,aim,w);elbow=tween(elbow,guard,w)
 return {root,elbow,hand}
}
// Articulated limbs for the student, rabbit and armoured suits. Joint axes follow the
// actual endpoints in 3D, with feet planted throughout both laugh cycles.
export function poseLimbs(g,n,draw,spheres,parts,shirt,pants,face,shoe){
 const rabbit=n===1,heavy=n>=3
 const pivot=rabbit?.62:heavy?1.12:.973
 const shoulder=rabbit?.819:heavy?1.657:1.39
 const width=rabbit?.336:heavy?[0,0,0,.48,.52,.36][n]:.254
 const belly=rabbit?.335:heavy?.344:.177
 const reach=rabbit?.46:heavy?.82:.603
 const radius=heavy?.165:rabbit?.121:.076
 const Y=new Vector3(0,1,0),q=new Quaternion(),rot=new Euler()
 function blob(p,w,h,d,c,ang=0){draw(spheres,...p,w,h,d,c,0,ang)}
 function limb(a,b,r,c){
  const axis=new Vector3(...b).sub(new Vector3(...a)),len=axis.length()
  q.setFromUnitVectors(Y,axis.normalize());rot.setFromQuaternion(q,'YXZ')
  draw(parts,...tween(a,b,.5),r,len+.035,r,c,rot.x,rot.z,rot.y)
  blob(b,r,r,r,c)
 }
 for(let s of [-1,1]){
  const {root,elbow,hand}=handTargets(g,s,pivot,shoulder,width,belly,reach)
  blob(root,radius*1.24,radius*1.24,radius*1.24,shirt)
  limb(root,elbow,radius,shirt)
  limb(elbow,tween(elbow,hand,.866),radius*.91,shirt)
  const open=g.palm*(s<0?1:0)
  blob(hand,radius*1.1,radius*(1.09+open*.29),radius*.8,face,.47*open)
  for(let j=-1;j<=2;j++)if(open>.025){
   blob([hand[0]+(j-1)*radius*.31,hand[1]+radius*.98*open,hand[2]],radius*.168,radius*.58*open,radius*.263,face,.26)
  }
  const hipX=heavy?.224:rabbit?.177:.108,hipY=heavy?1.01:rabbit?.49:.916
  const hip=upperPoint(g,pivot,s*hipX,hipY,0)
  const w=hipX+(.22*g.wide+.087*g.brace)*(heavy?1.41:1)
  const ankle=[s*w,.106+.14*g.step,s*.058*g.brace]
  const f=heavy?.143:rabbit?.15:.091
  const knee=[s*(hipX+.27*g.brace+.054),.5*(hip[1]+ankle[1])+.019,.054+.153*g.brace+.137*abs(g.flex)]
  limb(hip,knee,f,pants);limb(knee,ankle,.86*f,pants)
  blob([ankle[0],ankle[1]-.02,ankle[2]+.056],1.13*f,.085,.174,shoe)
 }
}

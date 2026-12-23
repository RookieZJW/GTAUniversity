import {clamp} from './world.js'
const {floor,round,abs,hypot,min,max}=Math
export const places=[
 ['lib','图书馆',0,24,'自习 · 整理图书',10],
 ['class','第一教学楼',-48,189,'上课 · 随堂测验',8],
 ['food','学生餐厅',-277,-58,'食堂点餐',8],
 ['court','篮球场',-101,-76,'定点投篮',10],
 ['track','田径场',-132.6,-131,'跑步挑战',9],
 ['shop','便利店',-260,10,'零食 · 服饰',7],
 ['home','春华苑',-371,47,'回寝 · 休息存档',9],
 ['office','校长接待点',14,57,'新生任务 · 领取奖励',6],
 ['lab','第一实验楼',-47,307,'编程实训',8],
 ['west','西门',-422,71,'乐行路 · 校园骑行',9],
 ['gate','南门',0,465,'三跨门楼 · 礼仪轴',27],
 ['hall','会堂',183,277,'扇形会堂 · 社团活动',10],
 ['eastTrack','东田径场',405.4,-100,'二期 · 跑步挑战',10],
 ['arena','体育馆',367,-209,'二期 · 场馆广场',9],
 ['eastQuad','东南院落',273,207,'二期 · 学院连廊',11],
 ['garden','东花园',181,-42,'观景廊 · 随手拍',12],
 ['hill','西花园',-139,26,'林坡 · 休息',10]
].map(([id,name,x,z,desc,r])=>({id,name,x,z,desc,r}))
export const point=id=>places.find(q=>q.id===id)
let hills=[],bridge
// Use the exported deck samples so the slope always agrees with the triangles.
// A null return distinguishes flat ground from either end of the bridge.
export function bridgeSurface(x,z){
 if(!bridge||abs(x)>bridge.halfWidth||z<bridge.start||z>bridge.end)return null
 const u=(z-bridge.start)/bridge.step,i=min(floor(u),bridge.levels.length-2)
 return bridge.levels[i]+(bridge.levels[i+1]-bridge.levels[i])*(u-i)
}
export function bridgePitch(x,z,heading=0){
 const at=bridgeSurface(x,z)
 if(at==null)return 0
 const c=Math.cos(heading)
 const front=bridgeSurface(x,z+c*.62)??at,rear=bridgeSurface(x,z-c*.49)??at
 return -Math.atan2(front-rear,1.11)
}
export function onLibrarySteps(x,z){
 return abs(x)<55&&abs(z)<55&&height(x,z)>.2
}
export function ground(x,z){
 for(let k=0;k<hills.length;k++){
  const [X,Z,n,m,h]=hills[k],a=(x-X)*.5,b=(z-Z)*.5
  if(a<0||b<0||a>=n-1||b>=m-1)continue
  const i=floor(a),j=floor(b),u=a-i,v=b-j,e=j*n+i
  return h[e]+(u>v?(h[e+1]-h[e])*u+(h[e+n+1]-h[e+1])*v:(h[e+n]-h[e])*v+(h[e+n+1]-h[e+n])*u)
 }
 return 0
}
export const height=(x,z)=>{
 const surface=bridgeSurface(x,z)
 if(surface!=null)return surface+.007
 if(abs(x)>65)return ground(x,z)+.114
 x=abs(x);z=abs(z)
 if(x<=11&&z<=54)return .11+clamp((53.5-z)/19.5,0,1)*4.5
 if(z<=12&&x<=54)return .11+clamp((53.5-x)/18,0,1)*4.5
 if(x<=52&&z<=34)return 4.61
 return .115
}
export function navigation(data){
 hills=data.landforms;bridge=data.bridge
 const trees=new Map(),key=(x,z)=>floor(x/5)*1024+floor(z/5)
 for(let [x,z] of data.trees){let k=key(x,z);if(!trees.has(k))trees.set(k,[]);trees.get(k).push([x,z])}
 function wet(rows,x,z,r){
  if(x<rows[0][0]||x>rows[rows.length-1][0])return false
  const i=min(rows.length-2,floor((x-rows[0][0])/2)),[left,a,b]=rows[i],next=rows[i+1],t=(x-left)/2
  return abs(z-a-(next[1]-a)*t)<b+(next[2]-b)*t+.48+r
 }
 function blocked(x,z,r=.35,H=0){
  if(x < -486||x>498||z < -373||z>501)return true
  if(H<1){
   const radius=hypot(x/43.25,(z-108)/41.9)
   const ring=abs(x)>35&&abs(radius-1)*43.25<1.57-r
   if(!ring&&wet(data.river,x,z,r)&&![0,-148,138,270].some(t=>abs(x-t)<(t===270?5.55:t?8.55:11.55)-r))return true
   if(wet(data.creek,z,x,r)&&!data.crossings.some(([v,d])=>abs(z-v)<d/2-r))return true
  }
  const localHeight=H>0?H-(bridgeSurface(x,z)??0):0
  for(let k=0;k<data.solids.length;k++){
   let b=data.solids[k]
   if(localHeight<b[4]&&abs(x-b[0])<b[2]/2+r&&abs(z-b[1])<b[3]/2+r)return true
  }
  if(H<2.8){
   let ix=key(x,z)
   for(let d=-1;d<=1;d++)for(let j=-1;j<=1;j++){
    let list=trees.get(ix+1024*d+j)
    if(list&&list.some(a=>(x-a[0])**2+(z-a[1])**2<(.19+r)**2))return true
   }
  }
  return false
 }
 const step=3,W=336,N=W*299,cells=new Uint8Array(N)
 const coords=i=>[(i%W)*step-495,floor(i/W)*step-378]
 for(let i=0;i<N;i++){
  let [x,z]=coords(i)
  cells[i]=blocked(x,z,.8)?0:1
 }
 function near([x,z]){
  let origin=round((x+495)/step)+W*round((z+378)/step)
  if(cells[origin])return origin
  for(let r=1;r<40;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(cells[origin+a+b*W])return origin+a+b*W
  return 0
 }
 const elevations=Float32Array.from(cells,(_,i)=>height(...coords(i)))
 const rejected=new Set()
 function edgeKey(a,b){return min(a,b)*N+max(a,b)}
 function heightsOK(a,b){return abs(elevations[a]-elevations[b])<1.85&&!rejected.has(edgeKey(a,b))}
 const verified=new Set()
 function open(a,b){
  const k=edgeKey(a,b)
  if(verified.has(k))return true
  const [x,z]=coords(a),[u,v]=coords(b)
  for(let j=1;j<12;j++){
   if(blocked(x+(u-x)*j/12,z+(v-z)*j/12,.56)||abs(height(x+(u-x)*j/12,z+(v-z)*j/12)-height(x+(u-x)*(j-1)/12,z+(v-z)*(j-1)/12))>.36){rejected.add(k);return false}
  }
  verified.add(k);return true
 }
 const prev=new Int32Array(N),q=new Int32Array(N)
 function route(start,end,attempt=0){
  let A=near(start),B=near(end),p=0,t=1
  prev.fill(-1);prev[A]=A;q[0]=A
  while(p<t&&prev[B]<0){
   let cur=q[p++]
   for(let a of [-1,0,1])for(let b of [-W,0,W]){
    let i=cur+a+b
    if(cells[i]&&prev[i]===-1&&cells[cur+a]&&cells[cur+b]&&heightsOK(cur,i)){
     prev[i]=cur;q[t++]=i
    }
   }
  }
  let out=[end]
  let bad=false
  if(prev[B]>=0)for(let i=B;i!==A;i=prev[i]){
   if(!open(i,prev[i]))bad=true
   out.push(coords(i))
  }
  if(bad&&attempt<20)return route(start,end,attempt+1)
  out.push(coords(A),start)
  return out.reverse()
 }
 const base=document.createElement('canvas');base.width=2200;base.height=2200
 let pen=base.getContext('2d');pen.scale(2,2);pen.translate(550,491)
 pen.fillStyle='#a3b995';pen.fillRect(-550,-491,1100,1100)
 const rect=(x,z,w,d,col)=>{pen.fillStyle=col;pen.fillRect(x-w/2,z-d/2,w,d)}
 rect(0,53,903,766,'#c9dbb4')
 for(let [x,z,w,d,m] of data.areas)rect(x,z,w,d,m==='blueway'?'#78aec4':m==='redway'?'#cc8b74':m==='hedge'?'#779657':m==='road'?'#f9f8e8':m==='turf'?'#8fb976':m==='rubber'?'#66a8a1':m==='soft'?'#e0ad96':'#eae5d8')
 for(let [x,z,d] of data.river)rect(x,z,3,d*2,'#78b6c5')
 for(let [z,x,d] of data.creek)rect(x,z,d*2,3,'#78b6c5')
 for(let [z,d] of data.crossings)rect(-162,z,16,d,'#f8f6e7')
 for(let x of [-148,138,270])rect(x,x===270?101:108,x===270?12:18,x===270?57:48,'#f8f6e7')
 rect(0,(bridge.start+bridge.end)/2,bridge.halfWidth*2,bridge.end-bridge.start,'#f8f6e7')
 for(let [x,z,w,d,h] of data.solids){
  rect(x+2,z+3,w,d,'#8b9f91');rect(x,z,w,d,h>3?'#aeb5b5':'#76a161')
  if(h>3){pen.strokeStyle='#fcfaf3';pen.lineWidth=1.5;pen.strokeRect(x-w/2,z-d/2,w,d)}
 }
 rect(0,0,104,60,'#8eaaa7');rect(0,0,53,22,'#e0e8dd')
 for(const [x,z,n,m,h] of data.landforms){
  for(let k=0;k<h.length;k++){
   pen.fillStyle='rgba(55,123,72,'+min(.6,h[k]*.083)+')'
   pen.fillRect(x+k%n*2,z+floor(k/n)*2,2.2,2.2)
  }
 }
 for(let [x,z] of data.paths)rect(x,z,3.7,4,'#fff2db')
 for(let [x,z] of data.trees){pen.fillStyle='#7f9f6966';pen.beginPath();pen.arc(x,z,3.6,0,Math.PI*2);pen.fill()}
 pen.strokeStyle='#cf856b';pen.lineWidth=10;pen.beginPath();pen.roundRect(-215,-214,82,166,41);pen.stroke()
 pen.beginPath();pen.roundRect(323,-183,82,166,41);pen.stroke()
 rect(0,415.5,76,12,'#859596')
 rect(0,415.5,24,8,'#e4e8e1')
 pen.beginPath();pen.arc(0,359,15,0,Math.PI*2);pen.strokeStyle='#c9a664';pen.lineWidth=1.8;pen.stroke()
 pen.beginPath();pen.arc(0,359,3.2,0,Math.PI*2);pen.fillStyle='#689b48';pen.fill()
 pen.beginPath();pen.moveTo(161,270);pen.arc(161,270,53,-Math.PI/2,0);pen.closePath();pen.fillStyle='#84a2a0';pen.fill()
 const mapLocs=[['尚德楼',-299,169],['立德楼',-316,176],['明德楼',-290,283],['崇德楼',-315,278],['第二教学楼',94,190],['第二实验楼',94,308],['实训中心',-369,362],['天赉桥',0,112],['二期北区',179,-193],['共享庭院',98,-148]]
 function draw(c,me,path,dest,full,actors){
  let ctx=c.getContext('2d'),w=c.width,m=w/2,k=full?w/1100:1.33
  const px=x=>m+(x-(full?0:me.x))*k,pz=z=>m+(z-(full?59:me.z))*k
  ctx.fillStyle='#9fb792';ctx.fillRect(0,0,w,w)
  ctx.drawImage(base,px(-550),pz(-491),1100*k,1100*k)
  ctx.textAlign='center';ctx.textBaseline='middle'
  if(full){
   ctx.font='600 18px Microsoft YaHei';ctx.fillStyle='#506960'
   for(let [name,x,z] of mapLocs.slice(4))ctx.fillText(name,px(x),pz(z))
   for(let [name,x,z] of [['尚德楼',-247,162],['立德楼',-374,166],['明德楼',-247,277],['崇德楼',-374,277]])ctx.fillText(name,px(x),pz(z))
  }
  if(dest&&path.length){
   ctx.beginPath();ctx.moveTo(px(me.x),pz(me.z));for(let [x,z] of path)ctx.lineTo(px(x),pz(z))
   ctx.lineJoin='round';ctx.strokeStyle='#fff6d9';ctx.lineWidth=10;ctx.stroke();ctx.strokeStyle='#e18a29';ctx.lineWidth=5;ctx.stroke()
  }
  function dot(x,z,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(px(x),pz(z),r,0,Math.PI*2);ctx.fill()}
  if(!full)for(let a of actors)dot(a.x,a.z,2.8,'#526a67')
  for(let p of places){
   let yes=p===dest
   dot(p.x,p.z,yes?14:10,'#fffbed');dot(p.x,p.z,yes?10.5:7.5,yes?'#e78c2a':'#175b56')
   if(full||yes){
    let [ox,oy]=full?({track:[-54,-4],court:[55,0],lib:[-44,-29],office:[85,-2],garden:[26,-34],hill:[-17,29],shop:[50,-30],west:[-5,44],home:[21,-26],gate:[55,2],eastTrack:[-43,0],arena:[-3,-36],eastQuad:[41,2]}[p.id]||[0,27]):[0,27]
    let X=px(p.x)+ox,Y=pz(p.z)+oy
    ctx.font='bold '+(full?21:22)+'px Microsoft YaHei';let width=ctx.measureText(p.name).width+16
    ctx.fillStyle=yes?'#94501c':'#153b39';ctx.beginPath();ctx.roundRect(X-width/2,Y-15,width,31,8);ctx.fill()
    ctx.fillStyle='#fffef1';ctx.fillText(p.name,X,Y)
   }
  }
  ctx.save();ctx.translate(px(me.x),pz(me.z));ctx.rotate(-me.yaw);ctx.lineWidth=4;ctx.strokeStyle='white';ctx.fillStyle='#166bc7';ctx.beginPath()
  ctx.moveTo(0,-21);ctx.lineTo(-13,13);ctx.lineTo(0,8);ctx.lineTo(13,13);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
  ctx.font='bold 21px Segoe UI';ctx.fillStyle='#173f3b';ctx.fillText(full?'↑  北侧':'▲',m,24)
  if(full){ctx.font='bold 19px Microsoft YaHei';ctx.fillText('淇 水 关 东 路',m,pz(523));ctx.fillText('八 一 路',m,pz(-391));for(let [x,s] of [[-513,'微子大街'],[520,'钜新路']]){for(let j=0;j<s.length;j++)ctx.fillText(s[j],px(x),pz(-55+j*28))};ctx.fillText('100 m',86,w-68);rectScale()}
  function rectScale(){ctx.fillRect(36,w-51,k*100,5)}
 }
 return {draw,blocked,route}
}


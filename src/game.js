import {entrances,types} from './furnish.js'
import {optics} from './optics.js'
import * as T from 'three'
import {rotorcraft} from './flight.js'
import {gestureAt,gestureDuration} from './gesture.js'
import {NAIWA} from './naiwa.js'
import {suits} from './avatars.js'
import {arcade} from './arcade.js'
import {turn,moveVector,followCamera,mouseLook} from './controls.js'
import {V,el,clamp,createWorld,rand,box,object,board} from './world.js'
import {people,crowd} from './people.js'
import {navigation,height,places,point,onLibrarySteps,bridgeSurface} from './nav.js'
const {abs,min,max,sqrt,hypot,atan2,cos,sin,PI,floor,round}=Math
async function start(){
 const stream=new Blob([Uint8Array.from(atob(window.site64),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))
 const data=await new Response(stream).json()
 const nav=navigation(data)
 const {world,cam,renderer,light,quality,shadeMat,structures,scars}=createWorld(data)
 const actors=crowd(0,nav.route),human=people(world,shadeMat)
 const KEY='qiban.campus.4'
 const fresh=()=>({day:1,time:470,money:86,food:73,energy:92,points:0,body:0,friends:{},tasks:{},done:{},reward:false,snack:0,shirt:0,owned:[0],dest:'class',x:6.4,z:109,yaw:.041,angle:.041,volume:true,good:true,sensitivity:1,sky:0,skin:NAIWA,avatarVersion:1})
 let game=fresh()
 try{
  const old=JSON.parse(localStorage.getItem(KEY))
  if(old){
   Object.assign(game,old)
   // Upgrade only the former default. After this first save, any choice sticks.
   if((!old.avatarVersion&&!old.skin)||!Number.isInteger(game.skin)||!suits[game.skin]){
    game.skin=NAIWA;game.angle=game.yaw
   }
   game.avatarVersion=1
  }
 }catch(e){}
 const G=game,dist=p=>hypot(G.x-p.x,G.z-p.z),fmt=n=>String(floor(n)).padStart(2,'0'),time=t=>fmt(t/60)+':'+fmt(t%60)
 if(nav.blocked(G.x,G.z)){G.x=6.4;G.z=109;G.yaw=.041;G.angle=G.yaw}
 let path=[],dest=point(G.dest),timer=0,step=0,jump=0,vy=0,motion=0,bike=false,mode='',mini=null,room=null,t=0,pitch=-.053,distance=5.65,aerial=false,overview=false,skyH=125,keys={},last=0
 const pos=()=>[G.x,G.z]
 function guide(){
  path=dest?nav.route(pos(),[dest.x,dest.z]):[]
  G.dest=dest?.id||''
 }
 guide()
 quality(G.good)

 let emote=null
 function stopAction(){
  if(!emote)return
  G.angle=emote.previous;emote=null
  $('act').classList.remove('playing');$('actName').textContent='捧腹亮掌'
  $('act').style.removeProperty('--played')
 }
 function action(){
  if(emote)return stopAction()
  if(air.on||aerial||mini||mode)return
  if(jump>.01)return notify('落地后再按 J')
  if(lookEnabled())disarm()
  keys={};motion=0;bike=false;vy=jump=0;timer=0;dragging=false
  emote={previous:G.angle,elapsed:0,face:G.yaw-.64,pose:gestureAt(0)}
  $('act').classList.add('playing');$('actName').textContent='收招'
  $('prompt').hidden=true;refresh()
 }
 function camera(dt){
  if(overview){cam.position.set(363,905,1090);cam.lookAt(0,0,102);cam.fov=max(34.2,2*Math.atan(.504/cam.aspect)*180/PI);cam.near=65;cam.updateProjectionMatrix();cam.updateMatrixWorld();return}
  const zoom=focused&&fx.gun?1:0
  focus+=(zoom-focus)*(1-Math.exp(-dt*19))
  if(abs(zoom-focus)<.002)focus=zoom
  const fov=61-20*focus
  if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
  if(air.on){cam.near=.42;cam.updateProjectionMatrix();plane.camera(cam);return}
  let y=height(G.x,G.z)
  if(emote){
   const tall=G.skin>=3&&G.skin<=5
   const u=min(1,emote.elapsed*3.25)*emote.pose.fade
   const d0=distance+( (tall?3.43:2.86)-distance)*u
   const focus=tall?1.30:1.014,H=focus+y
   const yy=G.yaw,sy=sin(yy),cy=cos(yy)
   let d=d0
   for(let i=.38;i<d0;i+=.19)if(nav.blocked(G.x+sy*i,G.z+cy*i,.1,H+.48)){d=max(.86,i-.19);break}
   cam.position.set(G.x+sy*d,H+.36+(1-u)*.61,G.z+cy*d)
   cam.lookAt(G.x,H,G.z)
   cam.updateMatrixWorld();return
  }
  const near=aerial?max(1,skyH*.13):.16
  if(cam.near!==near){cam.near=near;cam.updateProjectionMatrix()}
  if(mini?.type==='ball'){cam.position.set(G.skin===NAIWA?-98.19:-98.95,2.06,-86.6);cam.lookAt(-101,2.12,-96.5)}else if(aerial){
   cam.position.set(G.x+sin(G.yaw)*skyH*.65,skyH,G.z+cos(G.yaw)*skyH*.65);cam.lookAt(G.x,0,G.z)
  }else if(lookEnabled()&&!mini){
   followCamera(cam,G,y,jump,pitch,distance,!!fx.gun,nav.blocked,height)
  }else{
   let d=mini?.type==='lap'?5.65:distance,H=1.47+y+jump*.78
   let sy=sin(G.yaw),cy=cos(G.yaw)

   for(let k=.3;k<d;k+=.26){
    let x=G.x+sy*k,z=G.z+cy*k
    if(nav.blocked(x,z,.16,H+k*sin(pitch)+.62)||height(x,z)>H+k*sin(pitch)+.39){d=max(k-.25,.45);break}
   }
   cam.position.set(G.x+sy*d*cos(pitch),max(y+.43,H+.88+d*sin(pitch)),G.z+cy*d*cos(pitch))
   cam.lookAt(G.x+sy*(d*cos(pitch)-6*cos(pitch)),cam.position.y-6*sin(pitch)-.38,G.z+cy*(d*cos(pitch)-6*cos(pitch)))
  }
  cam.updateMatrixWorld()
 }
 function showActors(dt){
  human.reset()
  for(let n of actors){
   if(n.air){
    const flight=n.air,u=clamp(flight.elapsed/1.36,0,1),k=sin(PI*u)
    human.paint(n.id,n.x+flight.dx*k,height(n.x,n.z),n.z+flight.dz*k,n.a,n.step,.77,n.role,true,false,flight.lift*k,0,false,0,0,t,false,u*PI*2)
    continue
   }
   if(dt>0){
    let [u,v]=n.path[n.index],x=u-n.x,z=v-n.z,l=hypot(x,z)
    if(n.pause>0)n.pause-=dt
    else if(l<.18){n.index=(n.index+1)%n.path.length;if(n.id<7||rand()<.03)n.pause=rand()*6+1}
    else{
     let s=min(dt*n.speed,l)
     n.x+=x/l*s;n.z+=z/l*s;n.a=atan2(x,z);n.step+=s*4.8
    }
   }
   let d=air.on?hypot(air.x-n.x,air.z-n.z):dist(n)
   if(d<132||aerial||air.on)human.paint(n.id,n.x,height(n.x,n.z),n.z,n.a,n.step,n.pause>0?0:.52,n.role,d<20,false,0,0,false,0,0,t)
  }
  showBike(bike,G,height(G.x,G.z),step)
  if(fx.gun)G.angle=fx.bearing
  else if(follow)G.angle=G.yaw+PI
  if(!air.on)human.paint(0,G.x,height(G.x,G.z),G.z,emote?emote.face:G.angle,step,motion,'学生',true,false,jump,G.shirt,bike,mini?.type==='ball'?.15+.85*max(0,1-abs(mini.flight-.25)*3.2):0,(bike||mini)&&G.skin!==NAIWA?0:G.skin,t,!!fx.gun,0,emote?.pose,lookEnabled()?stride:null)
  human.finish()
 }

 const draw=optics(renderer),inside=interiors(shadeMat,draw,world,renderer),showBike=bicycle(world)
 const doors=entrances(data,places)
 let visit=null,preview=null
 function doorway(){
  const door=doors.filter(q=>dist(q)<q.r).sort((a,b)=>dist(a)-dist(b))[0]
  if(!door)return null
  return {...door,yaw:Math.abs(door.x)<60&&['class','lab'].includes(door.id)?-Math.sign(door.x)*Math.PI/2+Math.PI:Math.PI}
 }
 function enter(door){
  if(!door)return notify('靠近楼门按 I，或按 M 选择室内参观')
  stopAction();bike=false;disarm();close();jump=vy=0;timer=0
  visit=inside.start(door);$('ui').hidden=true
  $('photo').hidden=false
  $('photo').textContent=door.name+'　 /　室内　　WASD 移动　拖动转向　E 互动　P 拍照　Esc 离开'
 }
 function leave(){
  cancelInput();visit=null;keys={};$('photo').hidden=true;$('ui').hidden=false
  dirty=true;redraw=0;motion=0;refresh()
 }
 const $=el
 const canvas=$('world'),scope=$('centerAim')
 let dragging=false,dragId=null,follow=false,focused=false,focus=0
 const stride={side:0,forward:1}
 const lookEnabled=()=>!!fx.gun||follow
 function playing(){return lookEnabled()&&!mode&&!mini&&!air.on&&!aerial&&!emote}
 function setFocus(on){
  focused=on
  $('ui').classList.toggle('focus',on)
 }
 function turnView(dx,dy){
  const view=turn(G.yaw,pitch,dx,dy,G.sensitivity,focused)
  G.yaw=view.yaw;pitch=view.pitch
 }
 let audio,saveOk=true,lastFoot=0,rotorAudio
 function engineSound(speed){
  if(!audio)return
  if(!air.on||mode||!G.volume||document.hidden||!document.hasFocus()){
   if(rotorAudio){
    const {level,sources}=rotorAudio,at=audio.currentTime
    level.gain.setTargetAtTime(0,at,.045)
    for(const s of sources)s.stop(at+.24)
    rotorAudio=null
   }
   return
  }
  if(!rotorAudio){
   const level=audio.createGain(),filter=audio.createBiquadFilter(),sources=[]
   level.gain.value=0;level.connect(audio.destination)
   filter.frequency.value=390;filter.Q.value=.48;filter.connect(level)
   const osc=(frequency,kind,vol,dest)=>{
    const tone=audio.createOscillator(),mix=audio.createGain()
    tone.type=kind;tone.frequency.value=frequency;mix.gain.value=vol
    tone.connect(mix);mix.connect(dest);tone.start();sources.push(tone);return tone
   }
   const wind=audio.createBufferSource(),sample=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
   const signal=sample.getChannelData(0)
   for(let i=0;i<signal.length;i++)signal[i]=Math.random()*2-1
   wind.buffer=sample;wind.loop=true;wind.connect(filter);wind.start();sources.push(wind)
   const motor=osc(58,'triangle',.26,filter)
   osc(126,'sine',.036,filter)
   const pulse=osc(18,'sine',.052,level.gain)
   rotorAudio={level,sources,motor,pulse,filter}
  }
  const {level,motor,pulse,filter}=rotorAudio,v=clamp((speed||0)/65,0,1)
  level.gain.setTargetAtTime(.085+.039*v,audio.currentTime,.18)
  motor.frequency.setTargetAtTime(57+13*v,audio.currentTime,.18)
  pulse.frequency.setTargetAtTime(17.3+3.4*v,audio.currentTime,.16)
  filter.frequency.setTargetAtTime(320+530*v,audio.currentTime,.23)
 }
 function tone(hz=520,d=.11,vol=.04,delay=0){
  if(!G.volume||!audio)return
  let o=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+delay
  o.frequency.value=hz;o.type='sine';o.connect(gain).connect(audio.destination)
  gain.gain.setValueAtTime(vol,at);gain.gain.exponentialRampToValueAtTime(.00001,at+d);o.start(at);o.stop(at+d)
 }
 function unlock(){if(!G.volume)return;try{if(!audio)audio=new AudioContext();if(audio.state==='suspended')audio.resume()}catch(e){}}
 function save(){try{localStorage.setItem(KEY,JSON.stringify(G));saveOk=true}catch{saveOk=false}}
 function notify(s){$('toast').textContent=s;$('toast').style.opacity=1;timer=3.2}
 function decide(id){dest=point(id);guide();save()}
 function next(){
  let n=!G.tasks.class?'class':!G.tasks.food?'food':!G.tasks.sport?'court':!G.reward?'office':!G.done.lab?'lab':G.time>1080?'home':'lib'
  decide(n)
 }
 function spend(minutes,energy=0,food=0){
  G.time=min(1439,G.time+minutes)
  G.energy=clamp(G.energy+energy-minutes*.036,0,100)
  G.food=clamp(G.food+food-minutes*.066,0,100)
 }
 function close(){
  preview=null;room=null;mode='';keys={};$('veil').hidden=true;$('ui').hidden=aerial;$('panel').innerHTML=''
  queueMicrotask(()=>{if(playing())look.start()})
 }
 const panel=$('panel')
 function menu(title,caption='GTA校园版',kind='',scene=null){
  stopAction();cancelInput();timer=0;$('toast').style.opacity=0;keys={};mode=kind||'page';room=scene;$('veil').hidden=false;$('veil').className=room?'indoor':'';$('ui').hidden=true
  panel.className=room?'scene':kind;panel.innerHTML='<header><div><small>'+caption+'</small><h1>'+title+'</h1></div><button class="close" aria-label="关闭">×</button></header>'
  if(scene&&types.includes(scene)){
   const door=doorway(),entry=door?.id===scene?door:point(scene)
   preview=inside.start(entry)
   button('进入室内参观','WASD 自由走动',()=>enter(entry), 'main')
  }
  panel.querySelector('.close').onclick=close;panel.scrollTop=0
  tone(610,.085,.018)
 }
 function add(tag,text,cls='',parent=panel){
  let p=document.createElement(tag);p.innerHTML=text;p.className=cls;parent.append(p);return p
 }
 const para=(s,c)=>add('p',s,c)
 function button(s,h,fn,cls='',parent=panel){
  const b=add('button','<span>'+s+'</span>'+(h?'<small>'+h+'</small>':''),cls,parent)
  b.onclick=()=>{unlock();fn()};return b
 }
 function result(s,update=true){
  close();notify(s);tone(659,.25);tone(988,.33,.032,.105)
  if(update)next();else save()
 }
 function insufficient(s){let p=panel.querySelector('.warn');if(!p)p=para('','note warn');p.innerText=s;p.scrollIntoView({block:'nearest'});tone(183,.26)}
 function buy(price){
  if(G.money<price){insufficient('校园卡余额不足。到图书馆整理图书可以赚取勤工报酬。');return false}
  G.money-=price;return true
 }
 function location(){
  if(bridgeSurface(G.x,G.z)!=null)return '天赉桥'
  if(abs(G.z)<34&&abs(G.x)<54)return '图书馆 · 中庭'
  let here=nearby()
  if(here&&here.id!=='office')return here.name
  if(abs(G.x)<45&&G.z>150&&G.z<400)return '礼仪广场'
  if(G.z<57&&G.x< -330)return '春华苑'
  let n=places.reduce((a,b)=>dist(a)<dist(b)?a:b)
  if(dist(n)<40&&n.id!=='office')return n.name
  if(G.x< -170&&G.z>135)return '西区学院楼'
  if(G.x>142)return G.z>127?'二期 · 东南学院区':G.x>300?'二期 · 东运动区':'二期 · 北区'
  if(G.x< -120&&G.z< -45)return '运动区'
  return G.z<0?'北区林荫道':'图书馆南广场'
 }
 function fast(p){
  const d=dist(p);spend(Math.ceil(d/85));G.x=p.x;G.z=p.z
  G.yaw=({class:PI/2,lab:PI/2,court:0,west:PI/2,gate:0,eastTrack:0,arena:0,eastQuad:-.84,office:.05,track:0,garden:1.53,hill:-1.37})[p.id]||0
  G.angle=G.yaw+PI;pitch= p.id==='gate'?-.106:['class','lab','shop','home','food','arena'].includes(p.id)?-.156:.047;jump=vy=0;motion=0;bike=false
  decide(p.id);close();notify('已到达'+p.name+'　·　按 E 互动')
 }
 function atlas(p=dest||places[0]){
  if(mini)return
  menu('校园地图','河南信息科技学院　/　'+time(G.time),'atlas')
  let wrap=add('div','','',panel);wrap.id='mapbody'
  let canvas=add('canvas','','',wrap);canvas.id='full';canvas.width=canvas.height=1110
  const newpath=nav.route(pos(),[p.x,p.z]);nav.draw(canvas,G,newpath,p,true,actors)
  canvas.onclick=e=>{
   let w=min(canvas.clientWidth,canvas.clientHeight),x=(e.offsetX-canvas.clientWidth/2)*1100/w,z=(e.offsetY-canvas.clientHeight/2)*1100/w+59
   atlas(places.reduce((a,b)=>hypot(a.x-x,a.z-z)<hypot(b.x-x,b.z-z)?a:b))
  }
  let side=add('aside','','',wrap),list=add('div','','',side);list.id='list'
  for(let q of places)button(q.name,'',()=>atlas(q),q===p?'main':'',list)
  add('h3',p.name+'　<small>'+round(dist(p))+' 米</small>','',side)
  add('p',p.desc,'',side)
  button('步行导航','跟随橙线',()=>{decide(p.id);close();notify('前往'+p.name+'　·　按住 Shift 奔跑')},'main',side)
  button('快速到达','约 '+Math.ceil(dist(p)/85)+' 分钟',()=>fast(p),'',side)
  if(types.includes(p.id))button('进入室内参观','快速到达',()=>{fast(p);enter(doorway()||p)},'main',side)
  button('取消导航','返回校园',()=>{decide('');close()},'',side)
  add('p','蓝色箭头是你的位置。地图按校园中轴摆正，楼号位置为估算。','',side)
 }
 const goals=[['class','参加一节课','class'],['food','在餐厅吃饭','food'],['sport','完成一项运动','court']]
 function diary(){
  menu('我的日程','第 '+G.day+' 天　/　'+time(G.time),'journal')
  para('学习 '+G.points+'　运动 '+G.body+'　认识 '+Object.keys(G.friends).length+' 人　校园卡 ¥'+G.money)
  add('h3','新生周 · 初识校园')
  for(let [id,name,place] of goals)button((G.tasks[id]?'✓　':'○　')+name,point(place).name+'  ›',()=>atlas(point(place)))
  button(G.reward?'已领取新生奖励':'向顾校长报到',G.reward?'已完成':'奖励 ¥50',()=>atlas(point('office')),'main')
  add('h3','今日课程')
  for(let [id,s] of [['class','08:00　数据结构'],['lab','14:00　编程实训']])button(s,G.done[id]?'已出勤':point(id).name+'  ›',()=>atlas(point(id)))
  para('到楼前按 E 上课。早到可等到开课，迟到可补课。每天回春华苑休息后更新课程。')
  button('打开校园地图','M',()=>atlas())
 }
 function bag(){
  menu('随身背包','校园卡　¥'+G.money,'bag')
  para('体力 '+round(G.energy)+' / 100　　饱腹 '+round(G.food)+' / 100')
  button('面包 × '+G.snack,'饱腹 +24',()=>{
   if(!G.snack)return atlas(point('shop'))
   G.snack--;spend(1,3,24);result('吃了一份面包',false)
  })
  add('h3','我的衣柜')
  for(let i of G.owned)button(['象牙白卫衣','落日橙卫衣','松石绿卫衣','深蓝卫衣'][i],G.shirt===i?'穿着中':'换装',()=>{G.shirt=i;result('已换装',false)})
  button('去便利店','补充物品',()=>atlas(point('shop')),'main')
 }
 const plane=rotorcraft(world,nav,data),air=plane.f,fx=arcade(world,cam,structures,scars,actors,tone)
 const look=mouseLook(canvas,{
  active:playing,rotate:turnView,notify,pause:settings,
  button(key,down){
   if(!fx.gun)return
   if(key===0)fx.hold(down)
   if(key===2)setFocus(down)
  },
  cancel(){fx.cancel();setFocus(false);focus=0}
 })
 const skies=['自动','白天','黄昏','夜晚','蓝调'],palette=['#277e72','#377db4','#bb6341','#263353','#4c65a7']
 const weapons=['徒手','脉冲枪','焰火火箭筒']
 const showroom=new T.Scene(),portrait=new T.PerspectiveCamera(34,1,.05,20),model=people(showroom,shadeMat)
 showroom.background=new T.Color(0x1a413e);showroom.fog=new T.Fog(0x1a413e,4.2,10)
 showroom.add(new T.HemisphereLight(0xfff8e3,0xb2c8e6,2.02))
 const keyLight=new T.DirectionalLight(0xffeac4,2.51),rim=new T.DirectionalLight(0xb0eaff,2.1)
 keyLight.position.set(3,4,5);rim.position.set(-2,2,-3);showroom.add(keyLight,rim)
 for(let [h,r,c] of [[-.25,1.32,0xb18e56],[-.105,1.34,0x213c42],[-.01,1.29,0x385651]]){
  object(showroom,new T.CylinderGeometry(r,r,.14,72),c,0,h-.065,0,false)
 }
 let pose=NAIWA,free=false
 function displaySuit(ms){
  const tm=ms*.001
  const isNaiwa=pose===NAIWA,angle=isNaiwa?.79*Math.sin(tm*.65)+.13:.52*Math.sin(tm*.83)+.17
  portrait.aspect=innerWidth/innerHeight;portrait.position.set(0,isNaiwa?1.30:1.61,isNaiwa?4.46:5.05);portrait.lookAt(0,isNaiwa?1.04:1.26,0)
  portrait.setViewOffset(innerWidth,innerHeight,innerWidth*.235,0,innerWidth,innerHeight)
  model.reset()
  model.paint(0,0,0,0,angle,tm*2,isNaiwa?0:.04,'学生',true,false,0,G.shirt,false,0,pose,tm)
  model.finish();renderer.render(showroom,portrait)
 }
 function chooseSuit(){
  if(air.on||aerial||mini)return
  menu('选择角色','GTA校园版　 /　衣帽间','suits')
  $('veil').className='salon'
  pose=G.skin
  for(const i of [NAIWA,...suits.map((_,i)=>i).filter(i=>i!==NAIWA)]){
   const [name,desc,c]=suits[i]
   let b=button('<span class="label" style="background:'+c+'"></span>'+name,desc,()=>{
    G.skin=i;bike=false;if(!fx.gun)G.angle=G.yaw;save();close();refresh();notify('已切换为'+name)
   },i===G.skin?'main':'')
   b.onpointerenter=b.onfocus=()=>pose=i
  }
  para('移入预览，点击切换。奶娃也能骑车和投篮。')
  button('返回自由模式','G',modMenu)
 }
 function setSky(n){
  G.sky=n
  $('skyname').textContent=skies[n];$('lightdot').style.background=['#baf5d4','#ffdb84','#ff9162','#dcd7ff','#89beff'][n]
  save()
 }
 function cycle(){setSky((G.sky+1)%5);notify('光照　·　'+skies[G.sky]);tone(618,.12)}
 function stopFree(){
  if(air.on)plane.end()
  disarm();fx.reset();free=false;keys={};jump=vy=0
  refresh();notify('已复原校园，返回日常模式')
 }
 function disarm(){
  follow=false;fx.equip(0);cancelInput()
  pitch=clamp(pitch,-.32,.89)
 }
 function toggleFollow(){
  if(fx.gun){look.start();return}
  if(follow){disarm();refresh();notify('已恢复拖动视角');return}
  cancelInput();bike=false;follow=true
  refresh();notify('鼠标转向　·　WASD 移动　·　Z 恢复拖动视角')
  look.start()
 }
 function equip(n){
  if(air.on||aerial||mini)return
  if(mode)close()
  bike=false;free=true
  if(!n){disarm();refresh();notify('已收起装备，鼠标已释放');return}
  if(!lookEnabled())cancelInput()
  follow=false;setFocus(false);fx.equip(n);refresh()
  notify(weapons[n]+'　·　鼠标转向，左键发射，按住右键瞄准')
  look.start()
 }
 function toggleAir(){
  if(aerial||mini)return
  if(mode)close()
  if(air.on){
   if(!plane.landing())notify('下方没有合适空地，请移到开阔位置')
   else notify('正在自动降落')
  }else{
   bike=false;free=true;disarm();keys={};jump=vy=0;plane.start(G)
   notify('起飞　·　按住 Shift 加速，按 H 自动降落')
  }
  refresh()
 }
 function landed(x,z,yaw){
  G.x=x;G.z=z;G.yaw=yaw;G.angle=PI+yaw;motion=0;pitch=.06;keys={};guide();save();refresh()
  notify('已落地　·　G 打开自由模式')
 }
 function refresh(){
  $('act').hidden=!!mini||air.on
  $('mods').classList.toggle('live',free)
  scope.hidden=!fx.gun||!!mini||air.on||aerial
  canvas.classList.toggle('aiming',lookEnabled()&&!mini&&!air.on&&!aerial)
  $('flightpanel').hidden=!air.on
  $('strip').hidden=(!free&&!follow)||air.on||!!mini
  $('strip').innerHTML='<b>'+suits[G.skin][0]+'　·　'+(follow?'跟随视角':weapons[fx.gun])+'</b><br>'+
   (fx.gun?'左键发射　按住右键瞄准　0 收起　Esc 菜单':follow?'鼠标转向　WASD 移动　Z 退出':'H 飞行　C 角色　1 / 2 装备　0 收起　T 复原')+
   (lookEnabled()&&look.fallback?'<br>鼠标未锁定，按 Esc 后继续游戏可重试':'')
  $('moveHelp').textContent=lookEnabled()?'移动　鼠标转向':'移动　拖动视角'
  $('lookHint').hidden=!!fx.gun
  $('lookHintText').textContent=follow?'退出跟随':'跟随视角'
  $('help').hidden=!!mini||air.on
  $('task').hidden=!!mini||air.on
  $('quick').hidden=!!mini
  $('mini').hidden=!!mini
 }
 function modMenu(){
  if(aerial||mini)return
  menu('自由模式','GTA校园版　/　'+skies[G.sky]+'光照','mods')
  const row=add('div','','sunset')
  skies.forEach((s,i)=>{
   let btn=button(s,'',()=>{setSky(i);close();notify('光照　·　'+s)},G.sky===i?'sel':'',row)
   btn.style.background=palette[i]
  })
  button(air.on?'自动寻找空地降落':'驾驶直升机','H',toggleAir,'main')
  if(!air.on){
   button('角色模型　·　'+suits[G.skin][0],'C',chooseSuit)
   let guns=add('div','','line')
   for(let i=0;i<3;i++)button(weapons[i],String(i),()=>equip(i),fx.gun===i?'main':'',guns)
   para('装备后准星固定在屏幕中央，移动鼠标转身或抬头低头。W / S 前进后退，A / D 侧移。左键发射，按住右键拉近瞄准。按 0 收起并释放鼠标。脉冲可击飞虚构角色，焰火火箭可打碎外立面。特效只在本次游戏中保留。')
  }else para('W / S 前进后退，A / D 转向，Q / E 平移。空格上升，X 下降，Shift 加速。拖动鼠标环顾，滚轮调远近。')
  button('恢复场景和人物状态','T',()=>{fx.reset();close();notify('已恢复场景和人物状态')})
  if(free)button('退出自由模式',air.on?'回到起飞处':'保留角色和光照',()=>{close();stopFree()})
  else button('开启自由模式','显示快捷键',()=>equip(0))
 }
 $('lightkey').onclick=()=>{if(!mini)cycle()}
 $('mods').onclick=modMenu
 $('act').onclick=action
 setSky(G.sky);refresh()

 function settings(){
  menu('GTA校园版','鹤壁　/　第 '+G.day+' 天','pause')
  para('WASD 移动，Shift 奔跑，空格跳跃，R 取还单车。步行按 Z 切换鼠标转向，滚轮调整距离。按 1 或 2 装备后自动跟随鼠标，左键发射，按住右键瞄准，0 收起。\nE 与地点互动，F 与身边的人交谈。\nM 地图，Q 日程，B 背包，V 航拍，N 全校鸟瞰，P 保存照片。J 捧腹亮掌，移动或再按一次 J 收招。')
  button('继续游戏','Esc',close,'main')
  const row=add('label','鼠标灵敏度','sensitivity'),slider=add('input','','',row),value=add('output','','',row)
  slider.type='range';slider.min=30;slider.max=200;slider.step=5
  slider.value=round(G.sensitivity*100);value.textContent=slider.value+'%'
  slider.oninput=()=>{G.sensitivity=Number(slider.value)/100;value.textContent=slider.value+'%'}
  slider.onchange=save
  button('自由模式与光照','G',modMenu)
  button('切换角色','C',chooseSuit)
  button('全校鸟瞰 · 含二期规划','N',()=>{close();fly(true)})
  button('保存进度',saveOk?'自动存档已开启':'浏览器存储不可用',()=>{save();close();notify(saveOk?'已保存到此浏览器':'此浏览器禁止存档')})
  button('画质',G.good?'高 · 阴影和水面倒影':'流畅',()=>{G.good=!G.good;quality(G.good);save();settings()})
  button('音效',G.volume?'开':'关',()=>{G.volume=!G.volume;save();settings()})
  button('回到天赉桥','脱困',()=>{G.x=6.4;G.z=109;G.yaw=.041;pitch=-.053;G.angle=PI;guide();jump=vy=0;close();save()})
  button('重新开始','重置游戏进度',()=>{menu('重新开始？');para('这会清除当前游戏的存档。');button('保留进度','',close,'main');button('确认重置','',()=>{Object.assign(G,fresh());dest=point(G.dest);save();locationReload()})})
  add('footer','非官方校园模拟 · 角色、课程与物价均属虚构')
 }
 function locationReload(){window.location.reload()}
 const quizzes={
  class:[['先到食堂窗口的同学先打饭。这种“先进先出”的结构叫什么？',['栈','队列','集合'],1,'队列从队尾加入，从队首取出。'],['浏览器的“返回”会先打开最近访问的页面，适合用什么结构记录？',['栈','队列','树'],0,'栈的特点是后进先出。'],['对有序数组做二分查找，每比较一次，搜索范围通常怎样变化？',['增加一倍','只减少一个','约减半'],2,'每次排除约一半的元素。']],
  lab:[['Python 中，list(range(5)) 的最后一个元素是多少？',['4','5','6'],0,'range 的停止值不包含在结果里。'],['执行 len([2, 3, 5]) 得到什么？',['10','3','5'],1,'len 返回列表中的元素数量。'],['执行 print(7 // 2) 会输出什么？',['3.5','4','3'],2,'两个正整数做整除，结果向下取整。']]
 }
 function lecture(id){
  let lab=id==='lab',s=lab?840:480
  menu(lab?'编程实训':'数据结构',point(id).name+'　/　'+time(G.time),'',id)
  if(G.done[id]){para('今天已经完成这门课了。可以去图书馆自习，明天再来。');button('前往图书馆','',()=>atlas(point('lib')));return}
  const [q,opts,ans,why]=quizzes[id][(G.day-1)%3]
  para((G.time<s?'等到 '+time(s)+' 开课，':G.time>s+35?'课后补习，':'现在上课，')+'用时 45 分钟。')
  add('h3','随堂提问');para(q,'note')
  opts.forEach((o,i)=>button('ABC'[i]+'　'+o,'',()=>{
   let ok=ans===i;G.done[id]=true;G.tasks.class=true;G.points+=ok?12:5
   spend(45+max(0,s-G.time),-5,-4);next();save()
   menu(ok?'回答正确':'课后复盘','出勤已记录　/　学习 +'+(ok?12:5),'',id)
   para(why);button('下课','返回校园',close,'main');button('查看日程','Q',diary)
  }))
 }
 function talk(n){
  if(n.role==='校长')return principal()
  n.pause=8;n.a=atan2(G.x-n.x,G.z-n.z)
  let teacher=n.role==='老师',rel=G.friends[n.id]||0
  menu(n.name,n.role+'　/　熟悉度 '+rel)
  let tips=['想不想一起去打一场球？球场就在田径场和图书馆之间。','我正准备去餐厅，今天想吃烩面。','早八快到了，跟我去第一教学楼吧。','我喜欢到图书馆看书。听说整理书架还有勤工报酬。','沿着中轴往南走能到南门，路上可以看看桥边的水景。']
  let p=point(teacher?'lab':['court','food','class','lib','gate'][n.id%5])
  para(teacher?'今天的上机课在第一实验楼。记得多动手，遇到问题先试试最简单的例子。':tips[n.id%5])
  button(teacher?'请教学习方法':'聊聊校园生活','10 分钟',()=>{
   G.friends[n.id]=rel+1;if(teacher)G.points+=2;spend(10,teacher?0:3);result(n.name+'　·　熟悉度 +1'+(teacher?'　学习 +2':''),false)
  },'main')
  if(rel>0)button(teacher?'结对实训':'邀请同行去餐厅',teacher?'学习 +6':'一起吃饭',()=>{
   if(teacher){spend(30,-3);G.points+=6;G.friends[n.id]++;result('结对实训　·　学习 +6',false)}
   else{
    G.friends[n.id]++;fast(point('food'));interact(point('food'))
    para('和'+n.name+'一起挑选午餐。熟悉度 +1','note')
   }
  })
  button('去'+p.name,'查看地图',()=>atlas(p))
 }
 function principal(){
  menu('顾校长','校长　/　新生见面会')
  if(G.reward){para('新生周任务完成了。找几个志同道合的同学，去会堂参加社团活动吧。');button('去会堂','',()=>atlas(point('hall')));return}
  para('欢迎来到鹤壁！先试着安排自己的校园生活。上完课，去餐厅吃一顿，再参加一次运动，回来找我领取 50 元校园卡奖励。')
  let missing=goals.filter(([id])=>!G.tasks[id])
  if(!missing.length)button('领取新生奖励','¥50',()=>{G.reward=true;G.money+=50;result('完成新生周　·　校园卡 +50 元')},'main')
  for(let [id,name,p] of missing)button(name,'去'+point(p).name,()=>atlas(point(p)))
 }
 function interact(p){
  let id=p.id;bike=false;disarm();refresh()
  if(quizzes[id])return lecture(id)
  if(id==='office')return principal()
  if(id==='hill'||id==='garden'){
   menu(p.name,'花园漫游　/　'+time(G.time))
   para('沿石径散步，或在坡顶休息。可以按 L 切换光照，再按 P 拍下喜欢的风景。')
   button('歇一会儿','15 分钟 · 体力 +10',()=>{spend(15,10.54);result('休息好了',false)},'main')
   button('乘直升机看校园','H',toggleAir);return
  }
  if(id==='court')return shoot()
  if(id==='track'||id==='eastTrack')return lap(id==='eastTrack')
  if(id==='arena'||id==='eastQuad'){
   menu(p.name,'二期规划漫游','',id);para('参考校园鸟瞰效果图制作，建筑用途和位置为估计。可以进入室内参观。')
   button('在东田径场跑一圈','快速到达',()=>fast(point('eastTrack')),'main');button('乘直升机看校园','H',toggleAir);return
  }
  if(id==='food'){
   menu('今天吃什么','学生餐厅　/　余额 ¥'+G.money,'','food')
   para('饱腹 '+round(G.food)+' / 100　　用餐约 20 分钟')
   for(let [name,price,food,h] of [['胡辣汤配油条',6,28,5],['河南烩面',12,47,11],['双拼盖饭',15,63,17],['番茄鸡蛋面',9,37,9]]){
    button(name+'　¥'+price,'饱腹 +'+food,()=>{if(!buy(price))return;spend(20,h,food);G.tasks.food=true;result(name+'　·　校园卡 −'+price+' 元')})
   }
  }else if(id==='shop'){
   menu('校园便利店','校园卡　/　¥'+G.money,'','shop')
   button('面包　¥4','放进背包',()=>{if(buy(4)){G.snack++;result('面包已放入背包　·　B 查看',false)}})
   button('酸奶　¥5','体力 +12',()=>{if(buy(5)){spend(1,12,10);result('喝了酸奶　·　体力恢复',false)}})
   for(let i of [1,2,3])if(!G.owned.includes(i))button(['','落日橙卫衣','松石绿卫衣','深蓝卫衣'][i],'¥28',()=>{if(buy(28)){G.owned.push(i);G.shirt=i;result('已换上新卫衣',false)}})
   button('查看背包','B',bag,'main')
  }else if(id==='home'){
   menu('春华苑 · 四人寝','第 '+G.day+' 天　/　'+time(G.time),'','home')
   para('今天已完成 '+Object.keys(G.done).length+' 门课。睡一觉，明天继续。')
   button('睡到明早','07:20',()=>{G.time=440;G.day++;G.energy=100;G.food=max(32,G.food-15);G.done={};decide('class');result('第 '+G.day+' 天　·　早上好！',false)},'main')
   button('午休一小时','体力 +30',()=>{spend(60,32);result('休息好了',false)})
   button('整理衣柜','B',bag)
  }else if(id==='lib'){
   menu('图书馆','公共学习中心　/　'+time(G.time),'','lib')
   para('挑一个靠窗的位置自习，或参加勤工助学。')
   button('阅读与自习','60 分钟 · 学习 +8',()=>{G.points+=8;spend(60,-5);result('学习 +8',false)},'main')
   button('整理图书','45 分钟 · ¥18',()=>{G.money+=18;spend(45,-8);result('勤工助学　·　校园卡 +18 元',false)})
  }else if(id==='hall'){
   menu('会堂 · 社团活动','摄影社','','hall')
   para('一起从南广场拍摄图书馆。回到室外按 V 可切换航拍，P 可将当前画面保存为照片。')
   button('参加摄影交流','45 分钟 · 学习 +5',()=>{G.points+=5;spend(45,-3);result('完成社团交流　·　学习 +5',false)})
  }else{
   menu(p.name,'校园慢行')
   para('穿过校门前的广场，跟着小地图探索校园。')
   button('骑上校园单车','R 下车',()=>{bike=true;close();notify('按 R 下车')},'main')
   button('去天赉桥','免费',()=>{G.x=6.4;G.z=109;G.yaw=.041;pitch=-.053;guide();result('天赉桥',false)})
   button('查看地图','M',()=>atlas())
  }
 }


 const ball=object(world,new T.SphereGeometry(.13,20,16),0xdb732f,0,0,0)
 for(let i=0;i<3;i++){let ring=object(ball,new T.TorusGeometry(.13,.006,6,32),0x372623,0,0,0);ring.rotation.y=i*PI/2;if(i===2)ring.rotation.x=PI/2}
 ball.visible=false
 const meter=$('meter')
 function exitGame(){mini=null;refresh();ball.visible=false;meter.hidden=true;pitch=-.053;jump=vy=0;motion=0;keys={};guide()}
 function score(points,minutes,msg){
  exitGame();spend(minutes,-12,-6);G.tasks.sport=true;G.body+=points;result(msg+'　·　运动 +'+points)
 }
 function shoot(){
  menu('定点投篮','篮球场　/　三球挑战')
  para('按空格出手，让白线落在绿色区域。命中越多，运动积分越高。\nEsc 可提前离场。')
  button('开始投篮','空格出手',()=>{
   close();mini={type:'ball',attempt:0,hit:0,flight:0,value:0};meter.hidden=false;ball.visible=true
   G.x=-101;G.z=-90.1;G.angle=PI;G.yaw=.12;pitch=-.087;motion=0;keys={};jump=vy=0
  },'main')
 }
 const R=36.6,L=85,lapLength=2*L+PI*2*R
 function lap(east=false){
  menu('操场一圈','田径场　/　400 米')
  para('沿内道自动转弯。按住 W 跑步，按住 Shift 冲刺。冲刺条耗尽时，松开 Shift 恢复。\n85 秒内跑完可获得额外积分。Esc 退出。')
  button('站上起跑线','W 起跑',()=>{
   close();mini={type:'lap',east,meters:0,elapsed:0,stamina:1};meter.hidden=false;keys={};G.yaw=0;pitch=.11;motion=jump=vy=0
  },'main')
 }
 function play(dt){
  let m=mini
  if(m.type==='ball'){
   let q=0
   if(m.flight){
    m.flight+=dt;q=min(1.34,m.flight/1.12)
    if(m.flight>=1.5){
     m.flight=0
     if(m.ok){m.hit++;tone(840,.27)}else tone(190,.21)
     if(++m.attempt===3)return score(4+m.hit*4,24,'投中 '+m.hit+' / 3 球')
     q=0
    }
   }else m.value=.5+.48*sin(t*3.54)
   const release=G.skin===NAIWA?.277:.185
   ball.position.set(G.x+release*(1-q)+(m.ok?0:1.18*q),1.55+(G.skin===NAIWA?.301*(1-q):0)+1.50*q+8.4*q*(1-q),G.z-.48-7.26*q)
   ball.rotation.x=t*5
   meter.firstElementChild.textContent='第 '+(m.attempt+1)+' 球　已中 '+m.hit+' 球　·　空格出手'
   meter.querySelector('i').style.cssText='left:57%;width:19%'
   meter.querySelector('b').style.left=m.value*100+'%'
  }else{
   const run=keys.KeyW||keys.ArrowUp,boost=run&&(keys.ShiftLeft||keys.ShiftRight)&&m.stamina>.01&&!m.tired
   if(m.tired&&m.stamina>.34)m.tired=false
   let v=run?boost?7.6:4.2:0
   if(run||m.meters>0)m.elapsed+=dt
   m.stamina=clamp(m.stamina+dt*(boost?-.085:.052),0,1);if(m.stamina<=.012)m.tired=true
   m.meters+=v*dt;step+=dt*v*2.22;motion=v>0?.91:0
   if(m.meters>=lapLength)return score(m.elapsed<85?22:15,22,'一圈用时 '+m.elapsed.toFixed(1)+' 秒')
   let s=(m.meters+42.5)%lapLength,a=0
   if(s<L){G.x=-174+R;G.z=-88.5-s}
   else if(s<L+PI*R){a=(s-L)/R;G.x=-174+R*cos(a);G.z=-173.5-R*sin(a)}
   else if(s<2*L+PI*R){a=PI;G.x=-174-R;G.z=-173.5+(s-L-PI*R)}
   else{a=PI+(s-2*L-PI*R)/R;G.x=-174+R*cos(a);G.z=-88.5-R*sin(a)}
   if(m.east){G.x+=538;G.z+=31}
   G.yaw=a;G.angle=a+PI
   meter.firstElementChild.textContent=floor(m.meters)+' / 400 m　'+m.elapsed.toFixed(1)+' 秒　·　W 跑　Shift 冲刺'
   meter.querySelector('i').style.cssText='left:0;width:'+m.stamina*100+'%';meter.querySelector('b').style.left=m.meters/4+'%'
  }
 }
 function nearby(){
  return places.filter(p=>dist(p)<p.r).sort((a,b)=>dist(a)-dist(b))[0]
 }
 function nextNPC(){return actors.filter(a=>dist(a)<3.4).sort((a,b)=>dist(a)-dist(b))[0]}
 function fly(wide=false){
  wide=wide===true
  if(mode||mini||air.on)return
  stopAction()
  if(lookEnabled()){disarm();refresh()}
  aerial=!aerial||overview!==wide;overview=aerial&&wide;keys={};$('ui').hidden=aerial;$('photo').hidden=!aerial
  $('photo').textContent=overview?'全校鸟瞰　·　含二期规划　　P 拍照　N 返回':'航拍　·　拖动旋转　滚轮调高度　WASD 移动　P 拍照　N 全校鸟瞰　V 返回'
  if(aerial)skyH=158
 }
 function snap(){
  let a=document.createElement('a');a.download='GTA校园版-第'+G.day+'天-'+floor(G.time)+'.png';a.href=renderer.domElement.toDataURL();a.click();tone()
 }
 function keyboard(e){
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(e.target.type==='range'&&e.code.startsWith('Arrow'))return
  let k=e.code;if(k==='Space'||k.startsWith('Arrow'))e.preventDefault()
  if(e.repeat)return
  unlock()
  if(mode){
   if(mode==='suits'&&k==='KeyG')return modMenu()
   if(mode==='mods'){
    if(k==='KeyH')return toggleAir()
    if(k==='KeyC'&&!air.on)return chooseSuit()
    if(k==='KeyL'){close();return cycle()}
    if(k==='KeyT'){fx.reset();close();notify('已恢复场景和人物状态');return}
    if(!air.on&&['Digit0','Digit1','Digit2'].includes(k))return equip(Number(k.slice(-1)))
   }
   if(k==='Escape'||(mode==='mods'&&k==='KeyG')||(mode==='suits'&&k==='KeyC')||(mode==='atlas'&&k==='KeyM')||(mode==='bag'&&k==='KeyB')||(mode==='journal'&&k==='KeyQ'))close()
   return
  }
  keys[k]=true
  if(visit){
   if(k==='Escape'||k==='KeyI')leave()
   else if(k==='KeyP')snap()
   else if(k==='KeyE'){const door=visit.entry;leave();interact(door)}
   return
  }
  if(mini){
   if(k==='Escape')exitGame()
   else if(k==='Space'&&mini.type==='ball'&&!mini.flight){mini.flight=.001;mini.ok=mini.value>=.57&&mini.value<=.76;tone(420,.11)}
   return
  }
  if(k==='KeyI'&&!air.on&&!aerial)return enter(doorway())
  if(k==='KeyJ')return action()
  if(emote&&!['KeyP','KeyL'].includes(k)){
   stopAction()
   if(k==='Escape')return
  }
  if(k==='KeyP')return snap()
  if(k==='KeyL')return cycle()
  if(k==='KeyG')return modMenu()
  if(k==='KeyH')return toggleAir()
  if(k==='KeyT'){fx.reset();notify('已恢复场景和人物状态');return}
  if(air.on){if(k==='Escape')modMenu();return}
  if(!aerial&&k==='KeyC')return chooseSuit()
  if(!aerial&&['Digit0','Digit1','Digit2'].includes(k))return equip(Number(k.slice(-1)))
  if(k==='KeyZ'&&!aerial)return toggleFollow()
  if(k==='KeyN')return fly(true)
  if(aerial&&k==='Escape')return fly(overview)
  if(k==='KeyV')return fly()
  if(aerial)return
  if(k==='Escape')settings()
  if(k==='KeyM')atlas()
  if(k==='KeyQ')diary()
  if(k==='KeyB')bag()
  if(k==='KeyR'&&jump===0){
   if(lookEnabled()){disarm();refresh()}
   if(!bike&&onLibrarySteps(G.x,G.z))return notify('请在平地上骑车')
   bike=!bike;notify(bike?'校园单车　·　WASD 骑行，R 下车':'已归还单车')
  }
  if(k==='Space'&&jump===0&&!bike){vy=4.35;tone(270,.1,.012)}
  if(k==='KeyF'){let npc=nextNPC();if(npc)talk(npc);else notify('靠近一位师生，再按 F 交谈')}
  if(k==='KeyE'){
   let p=nearby(),n=nextNPC()
   if(p)interact(p);else if(n)talk(n);else notify('靠近地点按 E 互动　·　M 查看地图')
  }
 }
 document.addEventListener('keydown',keyboard)
 document.addEventListener('keyup',e=>{keys[e.code]=false})
 document.addEventListener('pointerdown',unlock)
 function endDrag(){
  if(dragId!==null&&fx.gun)fx.hold(false)
  dragging=false;air.orbitHeld=false;dragId=null
 }
 function cancelInput(){
  const id=dragId
  endDrag();look.stop()
  if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
 }
 function loseFocus(){
  keys={}
  if(playing())settings()
  else cancelInput()
 }
 window.onblur=()=>{loseFocus();engineSound(0);save()}
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)loseFocus()
  engineSound(air.speed)
 })
 window.onpagehide=save
 canvas.onpointerdown=e=>{
  if(mode||mini||overview||!e.isPrimary||playing()&&e.pointerType==='mouse')return
  canvas.setPointerCapture(e.pointerId)
  dragId=e.pointerId;dragging=true;air.orbitHeld=air.on
  if(playing()&&fx.gun)fx.hold(true)
 }
 canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=endDrag
 canvas.onpointermove=e=>{
  if(mode||mini||overview||!dragging||e.pointerId!==dragId)return
  if(playing()){turnView(e.movementX,e.movementY);return}
  if(air.on){air.orbit-=e.movementX*.006;air.angle=clamp(air.angle+e.movementY*.004,-.19,1.39);return}
  if(visit){
   visit.angle-=e.movementX*.004
   visit.pitch=clamp(visit.pitch+e.movementY*.0035,-1.32,1.32);return
  }
  G.yaw-=e.movementX*.005
  pitch=clamp(pitch+e.movementY*.0035,-.32,.89)
 }
 canvas.onwheel=e=>{
  if(visit)return
  if(air.on)air.zoom=clamp(air.zoom+e.deltaY*.028,10,59)
  else if(aerial)skyH=clamp(skyH+e.deltaY*.34,24,810)
  else distance=clamp(distance+e.deltaY*.005,2.1,10)
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 for(let [id,fn] of [['mini',()=>atlas()],['book',diary],['task',()=>atlas()],['drone',fly],['menu',settings],['bag',bag]]){
  $(id).onclick=()=>{if(!mini&&!air.on)fn()}
 }
 function walk(dt){
  let x=(keys.KeyD?1:0)-(keys.KeyA?1:0),u=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)
  G.yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*1.98
  let l=hypot(x,u),fast=(keys.ShiftLeft||keys.ShiftRight)&&G.energy>2&&G.food>2
  motion+=(l?(fast?1:.56)-motion:-motion)*min(1,11*dt)
  if(l){
   const {dx,dz,side,forward}=moveVector(G.yaw,x,u)
   stride.side=side;stride.forward=forward
   let s=(aerial?14:bike?10.2:fast?6.95:3.39)*dt
   const move=(x,z)=>!nav.blocked(x,z,.34)&&abs(height(G.x,G.z)-height(x,z))<.44
   let n=Math.ceil(s/.24);for(let j=0;j<n;j++){
    if(move(G.x+dx*s/n,G.z))G.x+=dx*s/n
    if(move(G.x,G.z+dz*s/n))G.z+=dz*s/n
   }
   if(bike&&onLibrarySteps(G.x,G.z)){bike=false;notify('前方有台阶，已自动下车')}
   if(!lookEnabled())G.angle=atan2(dx,dz)
   step+=s*(bike?1.2:fast?2:3)
   if(fast&&!aerial&&!bike)G.energy=max(0,G.energy-dt*.36)
   if(!bike&&t-lastFoot>(fast?.265:.4)&&jump===0&&!aerial){tone(92,.075,.03);lastFoot=t}
  }
  vy-=dt*11;jump=max(0,jump+vy*dt);if(!jump)vy=0
 }
 let redraw=0,saved=0,routeTimer=0,dirty=true,lastRoom=null
 function hud(){
  $('where').textContent=air.on?'直升机 · '+(air.drop?'自动降落':'自由飞行'):location()
  $('date').textContent='周'+'一二三四五六日'[(G.day-1)%7]
  $('clock').textContent=time(G.time);$('cash').textContent='¥ '+G.money.toFixed(2)
  $('bars').innerHTML=['体力','饱腹'].map((s,i)=>{
   let v=round(i?G.food:G.energy)
   return '<label>'+s+'<i style="--n:'+v+'%;--c:'+(v<20?'#ff805d':i?'#ffcb73':'#80e2bf')+'"></i><em>'+v+'</em></label>'
  }).join('')
  let d=dest?round(dist(dest)):0,at=dest&&d<dest.r
  let count=goals.filter(([id])=>G.tasks[id]).length
  refresh()
  $('task').innerHTML='<span>'+(G.reward?'我的校园':'新生周　'+count+' / 3')+'　·　'+(dest?at?'已到达':d+' m':'自由探索')+'</span><b>'+(dest?(at?dest.desc:'前往'+dest.name):'打开校园地图')+'</b>'
  nav.draw($('radar'),air.on?air:G,air.on?[]:path,air.on?null:dest,false,actors)
  if(air.on){
   $('prompt').hidden=true
   $('flightpanel').innerHTML='<small>Q I　/　0 7　　'+(air.drop?'自动降落':'巡航')+'</small><br>高度<strong>'+round(air.y)+'</strong>m　时速<strong>'+round((air.speed||0)*3.6)+'</strong>km/h<br>W S 前后　A D 转弯　Q E 平移　Shift 加速<br>空格上升　X 下降　H 着陆　P 拍照'
   return
  }
  let p=nearby(),n=nextNPC(),hint=[]
  if(bike&&!p&&!n)hint.push('<kbd>R</kbd>下车')
  if(doorway())hint.push('<kbd>I</kbd>进入室内')
  if(p)hint.push('<kbd>E</kbd>'+p.name)
  if(n)hint.push('<kbd>F</kbd>与'+n.name+'交谈')
  $('prompt').hidden=!!emote||!!mini||!hint.length
  $('prompt').innerHTML=hint.join('　　')
 }
 function marker(){
  let m=$('beacon');m.hidden=true
  if(emote||mini||!dest||dist(dest)<dest.r||aerial||air.on||fx.gun)return
  let target=V(dest.x,height(dest.x,dest.z)+3.36,dest.z).project(cam)
  if(target.z>1||target.z<0||abs(target.x)>.88||abs(target.y)>.8)return
  m.hidden=false;m.style.left=(1+target.x)*50+'%';m.style.top=(1-target.y)*50+'%'
  m.innerHTML='<b>'+dest.name+' · '+round(dist(dest))+' m</b>'
 }
 function frame(ms){
  const elapsed=last?(ms-last)*.001:0;let dt=min(.075,elapsed);last=ms
  if(air.on||rotorAudio)engineSound(air.speed)
  if(visit){inside.render(visit,dt,keys,G);requestAnimationFrame(frame);return}
  if(mode==='suits'){displaySuit(ms);requestAnimationFrame(frame);return}
  if(mode&&!dirty&&room===lastRoom){requestAnimationFrame(frame);return}
  dirty=false;lastRoom=room
  if(!mode){
   t+=dt;spend(dt*.67)
   if(emote){
    emote.elapsed+=min(.2,elapsed)
    if(emote.elapsed>=gestureDuration)stopAction()
    else{
     emote.pose=gestureAt(emote.elapsed)
     $('act').style.setProperty('--played',100*emote.elapsed/gestureDuration+'%')
    }
   }else if(mini)play(dt);else if(air.on)plane.update(dt,keys,t,landed);else if(!overview)walk(dt)
   if(G.time>=1439&&!mini&&!air.on){G.day++;G.time=440;G.done={};G.energy=92;G.food=max(32,G.food);G.x=-371;G.z=47;G.yaw=0;bike=false;decide('class');notify('夜深回寝　·　已休息到第二天')}
   timer-=dt;if(timer<=0)$('toast').style.opacity=0
   routeTimer-=dt;if(routeTimer<=0&&!mini&&!air.on){guide();routeTimer=.82}
   if((saved+=dt)>8&&!mini){save();saved=0}
  }
  if(room&&preview)inside.render(preview,0,{},G)
  else{
   camera(dt)
   fx.update(mode?0:dt,G,height(G.x,G.z),jump,!mini&&!air.on&&!aerial)
   showActors(mode?0:dt);light(t,G.time,air.on?air.x:G.x,air.on?air.z:G.z,aerial||air.on,G.sky,overview)
   draw(world,cam)
   if(!mode&&!aerial){
    marker();redraw-=dt
    if(redraw<=0){hud();redraw=.14}
   }
  }
  $('loading').hidden=true
  requestAnimationFrame(frame)
 }
 window.addEventListener('resize',()=>dirty=true)
 frame(performance.now())
}
import {bicycle} from './bike.js'
import {interiors} from './inside.js'
start().catch(e=>{console.error(e.stack);el('status').innerText='无法启动 3D 场景，请使用开启硬件加速的新版 Edge 或 Chrome。'+e.message})


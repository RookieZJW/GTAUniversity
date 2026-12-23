// Typography and color finish for the offline trailer.
const W=1920,H=1080
const out=document.createElement('canvas'),c=out.getContext('2d',{alpha:false})
let vignette
const sat=x=>Math.max(0,Math.min(1,x))
const smooth=(x,a,b)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)}
function title(x,y,scale,alpha,subtitle,closing){
 if(alpha<=0)return
 c.save()
 c.globalAlpha=alpha;c.translate(x-(1-alpha)*68,y);c.scale(scale,scale)
 c.transform(1,0,-.146,1,0,0)
 c.textBaseline='alphabetic'
 c.lineJoin='round'
 function label(t,x,y,font,fill,w){
  c.font=font
  c.lineWidth=w+10;c.strokeStyle='#102938';c.strokeText(t,x+4,y+10)
  c.lineWidth=w;c.strokeStyle='#122537';c.strokeText(t,x,y)
  c.fillStyle=fill;c.fillText(t,x,y)
 }
 const white='#fffdf1',yellow='#ffcd43'
 if(closing){
  label('GTA',2,0,'255px Impact, Arial Black, sans-serif',white,14)
  label('校园版',10,151,'900 142px Microsoft YaHei, sans-serif',yellow,14)
  c.fillStyle=yellow;c.fillRect(16,190,363,8)
  c.fillStyle=white;c.fillRect(392,190,24,8);c.fillRect(429,190,12,8)
 }else{
  label('GTA',0,0,'172px Impact, Arial Black, sans-serif',white,11)
  label('校园版',271,-1,'900 108px Microsoft YaHei, sans-serif',yellow,10)
  c.fillStyle=yellow;c.fillRect(8,30,576,7)
 }
 c.restore()
 if(subtitle){
  c.save();c.globalAlpha=alpha;c.translate(x-(1-alpha)*68,y);c.scale(scale,scale)
  c.shadowBlur=9;c.shadowColor='#09202a';c.fillStyle='#fffef0'
  c.font='bold 28px Microsoft YaHei, sans-serif'
  c.letterSpacing='5px';c.fillText(subtitle,2,85);c.restore()
 }
}
export function composite(source,t,flash,bursts,cam){
 if(out.width!==source.width||out.height!==source.height){
  out.width=source.width;out.height=source.height
  c.setTransform(source.width/W,0,0,source.height/H,0,0)
  vignette=c.createRadialGradient(960,515,380,960,515,1150)
  vignette.addColorStop(0,'rgba(4,14,35,0)');vignette.addColorStop(.72,'rgba(4,14,35,.07)');vignette.addColorStop(1,'rgba(1,7,24,.34)')
 }
 c.drawImage(source,0,0,W,H)
 c.fillStyle=vignette;c.fillRect(0,0,W,H)
 if(t<4){
  let amount=smooth(t,.26,.69)*(1-smooth(t,3.36,3.83))
  c.save()
  let g=c.createLinearGradient(40,1010,720,415)
  g.addColorStop(0,'rgba(3,17,31,.8)');g.addColorStop(1,'rgba(3,17,31,0)')
  c.globalAlpha=amount;c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()
  title(111,865,1.02+.017*t,amount,'河南信息科技学院',false)
 }
 if(t>=16.5&&t<23){
  for(const b of bursts){
   let u=t-b.t
   if(u<0||u>1.2)continue
   const q=b.p.clone().project(cam),x=(1+q.x)*W*.5,y=(1-q.y)*H*.5
   c.save()
   c.globalCompositeOperation='screen'
   const r=392+110*u
   const glow=c.createRadialGradient(x,y,0,x,y,r)
   glow.addColorStop(0,'rgba(255,197,102,.93)');glow.addColorStop(.29,'rgba(255,142,21,.48)');glow.addColorStop(1,'rgba(245,41,4,0)')
   c.fillStyle=glow;c.globalAlpha=Math.exp(-u*3.15);c.fillRect(x-r,y-r,2*r,2*r)
   c.restore()
  }
  c.fillStyle='rgba(255,230,175,'+Math.min(.5,.4*flash**2)+')';c.fillRect(0,0,W,H)
 }
 if(t>27.96){
  const fade=smooth(t,28.02,28.42)
  const g=c.createLinearGradient(840,200,1900,350)
  g.addColorStop(0,'rgba(1,11,30,0)');g.addColorStop(1,'rgba(1,16,33,.76)')
  c.save();c.globalAlpha=fade;c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()
  title(1145,520,1.21+.04*fade,fade,'',true)
 }
 const black=1-smooth(t,-.035,.25)+smooth(t,29.65,29.975)
 if(black>.001){c.fillStyle='rgba(2,8,15,'+black+')';c.fillRect(0,0,W,H)}
 return out.toDataURL('image/jpeg',.959).split(',')[1]
}

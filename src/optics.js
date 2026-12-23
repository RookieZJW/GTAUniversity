import * as T from 'three'

// Lighting stays linear up to this pass. Reconstruct view positions from
// Three's logarithmic depth, not the perspective hardware depth formula.
export function optics(renderer){
 const size=new T.Vector2()
 if(!renderer.extensions.has('EXT_color_buffer_float'))return (scene,camera)=>renderer.render(scene,camera)
 const rt=new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,samples:Math.min(4,renderer.capabilities.maxSamples),
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
 })
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const u={frame:{value:rt.texture},zmap:{value:rt.depthTexture},pixel:{value:new T.Vector2()},lens:{value:new T.Vector2()},logFar:{value:1},inside:{value:0}}
 const shader=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 p;
 void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 uniform sampler2D frame,zmap;
 uniform vec2 pixel,lens;
 uniform float logFar,inside;
 varying vec2 p;
 vec3 viewAt(vec2 v){
  float d=exp2(textureLod(zmap,v,0.).x*logFar)-1.;
  return vec3((2.*v-1.)*lens,-1.)*d;
 }
 vec3 slope(vec3 a,vec2 dir){
  vec3 b=viewAt(p+dir)-a,c=a-viewAt(p-dir);
  return abs(b.z)<abs(c.z)?b:c;
 }
 float occlusion(){
  vec3 v=viewAt(p);
  float z=-v.z;
  if(z>600.||z<.03)return 1.;
  vec3 dx=slope(v,vec2(pixel.x,0.)),dy=slope(v,vec2(0.,pixel.y));
  vec3 n=normalize(cross(dx,dy)+vec3(0.,0.,1.e-12));
  float radius=clamp(.16+.038*z,.17,inside>.5?.97:5.6);
  float occ=0.;
  vec2 dir=vec2(.8,.6);
  mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
  vec2 span=radius/(2.*z*lens);
  for(int i=0;i<18;i++){
   dir=rot*dir;
   float r=(float(i)+1.)/18.;
   vec2 coord=p+dir*(span*(.026+.92*r*r)+pixel*1.5);
   vec3 delta=viewAt(coord)-v;
   float l=length(delta);
   float cosine=dot(n,delta)/max(.0001,l);
   occ+=max(0.,cosine-.085)*(1.-smoothstep(.06*radius,radius,l));
  }
  return clamp(1.-occ*.184,.36,1.);
 }
 void main(){
  float ao=occlusion();
  vec3 rgb=texture2D(frame,p).rgb;
  vec3 spread=vec3(0.);
  for(int i=0;i<8;i++){
   float a=float(i)*2.39996;
   vec2 uv=p+vec2(cos(a),sin(a))*pixel*(2.+float(i)*1.8);
   spread+=max(textureLod(frame,uv,0.).rgb-.88,0.);
  }
  rgb=rgb*ao+spread*.013;
  float y=dot(rgb,vec3(.2126,.7152,.0722));
  rgb=mix(vec3(y),rgb,.87);
  rgb*=mix(vec3(.92,.978,1.06),vec3(1.038,1.009,.968),smoothstep(.035,.63,y));
  vec2 q=p-.5;
  rgb*=1.04-.36*dot(q,q);
  gl_FragColor=vec4(rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <dithering_fragment>
 }`,dithering:false})
 scene.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 return (world,cam,inside=false)=>{
  if(!renderer.shadowMap.enabled)return renderer.render(world,cam)
  renderer.getDrawingBufferSize(size)
  if(rt.width!==size.x||rt.height!==size.y)rt.setSize(size.x,size.y)
  u.pixel.value.set(1/size.x,1/size.y)
  u.lens.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
  u.logFar.value=Math.log2(cam.far+1);u.inside.value=Number(inside)
  renderer.setRenderTarget(rt)
  renderer.render(world,cam)
  renderer.setRenderTarget(null)
  renderer.render(scene,camera)
 }
}


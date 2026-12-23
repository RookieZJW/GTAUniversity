// Buildings use baked vertices. Outdoor lettering lives on translated, rotated
// planes. Sample the same world-space cutout on both, including the chipped rim.
export function damageShader(shader,scars,condition='true'){
 shader.uniforms.hits={value:scars}
 shader.vertexShader='varying vec3 wp;\n'+shader.vertexShader.replace('#include <project_vertex>',
  'wp=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
 shader.fragmentShader=`varying vec3 wp; uniform vec4 hits[${scars.length}];\n`+
  shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  if(${condition}){
   for(int i=0;i<${scars.length};i++){
    if(hits[i].w<=0.)continue;
    float d=distance(wp,hits[i].xyz)-hits[i].w;
    if(d<1.6){
     ivec3 cell=ivec3(floor(wp*vec3(1.8,2.7,1.8)));
     int h=(cell.x*1973)^(cell.y*9277)^(cell.z*26699);
     float chipped=d-.84*float((h^(h>>7))&1023)/1024.;
     if(chipped<0.)discard;
     diffuseColor.rgb*=.28+.72*smoothstep(0.,.49,chipped);
    }
   }
  }`)
}

// Use the same integer cell pattern for picking. Otherwise a missing letter
// can still intercept a click along the jagged edge of the opening.
export function inOpening({point,object,face},scars){
 const tag=object.geometry.attributes.tag?.getX(face.a)
 if(tag>=1&&tag<=4)return false
 return scars.some(s=>{
  if(s.w<=0)return false
  const d=point.distanceTo(s)-s.w
  if(d<0)return true
  if(d>=.84)return false
  const h=(Math.floor(point.x*1.8)*1973)^(Math.floor(point.y*2.7)*9277)^(Math.floor(point.z*1.8)*26699)
  return d<.84*((h^(h>>7))&1023)/1024
 })
}

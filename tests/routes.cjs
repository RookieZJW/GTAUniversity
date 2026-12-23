const fs=require('fs'),path=require('path')
process.chdir(path.join(__dirname,'..'))
const root=path.resolve(fs.existsSync('node_modules/esbuild')?'node_modules':'../.build/node_modules')
const core=require(root+'/esbuild').buildSync({entryPoints:['src/nav.js'],bundle:true,nodePaths:[root],platform:'node',write:false,format:'cjs'}).outputFiles[0].text
const nav={}
new Function('module','require',core)(nav,require)
global.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})}
let data=JSON.parse(require('zlib').gunzipSync(require('fs').readFileSync('assets/site.json.gz')))
const {navigation,places,height}=nav.exports;let n=navigation(data)
let fail=[]
for(let a of [...places,{id:'start',x:6.4,z:109}]){
 if(n.blocked(a.x,a.z))throw new Error('Unreachable '+a.id)
 for(let b of places){
 let path=n.route([a.x,a.z],[b.x,b.z])
 for(let i=1;i<path.length;i++){
 let [x,z]=path[i-1],[u,v]=path[i]
 let e=Math.hypot(u-x,v-z)>10
 for(let j=0;j<12;j++){
  let a=x+(u-x)*j/12,b=z+(v-z)*j/12
  if(n.blocked(a,b)||Math.abs(height(a,b)-height(a+(u-x)/12,b+(v-z)/12))>.43)e=true
 }
 if(e){fail.push([a.id,b.id,x,z,u,v]);break}
 }
 }
}
if(fail.length)throw new Error(JSON.stringify(fail))
const assert=require('node:assert/strict')
assert.equal(places.length,17)
assert.equal(data.avenues.length,4)
assert.equal(data.landforms.length,3)
for (const [x,z,w,d,h] of data.landforms){
 assert.equal(h.length,w*d)
 assert.ok(Math.max(...h)>3)
 for(let i=0;i<h.length;i++){
  const v=height(x+2*(i%w),z+2*Math.floor(i/w))-.114
  assert.ok(Math.abs(v-h[i])<.0001)
 }
}
for(const [x,z] of data.paths)assert.ok(Number.isFinite(height(x,z)))
console.log(places.length*(places.length+1),'routes passed, including identity paths. Terrain samples match all three meshes.')



// Check the actual rendered deck, grade transitions, both travel lanes and vaults.
const {bridgeSurface,bridgePitch,onLibrarySteps}=nav.exports
const {start,end,levels,step,spans,water,soffit,lights}=data.bridge
const deck=data.groups.find(g=>g.name==='天赉桥 · 微拱桥面').q.filter(f=>f[0]==='tile')
assert.equal((end-start)/step,levels.length-1)
assert.equal(deck.length,levels.length-1)
assert.equal(spans.length,5)
const close=(a,b)=>assert(Math.abs(a-b)<.0001,a+' vs '+b)
for(let i=0;i<deck.length;i++){
 const face=deck[i],z=start+i*step
 close(face[2],levels[i]);close(face[5],levels[i+1])
 close(face[3],z);close(face[6],z+step)
 close(levels[i],levels[levels.length-1-i])
 assert(Math.abs(levels[i+1]-levels[i])/step<.07)
 for(const x of [-6.4,6.4]){
  close(height(x,z+step/2),(face[2]+face[5])*.5+.007)
  assert(!n.blocked(x,z,.56))
  assert(!onLibrarySteps(x,z))
 }
}
for(const z of [start,end])close(height(6,z-.001),height(6,z+.001))
for(const [x,y,z] of lights)close(y,bridgeSurface(x,z)+1.255)
assert(onLibrarySteps(0,44))
assert(bridgePitch(6,86)<0 && bridgePitch(6,130)>0)
assert(n.blocked(11.75,108) && n.blocked(0,89) && !n.blocked(0,108))
for(const [a,b] of spans){
 const i=Math.round(((a+b)/2-start)/step)
 assert(soffit[i]>water+1 && soffit[i]<levels[i]-.5)
 assert(soffit[(a-start)/step]<=water && soffit[(b-start)/step]<=water)
}
assert.equal(bridgeSurface(-303,108),null)
console.log('Tianlai Bridge: deck samples, slope, cycling lanes, lamps and five open spans passed.')

for(const [x,z,width] of data.river)if(width>1&&Math.abs(x)>50&&[138,270,-148].every(a=>Math.abs(a-x)>10))assert(n.blocked(x,z))
for(const [z,x] of data.creek)if(data.crossings.every(([a,d])=>Math.abs(z-a)>d/2))assert(n.blocked(x,z))
for(const [z] of data.crossings)assert(!n.blocked(-162,z))
for(const x of [-148,138,270])assert(!n.blocked(x,x===270?94:108))
console.log('Water, west creek and crossings passed.')

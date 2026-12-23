// Catch coincident exports before rebuilding the playable campus.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {gunzipSync} = require('node:zlib')
const data = JSON.parse(gunzipSync(fs.readFileSync(path.join(__dirname,'../assets/site.json.gz'))))
function checkGroups(groups) {
 const seen = new Set()
 for (const group of groups) {
  for (const key of ['b','q']) for (const [material,...v] of group[key]) {
   assert.ok(Object.hasOwn(data.palette,material),material)
   assert(v.every(Number.isFinite),group.name)
   let signature
   if(key==='b') {
    assert(v.length===6 && v.slice(3).every(n=>n>0),group.name+' invalid box')
    signature='b'+v.join(',')
   } else {
    assert(v.length===9 || v.length===12,group.name+' invalid face')
    const corners=[]
    for(let i=0;i<v.length;i+=3)corners.push(v.slice(i,i+3).join(','))
    signature='q'+corners.sort().join('|')
   }
   assert(!seen.has(signature),'Duplicate surface in '+group.name+' '+signature)
   seen.add(signature)
  }
 }
 return seen.size
}
const total=checkGroups(data.groups)
assert(data.groups.some(g=>g.name.includes('三跨石材门楼')))
assert(data.groups.some(g=>g.name.includes('四角退台')))
for(const [x,z] of [[0,415.5],[7,415.5],[-7,415.5],[0,30],[0,-30],[51,0],[-51,0]]){
 assert(!data.solids.some(([u,v,w,d])=>Math.abs(u-x)<w/2+.35 && Math.abs(v-z)<d/2+.35),'Blocked crossing '+x+','+z)
}
console.log(total,'unique building and landscape primitives. Gate and library crossings clear.')

const roads=data.areas.filter(a=>a[4]==='road')
for(const [x,z,w,d] of roads){
 for(const [u,v] of data.trees)
  assert(Math.abs(x-u)>=w/2+1||Math.abs(z-v)>=d/2+1,'Tree in road clearance '+[u,v])
 for(const [u,v,b,h] of data.solids)
  if(b>8&&h>8)assert(Math.abs(x-u)>=(w+b)/2||Math.abs(z-v)>=(h+d)/2,'Road through building '+[u,v])
}
const homes=data.groups.filter(g=>/^春华苑 [0-9]+ 号楼/.test(g.name))
assert.equal(homes.length,8)
assert.equal(data.solids.filter(([x,z,w])=>x===-371&&z<=32&&z>=-178&&w===66).length,6)
assert.equal(data.solids.filter(([x,z,w])=>x===-279&&w===66).length,2)
console.log(data.trees.length,'trees checked against',roads.length,'roads. Dormitory layout passed.')

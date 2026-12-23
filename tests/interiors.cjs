const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
process.chdir(path.join(__dirname,'..'))
const root=path.resolve(fs.existsSync('node_modules/esbuild')?'node_modules':'../.build/node_modules')
const mod={}
new Function('module',require(root+'/esbuild').buildSync({entryPoints:['src/furnish.js'],bundle:true,format:'cjs',write:false}).outputFiles[0].text)(mod)
const {types,furnish,passable,entrances}=mod.exports
assert.equal(types.length,9)
const rooms={}
for(const id of types){
 const a=rooms[id]=furnish(id),x=id==='arena'?4.4:0
 assert(a.boxes.every(b=>b.every(Number.isFinite)&&b.slice(3,6).every(v=>v>0)),id)
 for(let z=a.D-1.74;z>0;z-=.12)assert(passable(a,x,z),id+' blocked '+z)
 assert(!passable(a,a.W,0))
 for(const [X,Z] of a.walls)assert(!passable(a,X,Z))
}
const data=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync('assets/site.json.gz')))
assert(entrances(data,[]).filter(d=>d.id==='home').length>=8)
if(process.argv.includes('--export'))process.stdout.write(JSON.stringify(rooms))
else console.log('Verified 9 room layouts, main aisles, boundaries, furniture and dorm entrances.')

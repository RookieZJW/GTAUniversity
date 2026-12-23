const path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
process.chdir(path.join(__dirname,'..'))
const root=path.resolve(fs.existsSync('node_modules/esbuild')?'node_modules':'../.build/node_modules')
const core=require(root+'/esbuild').buildSync({
 stdin:{contents:"export * from './src/gesture.js';export * from './src/people.js';export * from './src/avatars.js';export * as T from 'three'",resolveDir:process.cwd()},
 bundle:true,nodePaths:[root],platform:'node',write:false,format:'cjs'
}).outputFiles[0].text
const game={}
new Function('module','require',core)(game,require)
const {T,people,suits,gestureAt,gestureDuration}=game.exports
assert.equal(suits.length,7)
for(const t of [.9,3.22])assert.ok(gestureAt(t).flex>1)
for(const t of [2,4.42])assert.ok(gestureAt(t).flex<-.89)
assert.ok(gestureAt(5.37).laugh===0)
assert.ok(gestureAt(6).palm===1&&gestureAt(9.75).brace===1)
assert.ok(gestureAt(gestureDuration).fade===0)
const rootGroup=new T.Group(),actors=people(rootGroup,new T.MeshBasicMaterial())
for(const [i,s] of suits.entries()){
 for(let t of [0,.39,.95,1.98,2.58,3.3,4.5,5.27,5.68,6.2,9.82,10.17]){
  actors.reset()
  actors.paint(0,0,0,0,-.64,0,0,'学生',true,false,0,0,false,0,i,t,false,0,gestureAt(t))
  actors.finish();rootGroup.updateMatrixWorld(true)
  let count=0
  rootGroup.traverseVisible(o=>{
   if(!o.isMesh)return
   const buf=o.isInstancedMesh?o.instanceMatrix.array.subarray(0,16*o.count):o.geometry.attributes.position.array
   assert.ok(buf.every(Number.isFinite),s[0]+' invalid vertex at '+t)
   assert.ok(o.matrixWorld.elements.every(Number.isFinite))
   count+=o.isInstancedMesh?o.count:1
  })
  assert.ok(count>10)
 }
}
console.log('Two laugh cycles, final pose and 84 avatar poses passed.')

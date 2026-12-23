const path=require('path'),fs=require('fs'),assert=require('node:assert/strict')
process.chdir(path.join(__dirname,'..'))
const root=path.resolve(fs.existsSync('node_modules/esbuild')?'node_modules':'../.build/node_modules')
const core=require(root+'/esbuild').buildSync({
 stdin:{contents:"export * from './src/arcade.js';export * from './src/controls.js';export {addOutdoorSigns} from './src/world.js';export {inOpening} from './src/damage.js';export * as T from 'three'",resolveDir:process.cwd()},
 bundle:true,nodePaths:[root],platform:'node',write:false,format:'cjs'
}).outputFiles[0].text
const game={}
new Function('module','require',core)(game,require)
const {T,arcade,turn,moveVector,followCamera}=game.exports
const world=new T.Scene(),camera=new T.PerspectiveCamera(61,1.6,.16,500)
const wall=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshBasicMaterial({side:T.DoubleSide}))
wall.name='panel';wall.position.z=-25;world.add(wall);world.updateMatrixWorld(true)
const hits=Array.from({length:8},()=>new T.Vector4(0,0,0,-1)),tones=[]
const fx=arcade(world,camera,[wall],hits,[],hz=>tones.push(hz))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
const player=Object.seal({x:0,z:0,skin:6,yaw:0})
let pitch=0
function frame(dt){
 followCamera(camera,player,14,0,pitch,5.65,true,()=>false,()=>14)
 camera.updateMatrixWorld()
 fx.update(dt,player,14,0,true)
}
// A full mouse turn does not stop at a window edge. Pitch alone is clamped.
const spin=turn(0,0,4*Math.PI/.0029,2000)
close(spin.yaw,-4*Math.PI)
close(spin.pitch,1.2)
close(turn(0,0,0,-2000).pitch,-1.27)
close(turn(0,0,100,0,1,true).yaw,turn(0,0,100,0).yaw*.54)
close(turn(0,0,100,0,2).yaw,turn(0,0,100,0).yaw*2)
for(const yaw of [0,-Math.PI/2,2.39,spin.yaw]){
 const ahead=moveVector(yaw,0,1),right=moveVector(yaw,1,0)
 const back=moveVector(yaw,0,-1),diag=moveVector(yaw,-1,1)
 close(ahead.dx*right.dx+ahead.dz*right.dz,0)
 close(ahead.dx,-back.dx);close(ahead.dz,-back.dz)
 close(Math.hypot(diag.dx,diag.dz),1)
}
fx.equip(2)
for(const [i,[dx,dy]] of [[-154,-91],[154,-91],[-154,71],[154,71]].entries()){
 const view=turn(0,-.063,dx,dy)
 player.yaw=view.yaw;pitch=view.pitch
 // A quick press and release must still fire once, down the center line.
 fx.hold(true);fx.hold(false)
 frame(.01)
 const shotCamera=camera.clone()
 close(Math.sin(fx.bearing),-Math.sin(player.yaw))
 close(Math.cos(fx.bearing),-Math.cos(player.yaw))
 frame(1)
 assert.ok(hits[i].w>0)
 assert.equal(Math.sign(hits[i].x),Math.sign(dx))
 assert.equal(Math.sign(hits[i].y-16),-Math.sign(dy))
 const ndc=new T.Vector3().copy(hits[i]).project(shotCamera)
 close(ndc.x,0);close(ndc.y,0)
 close(player.x,0);close(player.z,0)
}
assert.equal(tones.filter(hz=>hz===115).length,4)
fx.hold(true);fx.cancel();frame(1)
assert.equal(hits[4].w,-1)
fx.equip(1)
fx.hold(true);frame(.02)
const a=fx.bearing
player.yaw+=.25;frame(.2);fx.hold(false);frame(.5)
assert.notEqual(fx.bearing,a)
assert.equal(tones.filter(hz=>hz===579).length,2)
fx.hold(true);fx.equip(0);frame(1)
assert.equal(tones.filter(hz=>hz===579).length,2)
console.log('Aim OK: mouse look, centered impacts, sensitivity, strafe, continuous fire, cancel and holster.')

// Use the shipped signs and their actual transforms. No WebGL context is needed.
const {addOutdoorSigns,inOpening}=game.exports
const {signs}=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync('assets/site.json.gz')))
const boards=[],scene=new T.Scene()
const ctx={fillRect(){},fillText(){},createLinearGradient(){return {addColorStop(){}}}}
global.document={createElement:()=>({getContext:()=>ctx})}
fx.reset()
addOutdoorSigns(scene,signs,boards,hits)
scene.updateMatrixWorld(true)
assert.equal(boards.length,signs.length)
const plaques=boards.filter((_,i)=>signs[i][6]===2)
assert.equal(plaques.length,2)
for(const sign of boards){
 const shader={...T.ShaderLib.basic,uniforms:{}}
 sign.material.onBeforeCompile(shader)
 assert.equal(shader.uniforms.hits.value,hits)
 assert.match(shader.vertexShader,/modelMatrix\*vec4\(transformed/)
 assert.match(shader.fragmentShader,/discard;/)
}
for(const sign of plaques){
 const normal=sign.getWorldDirection(new T.Vector3())
 const eye=sign.position.clone().addScaledVector(normal,20)
 const ray=new T.Raycaster(eye,normal.negate())
 const pick=()=>ray.intersectObjects(plaques,false).find(q=>!inOpening(q,hits))
 assert.equal(pick()?.object,sign)
 const {x,y,z}=sign.position
 hits[0].set(x,y,z,5.8)
 assert.equal(pick(),undefined,'no mirrored back face inside the gap')
 ray.ray.origin.x+=8
 assert.equal(pick()?.object,sign,'undamaged lettering stays visible')
 ray.ray.origin.x-=8
 fx.reset()
 assert.equal(pick()?.object,sign,'reset restores the plaque')
}
console.log('Sign checks passed for '+boards.length+' outdoor panels and both views of the gate.')

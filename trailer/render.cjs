// Run with Node and playwright-core in a desktop Edge environment.
// node Campus/trailer/render.cjs output-directory 1920 0 719 [comma-separated preview frames]
const path=require('path'),fs=require('fs')
const folder=path.resolve(process.argv[2]||'frames'),width=Number(process.argv[3]||1920)
const start=Number(process.argv[4]||0),end=Number(process.argv[5]||719)
const frames=process.argv[6]?process.argv[6].split(',').map(Number):Array.from({length:end-start+1},(_,i)=>i+start)
const root=path.join(__dirname,'..')
const deps=fs.existsSync(path.join(root,'node_modules/esbuild'))?path.join(root,'node_modules'):path.resolve(root,'../.build/node_modules')
const {chromium}=require(deps+'/playwright-core')
const bundle=require(deps+'/esbuild').buildSync({entryPoints:[path.join(__dirname,'sequence.js')],bundle:true,nodePaths:[deps],format:'iife',write:false,minify:true,legalComments:'none',target:['es2021']}).outputFiles[0].text
const site=fs.readFileSync(path.join(root,'assets/site.json.gz')).toString('base64')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--no-first-run','--disable-background-networking','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-renderer-backgrounding']})
 try{
  const page=await browser.newPage({viewport:{width,height:width*9/16}})
  page.on('pageerror',e=>console.log('ERROR',e.message))
  page.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,600))})
  await page.setContent('<!doctype html><meta charset="utf-8"><body style="margin:0"><canvas id="world"></canvas></body>')
  await page.evaluate(value=>{window.site64=value},site)
  await page.addScriptTag({content:bundle})
  await page.waitForFunction(()=>!!window.take||window.filmError,null,{timeout:90000})
  const error=await page.evaluate(()=>window.filmError)
  if(error)throw Error(error)
  fs.mkdirSync(folder,{recursive:true})
  const tick=Date.now()
  for(const i of frames){
   const bytes=await page.evaluate(i=>window.take(i),i)
   fs.writeFileSync(path.join(folder,String(i).padStart(4,'0')+'.jpg'),Buffer.from(bytes,'base64'))
   if(i%48===0)console.log('Frame',i,'elapsed',Math.round((Date.now()-tick)/1000))
  }
  console.log('Finished',frames.length,'frames')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

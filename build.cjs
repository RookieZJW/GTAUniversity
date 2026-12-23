const fs=require('fs'),path=require('path')
const modules=fs.existsSync(path.join(__dirname,'node_modules/three'))?'./node_modules':'../.build/node_modules'
const root=path.resolve(__dirname,modules)
process.chdir(__dirname)
const js=require(root+'/esbuild').buildSync({entryPoints:['src/game.js'],bundle:true,nodePaths:[root],format:'iife',write:false,minify:true,legalComments:'none',target:['es2021']}).outputFiles[0].text
const html=fs.readFileSync('src/shell.html','utf8').replace('__DATA__',fs.readFileSync('assets/site.json.gz').toString('base64')).replace('__GAME__',()=>js.replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync('GTA校园版.html',html)
fs.copyFileSync(root+'/three/LICENSE','vendor/Three-LICENSE.txt')
console.log('Built',html.length)

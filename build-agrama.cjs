const fs=require('fs')
const output=require('esbuild').buildSync({entryPoints:['diagrama.js'],loader:{'.wasm':'dataurl'},bundle:true,minify:true,write:false,platform:'browser'}).outputFiles[0].text
fs.writeFileSync('Diagrama-ATHIS.html',fs.readFileSync('diagrama-base.html','utf8').replace('/*APP*/',()=>output.replace(/<\/script/gi,'<\\/script')))
const p=JSON.parse(fs.readFileSync('package.json','utf8'))
if(!p.scripts.build.includes('build-agrama'))p.scripts.build+=' && node build-agrama.cjs'
fs.writeFileSync('package.json',JSON.stringify(p,null,2))
const html=fs.readFileSync('index.html','utf8')
if(!html.includes('Diagrama-ATHIS')&&!html.includes('openAthis'))fs.writeFileSync('index.html',html.replace('<button id=openPlan>', '<a class="btn" style="text-decoration:none" target="_blank" rel="noopener" href="Diagrama-ATHIS.html">Pranchas ATHIS</a><button id=openPlan>'))

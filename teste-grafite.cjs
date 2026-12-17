const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
async function run(){
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[]
 p.setDefaultTimeout(8000)
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 await p.goto(pathToFileURL(require('path').resolve('index.html')).href)
 const click=s=>p.locator(s).first().click()
 assert.equal(await p.locator('#steps4 button').count(),6)
 for(const s of ['#browser4','#view','#menu','#timeline','#topo']){
 const b=await p.locator(s).boundingBox();console.log(s,b);assert.ok(b.width>100&&b.height>30)
 }
 await p.fill('#busca','porta')
 await click('.leaf:visible button')
 assert.equal(await p.textContent('#nome4'),'Porta')
 await click('#solo');await click('#todos')
 await click('#hide4');await click('#todos')
 await p.selectOption('#fase4',{index:2})
 await click('#steps4 button:nth-child(2)')
 assert.equal(await p.textContent('#stage'),'Estrutura')
 await click('#openPlan');await click('#planDone')
 await click('#review');await click('#home')
 await click('#apresentar');await click('#tema')
 await click('#inicio');await click('#home')
 await p.setViewportSize({width:390,height:844})
 await click('#tl');await click('#fl');await click('#tr');await click('#fr')
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

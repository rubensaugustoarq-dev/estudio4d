const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
function modelo(ids){
 const start=`ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [CoordinationView]'),'2;1');
FILE_NAME('teste.ifc','2026-01-01T00:00:00',('A'),('A'),'Teste','Teste','');
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
#1=IFCCARTESIANPOINT((0.,0.,0.));
#2=IFCAXIS2PLACEMENT3D(#1,$,$);
#3=IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-5,#2,$);
#4=IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);
#5=IFCUNITASSIGNMENT((#4));
#6=IFCPROJECT('0000000000000000000099',$,'Teste',$,$,$,$,(#3),#5);
#7=IFCDIRECTION((0.,0.,1.));
#8=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,1.,1.);
#9=IFCEXTRUDEDAREASOLID(#8,#2,#7,2.);
#10=IFCSHAPEREPRESENTATION(#3,'Body','SweptSolid',(#9));
#11=IFCPRODUCTDEFINITIONSHAPE($,$,(#10));
`
 const text=start+ids.map(([id,x],i)=>{
 const k=20+4*i
 return `#${k}=IFCCARTESIANPOINT((${x}.,0.,0.));
#${k+1}=IFCAXIS2PLACEMENT3D(#${k},$,$);
#${k+2}=IFCLOCALPLACEMENT($,#${k+1});
#${k+3}=IFCWALL('${String(id).padStart(22,'0')}',$,'Parede',$,$,#${k+2},#11,$,$);
`
 }).join('')+'ENDSEC;\nEND-ISO-10303-21;'
 return Buffer.from(text)
}
async function run(){
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage()
 page.setDefaultTimeout(15000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 await page.goto(pathToFileURL(require('path').resolve('index.html')).href)
 const add=(selector,name,ids)=>page.setInputFiles(selector,{name,mimeType:'application/octet-stream',buffer:modelo(ids)})
 try{
 await add('#file','atual.ifc',[[1,0],[2,4],[3,6]])
 await page.waitForSelector('#rvAbrir')
 await add('#rvArquivo','anterior.ifc',[[4,8],[2,2],[1,0]])
 await page.waitForSelector('#rv[open] canvas')
 const labels=await page.locator('#rvFiltros button').allTextContents()
 console.log(labels)
 assert.deepEqual(labels,['Adicionado · 1','Removido · 1','Modificado · 1','Preservado · 1','Indeterminado · 0'])
 const btn=page.locator('#rvFiltros button').first()
 await btn.click()
 assert.equal(await btn.getAttribute('aria-pressed'),'false')
 const [csv]=await Promise.all([page.waitForEvent('download'),page.click('#rvCSV')])
 assert.equal(csv.suggestedFilename(),'revisoes-ifc.csv')
 await page.click('#rvFechar')
 await page.click('#home')
 await page.waitForSelector('#salvarE4D')
 assert.deepEqual(errors,[])
 }catch(e){console.error(await page.locator('body').innerText());throw e}
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

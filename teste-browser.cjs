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
#12=IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.);
#13=IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.);
#5=IFCUNITASSIGNMENT((#4,#12,#13));
#6=IFCPROJECT('0000000000000000000099',$,'Teste',$,$,$,$,(#3),#5);
#7=IFCDIRECTION((0.,0.,1.));
#8=IFCRECTANGLEPROFILEDEF(.AREA.,$,$,1.,1.);
#9=IFCEXTRUDEDAREASOLID(#8,#2,#7,2.);
#10=IFCSHAPEREPRESENTATION(#3,'Body','SweptSolid',(#9));
#11=IFCPRODUCTDEFINITIONSHAPE($,$,(#10));
#100=IFCPROPERTYSINGLEVALUE('FireRating',$,IFCLABEL('RF60'),$);
#101=IFCPROPERTYSET('0000000000000000000101',$,'Pset_WallCommon',$,(#100));
#102=IFCRELDEFINESBYPROPERTIES('0000000000000000000102',$,$,$,(#27),#101);
#103=IFCMATERIAL('Concreto',$,$);
#104=IFCRELASSOCIATESMATERIAL('0000000000000000000104',$,$,$,(#27),#103);
#105=IFCQUANTITYAREA('NetSideArea',$,$,2.5,$);
#106=IFCQUANTITYVOLUME('NetVolume',$,$,1.25,$);
#107=IFCELEMENTQUANTITY('0000000000000000000107',$,'Qto_WallBaseQuantities',$,$,(#105,#106));
#108=IFCRELDEFINESBYPROPERTIES('0000000000000000000108',$,$,$,(#27),#107);
#109=IFCWALLTYPE('0000000000000000000109',$,'Tipo A',$,$,$,$,$,$,.STANDARD.);
#110=IFCRELDEFINESBYTYPE('0000000000000000000110',$,$,$,(#27),#109);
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
 await add('#file','atual.ifc',[[1,0],[2,3],[3,6]])
 await page.waitForSelector('#rvAbrir')
 const plano=()=>page.locator('#rows select,#tasks input,#firstDay,#timed').evaluateAll(ns=>ns.map(n=>[n.value,n.checked]))
 const original=await plano()
 const canvas=page.locator('#view')
 const T=require('three')
 const medirTopo=async(dist)=>{
   const camera=new T.PerspectiveCamera(40,16/9,.01,500)
   const centro=new T.Vector3(0,1.55,0)
   camera.position.setFromSphericalCoords(dist,1.03,.56).add(centro)
   camera.lookAt(centro);camera.updateMatrixWorld()
   const b=await canvas.boundingBox()
   const ponto=async(x,z)=>{
     const v=new T.Vector3(x,2,z).multiplyScalar(10/Math.sqrt(54)).project(camera)
     await page.mouse.click(b.x+b.width*(1+v.x)/2,b.y+b.height*(1-v.y)/2)
   }
   const saida=()=>page.locator('#medResultado').textContent()
   await page.selectOption('#medModo','dist')
   await page.selectOption('#medUn','m')
   await ponto(-.46,-.46);await ponto(.46,-.46)
   console.log('Medição',dist,await saida(),await page.locator('#medAviso').textContent())
   assert.ok((await saida()).startsWith('Distância 1 m'))
   await page.selectOption('#medUn','mm')
   assert.ok((await saida()).includes('1.000 mm'))
   await page.selectOption('#medModo','area')
   await page.selectOption('#medUn','m')
   for(const [x,z] of [[-.46,-.46],[.46,-.46],[.46,.46],[-.46,.46]])await ponto(x,z)
   assert.equal(await saida(),'Área 1 m²\nPerímetro 4 m')
   assert.equal(await page.locator('#cotasIFC polygon').count(),1)
   await page.click('#medVoltar')
   assert.ok((await saida()).includes('0,5 m²'))
   await page.keyboard.press('Escape')
   assert.equal(await page.locator('#cotasIFC circle').count(),0)
 }
 const pixels=()=>canvas.evaluate(c=>{
   const tmp=document.createElement('canvas')
   tmp.width=tmp.height=12
   const ctx=tmp.getContext('2d')
   ctx.drawImage(c,c.width/2-6,c.height/2-6,12,12,0,0,12,12)
   return [...ctx.getImageData(0,0,12,12).data]
 })
 await page.click('#caixaIFC summary')
 const alterar=async (id,v)=>page.locator('#corte'+id).evaluate((el,n)=>{
   el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))
 },v)
 for(const modo of ['real','sketch']){
   await page.selectOption('#modo',modo)
   const antes=await pixels()
   await page.click('#corteMeio')
   assert.match(await page.locator('#corteEixos output').nth(2).textContent(),/0 m – 1 m/)
   await page.getByRole('button',{name:'Inverter corte Z'}).click()
   assert.equal(await page.inputValue('#corteZ0'),'500')
   await page.click('#corteReset')
   await alterar('X1',300)
   const cortado=await pixels()
   assert.notDeepEqual(cortado,antes)
   await canvas.click()
   assert.equal(await page.locator('#insDados div').count(),0)
   await page.getByRole('button',{name:'Inverter corte X'}).click()
   await canvas.click()
   assert.ok((await page.locator('#insDados').textContent()).includes('0000000000000000000002'))
   await page.click('#insTudo')
   await alterar('Y0',500)
   await page.selectOption('#medModo','dist')
   await page.uncheck('#medSnap')
   await canvas.click()
   assert.equal(await page.locator('#cotasIFC circle').count(),1)
   await alterar('Y1',700)
   assert.equal(await page.locator('#cotasIFC circle').count(),0)
   await canvas.click()
   assert.equal(await page.locator('#cotasIFC circle').count(),0)
   await page.check('#medSnap')
   await page.click('#medFim')
   await page.click('#corteReset')
   assert.deepEqual(await pixels(),antes)
   assert.deepEqual(await plano(),original)
   console.log('Caixa de corte validada',modo)
 }
 await page.click('#caixaIFC summary')
 await page.selectOption('#modo','real')
 await medirTopo(15)
 await page.click('#plus')
 await page.selectOption('#modo','sketch')
 await medirTopo(12)
 await page.click('#reset')
 await page.selectOption('#modo','real')
 assert.deepEqual(await plano(),original)
 for(const modo of ['real','sketch']){
   await page.selectOption('#modo',modo)
   await canvas.click()
   await page.waitForSelector('#insDados div')
   const props=await page.locator('#insDados').textContent()
   console.log('Inspeção',modo,props)
   for(const v of ['0000000000000000000002','IFCWALL','Tipo A','Concreto','FireRating','RF60','NetSideArea','2.5','NetVolume','1.25','Paredes'])assert.ok(props.includes(v),v)
   await page.click('#insIsolar')
   await page.click('#insOcultar')
   await canvas.click()
   assert.equal(await page.locator('#insDados div').count(),0)
   await page.click('#insTudo')
   assert.deepEqual(await plano(),original)
 }
 await page.selectOption('#modo','real')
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
 await page.setInputFiles('#file',[
   {name:'ARQ.ifc',mimeType:'application/octet-stream',buffer:modelo([[1,0],[2,3],[3,6]])},
   {name:'EST.ifc',mimeType:'application/octet-stream',buffer:modelo([[4,0],[5,1],[6,6]])}
 ])
 const contagem=page.locator('#contagemIFC')
 const conferir=async texto=>page.getByText(texto,{exact:true}).waitFor({state:'visible',timeout:5000})
 await conferir('6 de 6 elementos · 6 visíveis no filtro')
 const antes=await plano()
 await page.click('#disciplinasIFC summary')
 await page.locator('#fontesIFC select').nth(0).selectOption('Arquitetura')
 await page.locator('#fontesIFC select').nth(1).selectOption('Estrutura')
 for(const nome of ['Arquitetura','ARQ.ifc','Sem pavimento','IFCWALL']){
   await page.locator('#ramosIFC').getByRole('button',{name:nome,exact:true}).click()
 }
 await page.getByLabel('Visibilidade de IFCWALL',{exact:true}).selectOption('ocultar')
 assert.equal(await contagem.textContent(),'6 de 6 elementos · 3 visíveis no filtro')
 await canvas.click()
 assert.equal(await page.locator('#insDados div').count(),0)
 await page.getByLabel('Visibilidade de IFCWALL',{exact:true}).selectOption('mostrar')
 await canvas.click()
 assert.ok((await page.locator('#insDados').textContent()).includes('ARQ.ifc'))
 await page.fill('#buscarIFC','arquitetura tipo A')
 await conferir('1 de 6 elementos · 1 visível no filtro')
 await page.click('#isolarBusca')
 await page.fill('#buscarIFC','')
 await conferir('6 de 6 elementos · 1 visível no filtro')
 await page.selectOption('#modo','sketch')
 await canvas.click()
 assert.ok((await page.locator('#insDados').textContent()).includes('0000000000000000000002'))
 await page.click('#restaurarIFC')
 await conferir('6 de 6 elementos · 6 visíveis no filtro')
 assert.deepEqual(await plano(),antes)
 console.log('Árvore IFC validada com dois modelos')
 await page.click('#abrirQto')
 const tot=()=>page.locator('#qTotais').textContent()
 const lista=()=>page.locator('#qLista').innerText()
 console.log('QTO',await tot(),await lista())
 assert.equal(await tot(),'6 elementos · 1 grupo · 4 com pendência')
 assert.ok((await lista()).includes('5 m²')&&(await lista()).includes('2,5 m³'))
 await page.selectOption('#qGrupo','arquivo')
 assert.ok((await tot()).includes('2 grupos'))
 await page.fill('#qBusca','ARQ.ifc')
 await page.getByText('3 elementos · 1 grupo · 2 com pendência',{exact:true}).waitFor()
 for(const id of ['qResumo','qDetalhe']){
   const [d]=await Promise.all([page.waitForEvent('download'),page.click('#'+id)])
   const csv=require('node:fs').readFileSync(await d.path(),'utf8')
   assert.ok(csv.includes('ARQ.ifc')&&!csv.includes('EST.ifc')&&csv.includes('NetSideArea'))
   if(id==='qDetalhe')assert.ok(csv.includes('0000000000000000000002')&&csv.includes('Sem quantitativos'))
 }
 await page.check('#qPend')
 assert.ok((await tot()).startsWith('2 elementos'))
 await page.click('#qFechar')
 assert.deepEqual(await plano(),antes)
 const mm=modelo([[1,0],[2,3000],[3,6000]]).toString().replace('$,.METRE.','.MILLI.,.METRE.').replace('$,1.,1.);','$,1000.,1000.);').replace('#7,2.);','#7,2000.);')
 await page.setInputFiles('#file',{name:'milimetros.ifc',mimeType:'application/octet-stream',buffer:Buffer.from(mm)})
 await page.getByText('milimetros.ifc',{exact:true}).first().waitFor({state:'attached'})
 await page.selectOption('#modo','real')
 await medirTopo(15)
 const abrirPares=async()=>{
   await page.setInputFiles('#file',[
     {name:'Arquitetura.ifc',mimeType:'application/octet-stream',buffer:modelo([[1,0],[2,3],[3,6]])},
     {name:'Estrutura.ifc',mimeType:'application/octet-stream',buffer:modelo([[4,0],[5,1],[6,6]])}])
   await page.locator('#intake').getByText(/Arquitetura.ifc/).first().waitFor({state:'attached'})
 }
 await abrirPares()
 await page.click('#regrasBIM summary')
 await page.locator('#paresBIM label:visible input').uncheck()
 await page.click('#scan')
 assert.match(await page.locator('#avisoBIM').textContent(),/Escolha/)
 await page.locator('#paresBIM label:visible input').check()
 await page.fill('#minBIM','1001')
 await page.click('#scan')
 await page.getByText('0 possíveis interferências',{exact:true}).waitFor()
 const verificar=async()=>{
   await page.click('#scan')
   await page.getByText('2 possíveis interferências',{exact:true}).waitFor()
 }
 await page.fill('#minBIM','1')
 await verificar()
 await page.selectOption('#grauBIM','Alta')
 await page.selectOption('#estadoBIM','Em análise')
 await page.fill('#pessoaBIM','Equipe BIM')
 await page.fill('#notaBIM','Conferir A & B')
 await page.click('#fotoBIM')
 await page.waitForSelector('#previaBIM')
 const baixar=async id=>{
   const [d]=await Promise.all([page.waitForEvent('download'),page.click('#'+id)])
   return require('node:fs').readFileSync(await d.path())
 }
 const png=await baixar('pngBIM')
 assert.equal(png.subarray(1,4).toString(),'PNG')
 assert.ok((await baixar('report')).toString().includes('Equipe BIM'))
 const pdf=await require('pdf-lib').PDFDocument.load(await baixar('pdfBIM'))
 assert.equal(pdf.getPageCount(),2)
 const zip=require('fflate').unzipSync(await baixar('bcfBIM'))
 const xmlFiles=Object.keys(zip).filter(p=>!p.endsWith('.png'))
 assert.equal(xmlFiles.length,5)
 assert.equal(Object.keys(zip).filter(k=>k.endsWith('snapshot.png')).length,1)
 const xmls=xmlFiles.map(p=>Buffer.from(zip[p]).toString())
 assert.ok(xmls.some(x=>x.includes('Conferir A &amp; B')))
 assert.ok(await page.evaluate(xs=>xs.every(x=>!new DOMParser().parseFromString(x,'application/xml').querySelector('parsererror')),xmls))
 await page.reload()
 await abrirPares()
 await verificar()
 assert.equal(await page.inputValue('#estadoBIM'),'Em análise')
 assert.equal(await page.inputValue('#grauBIM'),'Alta')
 assert.equal(await page.inputValue('#notaBIM'),'Conferir A & B')
 console.log('Central BIM validada: matriz, limite, captura, CSV, PDF, BCF e reabertura')
 assert.deepEqual(errors,[])
 }catch(e){console.error(await page.locator('body').innerText());throw e}
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

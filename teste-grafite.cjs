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
 const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[]
 p.setDefaultTimeout(20000)
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 await p.goto(pathToFileURL(require('path').resolve('index.html')).href)
 const click=s=>p.locator(s).first().click()
 assert.equal(await p.locator('#steps4 button').count(),6)
 for(const s of ['#browser4','#view','#menu','#timeline','#topo']){
 const b=await p.locator(s).boundingBox();console.log(s,b);assert.ok(b.width>100&&b.height>30)
 }
 await click('#abrirPBR')
 assert.equal(await p.locator('#catalogo button').count(),8)
 const foto=()=>p.locator('#vistaPBR').evaluate(c=>c.toDataURL().slice(-8000))
 const antes=await foto()
 await click('[data-pbr=wood]')
 assert.notEqual(await foto(),antes)
 await p.selectOption('#formaPBR',{index:1})
 await p.selectOption('#luzPBR',{index:2})
 await click('#giroPBR');await click('#giroPBR')
 await p.fill('#prug','73')
 await p.fill('#prep','2')
 await click('#usarPBR')
 await click('#abrirPBR')
 assert.equal(await p.inputValue('#prug'),'73')
 assert.equal(await p.inputValue('#prep'),'2')
 await click('#originalPBR')
 await click('#abrirPBR')
 assert.equal(await p.textContent('#nomePBR'),'Pintura fosca')
 await p.setViewportSize({width:390,height:844})
 await p.selectOption('#formaPBR',{index:2})
 assert.ok(await p.locator('#labPBR').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
 await click('#sairPBR')
 await p.setViewportSize({width:1440,height:900})
 await click('#blocosLab summary')
 await click('#tiposLab button')
 await p.locator('#view').click({position:{x:110,y:310}})
 assert.equal(await p.locator('#instLab option').count(),1)
 await click('#tirarLab')
 const glb=await p.evaluate(()=>{
 const json={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[1,1,0]}],bufferViews:[{buffer:0,byteLength:36}],buffers:[{byteLength:36}]}
 let str=JSON.stringify(json);while(str.length%4)str+=' '
 const data=new Uint8Array(28+str.length+36)
 new Uint32Array(data.buffer,0,5).set([0x46546c67,2,data.length,str.length,0x4e4f534a])
 data.set(new TextEncoder().encode(str),20)
 new Uint32Array(data.buffer,20+str.length,2).set([36,0x004e4942])
 new Float32Array(data.buffer,28+str.length,9).set([0,0,0,1,0,0,0,1,0]);return Array.from(data)
 })
 await p.setInputFiles('#glbLab',{name:'bloco.glb',mimeType:'model/gltf-binary',buffer:Buffer.from(glb)})
 await p.waitForSelector('#editarLab')
 assert.ok((await p.textContent('#instLab')).includes('bloco.glb'))
 assert.equal(await p.textContent('#title'),'Casa Alameda')
 await click('#tirarLab')
 assert.equal(await p.locator('#instLab option').count(),0)
 await click('#abrirPBR')
 await click('#mpLab')
 const fotoLocal=await p.locator('#vistaPBR').screenshot()
 for(const canal of ['map','roughnessMap','aoMap','displacementMap','normalMap','metalnessMap']){
 await p.setInputFiles('#file'+canal,{name:canal+'.png',mimeType:'image/png',buffer:fotoLocal})
 await p.waitForSelector('#del'+canal)
 }
 await click('#gravarLab summary')
 await p.fill('#nomeLab','Teste gravado')
 await click('#salvarLab')
 await p.waitForSelector('#avisoLab:text("Salvo neste navegador")')
 await click('#favLab')
 await p.reload()
 await click('#abrirPBR')
 await p.selectOption('#filtrarLab',{label:'Favoritos'})
 await click('#catalogo button:visible')
 await p.waitForSelector('#nomePBR:text("Teste gravado")')
 await click('#mpLab')
 assert.equal(await p.locator('.canalLab button:visible').count(),12)
 await click('#sairPBR')
 await click('.leaf button[title="Pilar -3 / -2"]')
 await click('#abrirPBR')
 assert.match(await p.textContent('#qtdLab'),/4 peças/)
 await p.check('#simLab')
 await click('#usarPBR')
 await p.keyboard.press('/')
 assert.ok(await p.locator('#busca').evaluate(e=>e===document.activeElement))
 await p.fill('#busca','zzzzzz')
 assert.equal(await p.textContent('#resultado4'),'Nenhum elemento encontrado')
 await p.fill('#busca','porta')
 await click('.leaf:visible button')
 assert.equal(await p.textContent('#nome4'),'Porta')
 await p.waitForSelector('#moldura')
 await click('#foco4')
 assert.ok(!(await p.isVisible('#menu')))
 await p.keyboard.press('Escape')
 assert.ok(await p.isVisible('#menu'))
 await click('#steps4 button:first-child')
 await click('#irEtapa')
 assert.equal(await p.textContent('#stage'),'Esquadrias')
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
 await p.setViewportSize({width:1280,height:800})
 await p.setInputFiles('#file',{name:'projeto.ifc',mimeType:'application/octet-stream',buffer:modelo([[1,0],[2,3],[3,6]])})
 await p.waitForSelector('body.review')
 await click('#ifcRever')
 await p.waitForSelector('.ifcLinha')
 assert.match(await p.textContent('#ifcResumo'),/1 com material/)
 const concreto=p.getByLabel('Acabamento para Concreto em projeto.ifc',{exact:true})
 assert.equal(await concreto.inputValue(),'stone')
 assert.equal(await p.locator('.ifcLinha').filter({hasText:'Sem material'}).locator('select').inputValue(),'')
 await p.check('#ifcLembrar')
 await concreto.selectOption('plaster')
 await click('#ifcAplicar')
 await p.waitForSelector('body:not(.review)')
 await click('#ifcModelo')
 await p.waitForSelector('.ifcLinha')
 assert.equal(await concreto.inputValue(),'plaster')
 await click('#ifcUndo')
 assert.equal(await p.locator('.leaf').count(),3)
 await click('#solo');await click('#todos')
 await p.selectOption('#modo','sketch')
 await click('#hide4');await click('#todos')
 await click('#abrirPBR');assert.equal(await p.inputValue('#filtrarLab'),'Todos');await click('[data-pbr=stone]');await click('#usarPBR')
 assert.equal(await p.inputValue('#modo'),'real')
 await click('#abrirPBR');await click('#originalPBR')
 const extra=modelo([[1,0],[2,3],[3,6]]).toString().replace('(#27),#109','(#23),#109').replace('#20=IFCCARTESIANPOINT',`
#120=IFCMATERIAL('Freijo',$,$);
#121=IFCRELASSOCIATESMATERIAL('0000000000000000000121',$,$,$,(#109),#120);
#122=IFCMATERIALLAYER(#103,0.12,$,$,$,$,$);
#123=IFCMATERIALLAYER(#120,0.02,$,$,$,$,$);
#124=IFCMATERIALLAYERSET((#122,#123),'Composto',$);
#125=IFCMATERIALLAYERSETUSAGE(#124,.AXIS2.,.POSITIVE.,0.,$);
#126=IFCRELASSOCIATESMATERIAL('0000000000000000000126',$,$,$,(#31),#125);
#20=IFCCARTESIANPOINT`)
 await p.setInputFiles('#file',{name:'camadas.ifc',mimeType:'application/octet-stream',buffer:Buffer.from(extra)})
 await p.waitForSelector('body.review')
 await click('#ifcRever')
 await p.waitForSelector('.ifcLinha')
 const linha=t=>p.locator('.ifcLinha').filter({has:p.locator('small').filter({hasText:t})}).locator('select')
 assert.equal(await linha('Tipo').inputValue(),'wood')
 assert.equal(await linha('Composto').inputValue(),'')
 assert.equal(await linha('Preferência local').inputValue(),'plaster')
 await p.setViewportSize({width:390,height:844})
 assert.ok(await p.locator('#ifcLab').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
 await click('#ifcLimpar')
 assert.ok(await p.isDisabled('#ifcAplicar'))
 await click('#ifcFechar')
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

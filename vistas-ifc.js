import {contextMeshes,underlay} from './contexto'
import {isBeta,betaList,overlay} from './perfil-beta'
import * as T from 'three'
import {readIFC} from './bim'
import {templates} from './padrao'
const $=id=>document.getElementById(id)
const labels={bath:'Banheiro em planta',bathSide:'Banheiro · Lavatório',bathDoor:'Banheiro · Porta',bathEnd:'Banheiro · Fundo',bathFront:'Banheiro · Frente',site:'Implantação',plan:'Planta baixa',top:'Vista superior',front:'Fachada frontal',back:'Fachada posterior',left:'Fachada lateral esquerda',right:'Fachada lateral direita',a:'Corte A–A',b:'Corte B–B',iso:'Isométrica',doors:'Portas e janelas',door:'Portas',window:'Janelas',power:'Pontos elétricos',light:'Iluminação',pipe:'Rede em planta',pipeIso:'Rede isométrica'}
const mappings={
 existing:{'1.3':'plan','1.7':'b','1.8':'back','1.9':'left','1.10':'front','1.11':'right','1.12':'a','1.15':'doors'},
 proposal:{'1.2':'plan','2.1':'top','2.10':'door','2.11':'window','2.12':'iso'},
 power:{'3.1':'power','3.9':'light'},
 sewer:{'4.5':'pipe','4.6':'pipeIso'},
 water:{'5.4':'pipe','5.5':'pipeIso'}
}
const defaults=templates().flatMap(s=>s.blocks)
const pause=()=>new Promise(done=>setTimeout(done,10))
let renderer
function dispose(root){
 root?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
}
function table(meshes,kind){
 const unique=new Map(meshes.map(o=>[o.item,o.ifcClass]))
 const categories=kind==='doors'?['DOOR','WINDOW']:[kind.toUpperCase()]
 const rows=categories.map(c=>[c,[...unique.values()].filter(x=>x==='IFC'+c||x==='IFC'+c+'STANDARDCASE').length]).filter(r=>r[1])
 if(!rows.length)return null
 return {note:rows.map(([c,n])=>(c==='DOOR'?'Portas':'Janelas')+'   ·   '+n+' un.').join('\n'),scale:'Contagem por entidade no arquivo'}
}
function classify(o,kind){
 const c=o.ifcClass
 if(kind==='light')return /LIGHTFIXTURE|LAMP/.test(c)
 if(kind==='power')return /OUTLET|SWITCHINGDEVICE|ELECTRIC|CABLE|JUNCTIONBOX|DISTRIBUTIONBOARD/.test(c)
 if(kind.startsWith('pipe'))return /PIPE|VALVE|SANITARYTERMINAL|WASTETERMINAL|PUMP|TANK|FLOWSEGMENT|FLOWFITTING/.test(c)
 return !/^IFC(SITE|GEOGRAPHICELEMENT|VIRTUALELEMENT|ANNOTATION|GRID|BUILDINGSTOREY)$/.test(c)
}
const vec=(...args)=>new T.Vector3(...args)
function sectionLines(list,plane,camera,ctx,w,h){
 const verts=[vec(),vec(),vec()],temp=vec(),bounds=new T.Box3();let segments=0
 ctx.lineWidth=Math.max(2,w/640);ctx.lineJoin='round';ctx.lineCap='round'
 for(const o of list){
 bounds.setFromObject(o)
 if(!bounds.intersectsPlane(plane))continue
 const g=o.geometry,pos=g.attributes.position,index=g.index
 ctx.beginPath()
 for(let i=0;i<(index?.count??pos.count);i+=3){
 for(let j=0;j<3;j++)verts[j].fromBufferAttribute(pos,index?index.getX(i+j):i+j).applyMatrix4(o.matrixWorld)
 let started=false
 for(let j=0;j<3;j++){
 const p=verts[j],q=verts[(j+1)%3],a=plane.distanceToPoint(p),b=plane.distanceToPoint(q)
 if((a>0)===(b>0))continue
 temp.lerpVectors(p,q,a/(a-b)).project(camera)
 const u=(1+temp.x)*w/2,v=(1-temp.y)*h/2
 if(started){ctx.lineTo(u,v);segments++}else ctx.moveTo(u,v)
 started=true
 }
 }
 ctx.strokeStyle=/WINDOW/.test(o.ifcClass)?'#0d87a0':/DOOR/.test(o.ifcClass)?'#9e5725':'#122f36';ctx.stroke()
 }
 return segments
}
function drawing(root,kind,opt,block){
 const beta=isBeta(root)
 if(['door','doors','window'].includes(kind))return table(beta?betaList(root,kind):root.children,kind)
 const bath=beta&&kind.startsWith("bath")
 if(bath)kind=({bath:"plan",bathSide:"right",bathDoor:"left",bathEnd:"front",bathFront:"back"})[kind]
 const iso=['iso','pipeIso'].includes(kind),cut=['a','b','plan'].includes(kind),top=['top','site','plan','power','light','pipe'].includes(kind)
 const network=['power','light','pipe','pipeIso'].includes(kind)
 const list=beta?betaList(root,kind,opt.role):root.children.filter(o=>classify(o,kind)&&(!network||kind==='pipeIso'||!opt.place||!o.place||o.place===opt.place))
 if(!list.length)return null
 const scene=new T.Scene(),objs=[],box=new T.Box3()
 root.updateMatrixWorld(true)
 for(const original of list){
 const o=new T.Mesh(original.geometry)
 o.matrixAutoUpdate=false;o.matrix.makeRotationY(-opt.rotation).multiply(original.matrixWorld)
 o.ifcClass=original.ifcClass;o.updateMatrixWorld(true)
 box.expandByObject(o);objs.push(o)
 }
 if(box.isEmpty())return null
 if(bath){
 box.min.set(-.15,-.08,-9.28);box.max.set(1.68,2.95,-5.92)
 }
 const base=network?contextMeshes(beta?betaList(root,'plan'):root.children.filter(o=>!opt.place||!o.place||o.place===opt.place),opt.rotation):[]
 base.forEach(o=>box.expandByObject(o))
 const center=box.getCenter(vec()),size=box.getSize(vec()),span=size.length()
 if(!Number.isFinite(span)||span<=0)return null
 const direction=top?vec(0,1,0):iso?vec(1,.9,1):kind==='back'?vec(0,0,-1):kind==='left'?vec(-1,0,0):['b','right'].includes(kind)?vec(1,0,0):vec(0,0,1)
 const up=top?vec(0,0,-1):vec(0,1,0),across=vec().crossVectors(up,direction).normalize(),vertical=vec().crossVectors(direction,across).normalize()
 const extent=v=>size.x*Math.abs(v.x)+size.y*Math.abs(v.y)+size.z*Math.abs(v.z)
 const margin=kind==='plan'?Math.max(size.x,size.z)*.078:Math.max(extent(across),extent(vertical))*.032
 const sx=Math.max(.1,extent(across))+margin*2,sy=Math.max(.1,extent(vertical))+margin*2
 const camera=new T.OrthographicCamera(-sx/2,sx/2,sy/2,-sy/2,.001,span*8+5)
 camera.up.copy(up);camera.position.copy(center).addScaledVector(direction.normalize(),span*2+1);camera.lookAt(center);camera.updateMatrixWorld()
 const plane=kind==='plan'?new T.Plane(vec(0,-1,0),opt.level):kind==='a'?new T.Plane(vec(0,0,-1),box.min.z+size.z*opt.a):kind==='b'?new T.Plane(vec(-1,0,0),box.min.x+size.x*opt.b):null
 const pixels=Math.min(2300,Math.max(1100,Math.round(Math.max(block.w,block.h)*8)))
 const w=Math.max(16,Math.round(pixels*sx/Math.max(sx,sy))),h=Math.max(16,Math.round(pixels*sy/Math.max(sx,sy)))
 renderer??=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false})
 renderer.setSize(w,h,false);renderer.setClearColor(0xffffff)
 renderer.clippingPlanes=plane?[plane]:[]
 if(bath){
 renderer.clippingPlanes.push(new T.Plane(vec(1,0,0),.15),new T.Plane(vec(-1,0,0),1.68),new T.Plane(vec(0,0,1),9.28),new T.Plane(vec(0,0,-1),5.92))
 if(!plane)renderer.clippingPlanes.push(new T.Plane(direction.clone().negate(),center.dot(direction)+extent(direction)/2-.21))
 }
 scene.add(new T.HemisphereLight(0xffffff,0xe2edef,1.85))
 const sun=new T.DirectionalLight(0xfff3dc,1.75);sun.position.set(4,8,6);scene.add(sun)
 const lines=new T.LineBasicMaterial({color:cut?0x73868b:0x30454b,transparent:true,opacity:cut?.58:.9})
 const materials=new Map()
 for(const o of objs){
 const c=o.ifcClass,color=network?(opt.role==='sewer'?0x954827:opt.role==='water'?0x0d65b8:0xc27419):/WINDOW|GLASS|CURTAIN/.test(c)?0x71afc3:/DOOR/.test(c)?0xb6895d:/ROOF/.test(c)?0x688589:cut?0xefefed:0xd9e3df
 if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}))
 o.material=materials.get(color)
 scene.add(o)
 if((o.geometry.index?.count??0)<70000){
 o.geometry.userData.edges??=new T.EdgesGeometry(o.geometry,28)
 o.add(new T.LineSegments(o.geometry.userData.edges,lines))
 }
 }
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 const ctx=cv.getContext('2d')
 if(base.length)underlay(ctx,renderer,camera,w,h,base,iso,opt.level,beta)
 renderer.render(scene,camera)
 ctx.save()
 if(base.length)ctx.globalCompositeOperation='multiply'
 ctx.drawImage(renderer.domElement,0,0)
 ctx.restore()
 lines.dispose();materials.forEach(m=>m.dispose())
 if(plane&&!sectionLines(objs,plane,camera,ctx,w,h))return null
 if(beta&&base.length)overlay(ctx,[],list,camera,w,h,kind)
 if(!bath&&kind==='plan'&&opt.lines){
 const x0=margin*w/sx,x1=w-x0,y0=margin*h/sy,y1=h-y0
 const X=x0+opt.b*(x1-x0),Y=y0+opt.a*(y1-y0),rad=Math.min(x0,y0)*.29
 ctx.strokeStyle='#0e664e';ctx.fillStyle='#0e664e';ctx.lineWidth=Math.max(2,rad*.09)
 ctx.setLineDash([rad*1.6,rad*.5,rad*.3,rad*.5]);ctx.beginPath()
 ctx.moveTo(x0*.5,Y);ctx.lineTo(w-x0*.5,Y);ctx.moveTo(X,y0*.5);ctx.lineTo(X,h-y0*.5);ctx.stroke()
 ctx.setLineDash([]);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+rad*1.15+'px Arial'
 for(const [x,y,l] of [[x0*.5,Y,'A'],[w-x0*.5,Y,'A'],[X,y0*.5,'B'],[X,h-y0*.5,'B']]){
 ctx.fillStyle='white';ctx.beginPath();ctx.arc(x,y,rad,0,2*Math.PI);ctx.fill();ctx.stroke();ctx.fillStyle='#0e664e';ctx.fillText(l,x,y)
 }
 }
 const legend=bath?'Banheiro':kind==='plan'?'Cota '+opt.level.toFixed(2)+' m':kind==='a'?'Profundidade '+Math.round(opt.a*100)+'%':kind==='b'?'Largura '+Math.round(opt.b*100)+'%':labels[kind]
 return {img:cv.toDataURL('image/png'),scale:legend+' · Sem escala',note:'',metric:iso?null:{sx,sy,legend}}
}
export function connectIFC(api){
 const box=$('ifcBox'),status=s=>$('ifcStatus').textContent=s
 let root,files=[],targets=[],busy=false
 for(const [k,v] of Object.entries(labels))if(!k.startsWith('bath'))$('ifcView').add(new Option(v,k))
 const role=()=>$('ifcRole').value
 function options(){
 const one=$('ifcApply').value==='one'
 $('oneView').hidden=!one
 targets=[]
 $('ifcList').replaceChildren()
 if(!root)return
 const pages=api.state().pages
 pages.forEach((sh,p)=>sh.blocks.forEach((b,j)=>{
 const id=b.slot||defaults.find(o=>o.label===b.label)?.slot
 const bathSlot=isBeta(root)&&role()==='proposal'&&({'2.2':'bathSide','2.3':'bathDoor','2.4':'bathEnd','2.5':'bath','2.7':'bathFront'})[id]
 const k=one?(b===api.active()?$('ifcView').value:null):bathSlot||(isBeta(root)&&id==='1.1'&&role()==='existing'?'site':mappings[role()][id])
 if(!k)return
 const locked=!!(b.img||b.note)&&!(b.generated&&$('ifcUpdate').checked)
 const label=document.createElement('label'),ch=document.createElement('input')
 ch.type='checkbox';ch.disabled=locked;ch.checked=!locked
 label.append(ch,' ARQ 0'+(p+1)+' · '+String(j+1).padStart(2,'0')+'  '+b.label+'  ←  '+labels[k]+(locked?' (preservado)':''))
 $('ifcList').append(label);targets.push({k,p,b,ch})
 }))
 $('ifcRun').disabled=!targets.some(t=>!t.ch.disabled)
 }
 function level(){
 const report=root.reports[0],n=report.niveis[+$('ifcFloor').value]
 let base=n?.cota
 if(base==null){
 const bb=new T.Box3()
 for(const o of root.children)if(!n||o.place===n.nome)bb.expandByObject(o)
 base=bb.isEmpty()?new T.Box3().setFromObject(root).min.y:bb.min.y
 }
 $('ifcLevel').value=(base+1.2).toFixed(3)
 }
 function show(){if(!box.open)box.showModal()}
 async function load(){
 if(busy)return
 const f=files[+$('ifcFile').value];if(!f)return
 busy=true
 $('ifcRun').disabled=true;$('ifcFile').disabled=true;$('ifcInput').disabled=true
 status('Lendo '+f.name+'…');await pause()
 try{
 root?.children.forEach(o=>o.geometry.userData.edges?.dispose());dispose(root);root=null
 root=await readIFC([f])
 const report=root.reports[0]
 const beta=isBeta(root)
 $('ifcFront').disabled=beta
 if(beta)$('ifcFront').value='0'
 $('ifcFloor').replaceChildren()
 report.niveis.forEach((n,i)=>$('ifcFloor').add(new Option(n.nome+(n.cota!=null?' · '+n.cota.toFixed(2)+' m':''),i)))
 if(!report.niveis.length)$('ifcFloor').add(new Option('Sem nível · confira a cota','0'))
 status([beta?'Perfil beta RV00 · residência isolada por posição, redes por nome, frente −Y. Dados mistos a conferir.':'',report.esquema,report.elementos+' elementos',report.unidade,...report.avisos,'Confira a cota absoluta da planta.'].join(' · '))
 level();options()
 }catch(e){status(e.message);$('ifcList').replaceChildren()}
 finally{busy=false;$('ifcFile').disabled=false;$('ifcInput').disabled=false}
 }
 function receive(batch){
 if(busy||!batch.length)return
 files=batch;show();$('ifcFile').replaceChildren(...files.map((f,i)=>new Option(f.name,i)));load()
 }
 window.addEventListener('message',e=>{
 if(parent!==window&&e.source===parent&&e.data?.action==='estudio-ifc'&&Array.isArray(e.data.files)&&e.data.files.every(f=>f instanceof File))receive(e.data.files)
 })
 $('ifcInput').onchange=e=>{receive([...e.target.files]);e.target.value=''}
 $('ifcStart').onclick=()=>{show();options()}
 $('ifcFile').onchange=load;$('ifcFloor').onchange=level
 for(const k of ['ifcRole','ifcView','ifcApply','ifcUpdate'])$(k).onchange=options
 $('ifcClose').onclick=$('ifcBack').onclick=()=>{if(!busy)box.close()}
 box.oncancel=e=>{if(busy)e.preventDefault()}
 $('ifcRun').onclick=async()=>{
 if(busy||!root)return
 const selected=targets.filter(t=>t.ch.checked&&!t.ch.disabled)
 if(!selected.length)return status('Marque ao menos um destino livre.')
 const opt={level:$('ifcLevel').valueAsNumber,lines:$('ifcMarks').checked,rotation:+$('ifcFront').value*Math.PI/180,a:$('ifcA').valueAsNumber/100,b:$('ifcB').valueAsNumber/100,role:role(),place:root.reports[0].niveis[+$('ifcFloor').value]?.nome}
 if(!Number.isFinite(opt.level)||![opt.a,opt.b].every(n=>n>0&&n<1))return status('Confira as cotas e os percentuais.')
 const changes=[],skipped=[]
 busy=true;box.inert=true
 try{
 for(const t of selected){
 status('Gerando '+labels[t.k]+'…');await pause()
 const data=drawing(root,t.k,opt,t.b)
 if(data)changes.push({...t,data})
 else skipped.push(labels[t.k])
 }
 if(changes.length){
 api.backup()
 for(const {b,k,data} of changes){
 delete b.pdf;delete b.img;delete b.metric
 Object.assign(b,data,{actual:false,generated:{file:root.reports[0].arquivo,view:k,...opt}})
 if(k==='plan')b.label=opt.role==='proposal'?'Planta da proposta':'Levantamento · '+(opt.place||'Nível selecionado')
 if(k.startsWith('bath'))b.label=labels[k]
 if(isBeta(root)&&k==='site')b.label='Implantação · Modelo RV00'
 if(k==='top')b.label='Cobertura · Vista superior'
 if($('ifcApply').value==='one')b.label=labels[k]
 }
 api.choose(changes[0].p)
 }
 status(changes.length+' módulos preenchidos. '+(skipped.length?'Sem geometria compatível: '+skipped.join(', ')+'. ':'')+'Confira o resultado em Ver pranchas.')
 options()
 }catch(e){status('Não foi possível gerar: '+e.message);console.error(e)}
 finally{busy=false;box.inert=false}
 }
}

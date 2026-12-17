import {quantitativos} from './quantitativos'
import {caixaCorte} from './corte'
import {medidor} from './medidor'
import {inspetor} from './inspetor'
import {revisao} from './revisao-ui'
import {vinculos,preparar,validarProjeto,limite} from './projeto.mjs'
import {schedule} from './cronograma'
import {finish} from './acabamentos'
import * as T from 'three'
import {giro} from './giro'
import {leve} from './leve'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const $=id=>document.getElementById(id),msg=t=>$('status').textContent=t
const r=new T.WebGLRenderer({canvas:$('view'),antialias:true,preserveDrawingBuffer:true})
r.setSize(1280,720,false)
const s=new T.Scene(),cam=new T.PerspectiveCamera(40,16/9,.01,500),ctrl=new OrbitControls(cam,r.domElement)
s.background=new T.Color(0xe9e9ec)
let sun=new T.DirectionalLight(0xffeedc,2.3)
sun.position.set(6,10,5)
s.add(sun,new T.HemisphereLight(0xffffff,0xb9c1cf,2))
let model,parts,A,B,key,playing=false,rec
// Acima de PESADO malhas, o modelo é desenhado em blocos e a lista lateral agrupa peças iguais.
const PESADO=2000,bloco=leve(r,s,cam,sun)
let sujo=true,etapaAtual=6,linhas=[]
const emBlocos=()=>$('modo').value==='sketch'||parts.length>PESADO
const phases=['Sempre','Base','Estrutura','Paredes','Esquadrias','Cobertura','Acabamento']
const projectPlan=schedule(phases,download,seek)
const destaqueIFC=new T.MeshBasicMaterial({color:0x008edd,side:T.DoubleSide})
const ficha=inspetor({aceita:p=>corte.aceita(p),medir:(...args)=>regua.clicar(...args),canvas:r.domElement,cam,phases,partes:()=>parts,atualizar:filtrarIFC,
 disponivel:()=>{if(playing||document.body.classList.contains("busy"))return false;if(focus)seek();return true},
 ativo:()=>!playing&&!focus&&!document.body.classList.contains('busy')})
const regua=medidor({aceita:p=>corte.aceita(p),canvas:r.domElement,cam,escala:()=>model.scale.x,
 disponivel:()=>{if(playing||document.body.classList.contains('busy'))return false;if(focus)seek();return true}})
const corte=caixaCorte({renderer:r,bloco,draw,preparar:()=>{
 if(playing||document.body.classList.contains('busy'))return false
 if(focus)seek()
 regua.limpar()
 return true
}})
function filtrarIFC(){
 if(!parts)return
 for(const o of parts){
   o.visible=o.step<=etapaAtual&&ficha.visivel(o)
   if(ficha.marcado(o)){
     o.insBase??=o.material
     o.material=destaqueIFC
   }else if(o.insBase){o.material=o.insBase;delete o.insBase}
 }
 sujo=true;draw()
}
function sairInspecao(){
 corte.limpar()
 regua.sair()
 ficha.limpar()
 for(const o of parts||[])if(o.insBase){o.material=o.insBase;delete o.insBase}
 sujo=true
}
function draw(){
 baseStudio.visible=!site.visible&&!focus&&!document.body.classList.contains('review');
 if(parts){
 bloco.sketch=$('modo').value==='sketch'
 const usar=emBlocos()
 if(usar!==bloco.ligado){bloco.ligado=usar;sujo||=usar}
 if(usar){
 if(sujo){model.updateMatrixWorld(true);bloco.montar(parts.filter(ficha.visivel));sujo=false}
 if(focus){bloco.focar(parts,...par);bloco.tudo()}else{bloco.semFoco();bloco.etapa(etapaAtual)}
 }
 model.visible=!usar
 }
 bloco.ligado?bloco.desenhar():r.render(s,cam)
 regua.desenhar()
 if(focus){
 const v=focus.clone().project(cam),pin=$('pin')
 pin.hidden=Math.abs(v.x)>1||Math.abs(v.y)>1||Math.abs(v.z)>1
 pin.style.left=(50+50*v.x)+'%';pin.style.top=(50-50*v.y)+'%'
 }
}
ctrl.addEventListener('change',draw)
function pose(){return [ctrl.getAzimuthalAngle(),ctrl.getPolarAngle(),ctrl.getDistance(),...ctrl.target.toArray()]}
function seek(){
 restore()

 const t=+$('time').value/1000,finished=$('complete').checked,n=projectPlan.frame(finished?1:t)
 etapaAtual=n;parts.forEach(o=>o.visible=o.step<=n&&ficha.visivel(o))
 $('stage').textContent=phases[n]
 $('idx').textContent='Etapa '+n+' de 6'
 $('desc').textContent=['','Preparar a base','Montar a estrutura','Executar as vedações','Instalar portas e janelas','Fechar a cobertura','Finalizar a obra'][n]
 if(finished){$('idx').textContent='Apresentação';$('stage').textContent='Obra pronta';$('desc').textContent='Passeio virtual'}
 $('clock').textContent=Math.round(t*100)+'%'
 const u=t*t*(3-2*t),v=A.map((a,i)=>a+(B[i]-a)*u)
 v[0]=A[0]+Math.atan2(Math.sin(B[0]-A[0]),Math.cos(B[0]-A[0]))*u
 ctrl.target.fromArray(v,3)
 const style=$('route').value
 if(style==='orbit')v[0]=A[0]+Math.PI*2*u
 if(style==='reveal'){v[0]=B[0]-1.4*(1-u);v[1]=.24+(B[1]-.24)*u;v[2]=B[2]*(1.45-.45*u)}
 if(style==='hero'){v[0]=B[0]-.8+1.6*u;v[1]=1.28;v[2]=B[2]*(1.2-.2*u)}
 cam.position.setFromSphericalCoords(v[2],v[1],v[0]).add(ctrl.target)
 ctrl.update();draw()
}
let sourceFiles=[]
// Ajustes salvos sozinhos neste navegador: etapas, prazos, custos, câmera e luz de cada modelo.
const AJ='ajustes4d'
let igual='',espera
const nomeModelo=()=>key.split(';').map(x=>x.split('|')[0]).join(' + ')
const lerAjustes=()=>{try{return JSON.parse(localStorage.getItem(AJ))||{}}catch{return {}}}
const ajustes=()=>({key,A,B,plan5:projectPlan.serialize(),route:$('route').value,finished:$('complete').checked,light:$('grade').value,...(parts[0].item!=null?{elementos:vinculos(parts)}:{steps:parts.map(o=>o.step)}),seconds:$('sec').value})
function guardarAjustes(){
 clearTimeout(espera)
 if(!parts||key==='demo'||playing)return
 const q=ajustes(),texto=JSON.stringify(q)
 if(texto===igual)return
 const todos=lerAjustes();todos[nomeModelo()]={...q,quando:Date.now()}
 for(const [k] of Object.entries(todos).sort((a,b)=>b[1].quando-a[1].quando).slice(12))delete todos[k]
 try{localStorage.setItem(AJ,JSON.stringify(todos));igual=texto}catch(err){console.warn('Ajustes não salvos',err)}
}
function recuperarAjustes(){
 if(key==='demo')return false
 const q=lerAjustes()[nomeModelo()]
 if(q){
 // prazos, custos e luz valem para qualquer revisão do arquivo; câmera e etapas por peça só para o mesmo arquivo
 $('complete').checked=!!q.finished;$('grade').value=q.light||'day';$('grade').onchange();$('route').value=q.route||'custom';$('sec').value=q.seconds||12
 if(parts[0].item!=null && q.elementos){
 aplicarEtapas(preparar(parts,q.elementos).steps)
 if(q.key===key){A=q.A;B=q.B}
 }else if(q.key===key && q.steps?.length===parts.length){
 // Compatibilidade com os dados anteriores e com GLB.
 A=q.A;B=q.B
 aplicarEtapas(q.steps)
 }
 projectPlan.read(q.plan5)
 }
 igual=JSON.stringify(ajustes())
 return !!q
}
for(const e of ['change','click'])addEventListener(e,()=>{clearTimeout(espera);espera=setTimeout(guardarAjustes,400)})
addEventListener('pagehide',guardarAjustes)
let recuperado=''
function load(obj,id){
 const list=[],box=new T.Box3().setFromObject(obj),scale=10/box.getSize(new T.Vector3()).length()
 obj.traverse(o=>{if(o.isMesh)list.push(o)})
 if(!list.length||!Number.isFinite(scale)||scale<=0)throw Error()
 if(model){guardarAjustes();sairInspecao()}
 sourceFiles=[];clearList()
 if(model){s.remove(model);parts.forEach(o=>{o.geometry.dispose();if(!o.original)o.material.dispose?.()})}
 $('intake').replaceChildren()
 $('json').hidden=!obj.reports
 if(obj.reports){
 $('json').onclick=()=>download(new Blob([JSON.stringify(obj.reports,null,2)],{type:'application/json'}),'resumo-ifc.json')
 for(const report of obj.reports){
 const el=document.createElement('details'),title=document.createElement('summary'),p=document.createElement('p')
 title.textContent=report.arquivo+' · '+report.esquema+' · '+report.unidade+' · '+report.elementos+' elementos'
 p.textContent=report.projeto+' | '+report.malhas+' malhas | Pavimentos: '+(report.pavimentos.join(', ')||'não informados')+' | '+Object.entries(report.classes).map(([k,n])=>k+' '+n).join(', ')
 el.append(title,p);$('intake').append(el)
 for(const note of report.avisos){const w=document.createElement('p');w.style.color='var(--c-orange)';w.textContent=note;$('intake').append(w)}
 }
 }
 const ifc=list[0].item!=null
 regua.iniciar(ifc)
 ficha.iniciar(ifc,list)
 $('abrirQto').hidden=!ifc
 $('rvEntrada').hidden=!ifc
 $('rvStatus').textContent=''
 $('scan').disabled=!ifc
 $('cross').checked=$('cross').disabled=false
 $('cross').disabled=!ifc||!list.some(o=>o.source>0)
 $('cross').checked=!$('cross').disabled
 $('green').checked=id==='demo'
 $('projetoIFC').hidden=!ifc
 $('title').textContent=id==='demo'?'Casa Alameda':id.split('|')[0]
 list.forEach(o=>o.castShadow=o.receiveShadow=true)
 model=new T.Group();model.add(obj);model.scale.setScalar(scale)
 model.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-scale);model.position.y=-box.min.y*scale
 model.updateMatrix()
 corte.iniciar(ifc,box.clone().applyMatrix4(model.matrix),scale)
 s.add(model);parts=list;key=id;sujo=true;bloco.limpar()
 A=[-.55,.85,17,0,2,0];B=[.56,1.03,15,0,1.55,0]
 $('complete').checked=false;projectPlan.reset(obj);$('rows').replaceChildren()
linhas=[]
 const grupos=new Map(),juntar=parts.length>PESADO
 parts.forEach((o,i)=>{
 const nome=o.name.split(' · ').slice(1).join(' · ').replace(/ #\d+ /,' ').replace(/:\d+$/,''),k=juntar?[o.source,o.place,nome||o.name].join('|'):i
 grupos.has(k)?grupos.get(k).itens.push(o):grupos.set(k,{itens:[o],nome})
 })
 const lista=document.createDocumentFragment()
 ;[...grupos.values()].forEach(({itens,nome},i)=>{
 const o=itens[0]
 const row=document.createElement('label'),sel=document.createElement('select')
 row.textContent=juntar?(nome||o.name||'Peça')+(o.place?' · '+o.place:'')+' · '+itens.length+(itens.length===1?' malha':' malhas'):(o.place?o.place+' · ':'')+o.name||'Peça '+(i+1)
 if(juntar)row.title=o.name.split(' · ')[0]
 phases.forEach(p=>sel.add(new Option(p,p)))
 sel.selectedIndex=o.step??0;for(const x of itens)x.step=sel.selectedIndex
 row.dataset.k=o.step
 sel.onchange=()=>{sel.title="";for(const x of itens)x.step=sel.selectedIndex;row.dataset.k=sel.selectedIndex;sujo=true;seek()}
 row.append(sel);lista.append(row);linhas.push({sel,row,itens})
 })
 $('rows').append(lista)
 if(id!=='demo')inicio(false)
 $('count').textContent=parts.length.toLocaleString('pt-BR')+' malhas'+(juntar?' em '+linhas.length.toLocaleString('pt-BR')+' grupos':'')+' · escolha a etapa de entrada'
 $('time').value=1000;recuperado=recuperarAjustes()?' · Seus ajustes foram recuperados.':'';seek()
}
const demo=new T.Group()
function block(name,k,color,x,y,z,w,h,l){
 const o=new T.Mesh(new T.BoxGeometry(w,h,l),new T.MeshStandardMaterial({color}));finish(o,({Piso:'stone',Porta:'wood',Cobertura:'slate',Marquise:'wood',Volume:'plaster'})[name])
 o.position.set(x,y,z);o.step=k;o.name=name;demo.add(o)
}
block('Piso',1,0xdacdbc,0,.12,0,8,.24,6)
for(let x of [-3,3])for(let z of [-2,2])block('Pilar '+x+' / '+z,2,0x344854,x,1.7,z,.22,3,.22)
block('Volume',3,0xf4e6cf,0,1.72,0,6,3,4)
block('Janela',4,0x406875,1,1.65,2.02,3.4,2.4,.08)
block('Porta',4,0x995732,-1.7,1.49,2.02,1.2,2.5,.1)
block('Cobertura',5,0x253743,0,3.32,0,7.5,.25,5.5)
block('Marquise',6,0xc08050,0,2.97,2.52,6.5,.14,1.4)
import {garden} from './site'
import {readIFC,detect} from './bim'
const site=garden()
s.add(site)
const baseStudio=new T.Mesh(new T.PlaneGeometry(250,250),new T.MeshStandardMaterial({color:0xe0e0e2,roughness:.95}))
baseStudio.rotation.x=-Math.PI/2;baseStudio.position.y=-.006;baseStudio.receiveShadow=true;s.add(baseStudio)
$('complete').onchange=seek
r.shadowMap.enabled=true
r.shadowMap.type=T.PCFSoftShadowMap
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:45})
sun.shadow.normalBias=.018
sun.position.set(-8,14,7)
let focus=null,par=[]
function restore(){
 focus=null;$('pin').hidden=true
 for(const o of parts||[])if(o.original)o.material=o.original
 site.visible=$('green').checked
 s.background.set(0xe9e9ec)
}
const inicio=v=>document.body.classList.toggle('inicio',v)
function mode(review){
 sairInspecao()
 inicio(false)
 document.body.classList.toggle('review',review)
 $('panel').hidden=review;$('bim').hidden=!review
 $('home').className=review?'':'primary';$('review').className=review?'primary':''
 seek()
}
$('home').onclick=()=>{mode(false);if(!$('status').textContent)msg('Arraste para girar · Roda para aproximar · Botão direito para deslocar')}
$('review').onclick=()=>mode(true)
$('green').onchange=()=>{site.visible=$('green').checked;draw()}
$('reset').onclick=()=>seek()
for(const [id,k] of [['plus',.8],['minus',1.25]])$(id).onclick=()=>{cam.position.sub(ctrl.target).multiplyScalar(k).add(ctrl.target);ctrl.update()}
const ghost=new T.MeshBasicMaterial({color:0x8ba1ab,transparent:true,opacity:.12,depthWrite:false})
const red=new T.MeshStandardMaterial({color:0xe24d39,side:T.DoubleSide,transparent:true,opacity:.82}),blue=new T.MeshStandardMaterial({color:0x1375cc,side:T.DoubleSide,transparent:true,opacity:.82})
function inspect(q,i,btn){
 sairInspecao();restore()
 document.querySelectorAll('#results button').forEach(b=>b.classList.toggle('active',b===btn))
 focus=q.center;par=[q.a.item,q.b.item];site.visible=false;s.background.set(0xf4f4f6)
 if(!emBlocos())for(const o of parts){
 o.original??=o.material;o.visible=true
 o.material=o.item===q.a.item?red:o.item===q.b.item?blue:ghost
 }
 ctrl.target.copy(focus);cam.position.copy(focus).addScaledVector(new T.Vector3(.75,.55,1),Math.max(.2,q.size*3))
 $('pin').textContent=String(i+1).padStart(2,'0')
 $('idx').textContent='Revisão BIM';$('stage').textContent='Possível conflito';$('desc').textContent='Nº '+(i+1)+' · Verificar em projeto'
 ctrl.update();draw()
}
function clearList(){
 $('results').replaceChildren();$('report').disabled=true;$('total').textContent=''
}
$('cross').onchange=()=>{clearList();seek()}
$('scan').onclick=async()=>{
 sairInspecao();clearList();seek();msg('Verificando elementos…')
 document.body.classList.add('busy')
 try{
 await new Promise(ok=>setTimeout(ok,60))
 model.updateMatrixWorld(true)
 const pairs=detect(parts,$('cross').checked)
 $('total').textContent=pairs.length===1?'1 possível interferência':pairs.length+' possíveis interferências'
 pairs.forEach((q,i)=>{
 const btn=document.createElement('button')
 btn.textContent=(i+1)+' · '+q.a.name+' × '+q.b.name
 btn.onclick=()=>inspect(q,i,btn);$('results').append(btn)
 })
 $('report').disabled=false
 $('report').onclick=()=>{
 const rows=[['Número','Elemento A','GUID A','Elemento B','GUID B','Estado'],...pairs.map(({a,b},i)=>[i+1,a.name,a.guid,b.name,b.guid,'A verificar'])]
 download(new Blob(['\ufeff'+rows.map(row=>row.map(x=>'"'+String(x??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n')]),'revisao.csv')
 }
 $('results').firstChild?.click()
 msg('Verificação concluída · '+parts.length+' malhas importadas. Marcador aproximado.')
 }catch(err){console.error(err);msg('Análise interrompida. Verifique as malhas.')}finally{document.body.classList.remove('busy')}
}

for(let i=0;i<12;i++)block('Ripado '+i,6,0xb37a47,-2.95+i*.075,1.58,2.15,.045,2.8,.17)
for(let i=0;i<5;i++)block('Caixilho '+i,4,0x213546,-.7+i*.85,1.65,2.09,.055,2.44,.065)
for(let i=0;i<3;i++)block('Vidro lateral '+i,4,0x548894,3.03,1.66,-1.28+i*1.16,.09,2.3,1.09)
for(let i=0;i<26;i++)block('Friso da cobertura '+i,5,0x40555c,-3.65+i*.29,3.46,0,.032,.044,5.44)
try{$('modo').value=localStorage.getItem('modo4d')==='sketch'?'sketch':'real'}catch{}
$('count').insertAdjacentHTML('beforebegin','<div id="projetoIFC" hidden><div class="line"><button id="salvarE4D">Salvar .e4d</button><button id="lerE4D">Aplicar .e4d</button></div><input hidden id="arquivoE4D" type="file" accept=".e4d"><small>Guarde os IFCs junto ao projeto.</small></div>')
quantitativos(()=>parts,download)
revisao(()=>parts,download)
load(demo,'demo');mode(false);inicio(true)
$('inicio').onclick=()=>{mode(false);inicio(true);msg('')}
document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>$(b.dataset.ir).click())
function enviarTema(){frame.contentWindow?.postMessage({tema:document.documentElement.dataset.tema},'*')}
$('tema').onclick=()=>{const d=document.documentElement.dataset;d.tema=d.tema==='escuro'?'claro':'escuro';try{localStorage.setItem('tema4d',d.tema)}catch{}enviarTema()}
giro(ctrl,r.domElement,()=>!document.body.classList.contains('inicio')&&$('girar').checked&&!corte.ativo()&&!regua.ativo()&&!playing&&!focus&&!document.querySelector('dialog[open]')&&!document.body.classList.contains('busy'))
$('time').oninput=seek
$('start').onclick=()=>{A=pose();msg('Vista inicial salva na sessão.')}
$('end').onclick=()=>{B=pose();msg('Vista final salva na sessão.')}
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{
 const files=[...e.target.files]
 if(files.every(x=>/\.ifc$/i.test(x.name))){
 document.body.classList.add('busy');msg('Lendo IFC…')
 const obj=await readIFC(files)
 load(obj,files.map(x=>x.name+'|'+x.size).join(';'))
 sourceFiles=files;mode(true);msg(files.map(x=>x.name).join(' + ')+' · Confira o alinhamento antes de verificar.'+recuperado);return
 }
 if(files.length>1||!/[.]glb$/i.test(f.name))throw Error('Selecione apenas IFCs ou um GLB.')
 const manager=new T.LoadingManager()
 manager.setURLModifier(url=>{if(!/^(blob:|data:)/.test(url))throw Error();return url})
 const data=await new GLTFLoader(manager).parseAsync(await f.arrayBuffer(),'')
 load(data.scene,f.name+'-'+f.size);msg(f.name+' · Distribua as peças pelas etapas.'+recuperado)
 }catch(err){console.error(err);msg("Falha ao abrir. "+err.message)}finally{document.body.classList.remove('busy');e.target.value=''}
 e.target.value=''
}
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('route').onchange=seek
$('modo').onchange=()=>{try{localStorage.setItem('modo4d',$('modo').value)}catch{}const a=document.querySelector('#results .active');focus&&a?a.click():draw()}
$('grade').onchange=()=>{
 const warm=$('grade').value==='warm',soft=$('grade').value==='soft'
 sun.color.set(warm?0xffb575:soft?0xe2f0ff:0xffeedc)
 sun.position.set(-8,warm?6:14,7);sun.intensity=warm?3:soft?1.2:2.3
 r.toneMapping=warm||soft?T.ACESFilmicToneMapping:T.NoToneMapping
 r.toneMappingExposure=soft?1.25:1
 draw()
}
$('still').onclick=()=>{draw();r.domElement.toBlob(b=>download(b,'vista.png'))}
$('quality').onchange=()=>{const h=+$('quality').value;r.setSize(h*16/9,h,false);draw()}
function run(record){
 if(playing||!$('sec').reportValidity())return
 sairInspecao()
 const duration=1000*(+$('sec').value||12)
 inicio(false)
 $('time').value=0;seek()
 if(record){
 try{
 const chunks=[],stream=r.domElement.captureStream(30)
 rec=new MediaRecorder(stream,{mimeType:'video/webm'})
 rec.ondataavailable=e=>chunks.push(e.data)
 rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());download(new Blob(chunks,{type:'video/webm'}),'obra.webm')}
 rec.start()
 }catch{msg('Gravação indisponível. Tente o Edge ou Chrome com WebGL.');return}
 }
 playing=true;ctrl.enabled=false;document.body.classList.add('busy')
 msg(record?'Gravando…':'Reproduzindo…')
 const t0=performance.now()
 function frame(now){
 const t=Math.min(1,(now-t0)/duration)
 $('time').value=t*1000;seek()
 if(t<1)return requestAnimationFrame(frame)
 if(record)rec.stop()
 playing=false;ctrl.enabled=true;document.body.classList.remove('busy');msg('Passeio concluído.')
 }
 requestAnimationFrame(frame)
}
$('play').onclick=()=>run(false)
$('record').onclick=()=>run(true)


const frameBox=document.createElement('dialog')
frameBox.id='quadro'
frameBox.innerHTML='<div class="line"><strong>Pranchas ATHIS</strong><button id="transferIFC">Usar IFC aberto</button><button id="closeAthis">Voltar ao Estúdio</button></div><iframe title="Diagramador"></iframe>'
document.body.append(frameBox)
const frame=frameBox.querySelector('iframe')
function transfer(){if(sourceFiles.length)frame.contentWindow.postMessage({action:'estudio-ifc',files:sourceFiles},'*')}
$('openAthis').onclick=()=>{
 frameBox.showModal();$('transferIFC').disabled=!sourceFiles.length
 if(!frame.src){frame.onload=()=>{enviarTema();transfer()};frame.src='./Diagrama-ATHIS.html'}
 else if(sourceFiles.length&&frame._last!==sourceFiles)transfer()
 frame._last=sourceFiles
}
$('transferIFC').onclick=transfer
$('closeAthis').onclick=()=>frameBox.close()

function aplicarEtapas(steps){
 parts.forEach((o,i)=>o.step=steps[i])
 sujo=true
 for(const {sel,row,itens} of linhas){
   const k=itens[0].step, misto=itens.some(o=>o.step!==k)
   sel.selectedIndex=misto?-1:k
   sel.title=misto?'Etapas diferentes. Selecionar altera todo o grupo.':''
   row.dataset.k=misto?'':k
 }
}
$('salvarE4D').onclick=()=>{
 if(!sourceFiles.length || playing)return
 try{
   const elementos=vinculos(parts)
   if(!elementos.length)throw Error('Nenhum GlobalId IFC válido e inequívoco para salvar.')
   const p=validarProjeto({formato:'estudio4d',versao:1,modelos:sourceFiles.map(f=>f.name),
     A,B,plan5:projectPlan.serialize(),route:$('route').value,finished:$('complete').checked,
     light:$('grade').value,seconds:Number($('sec').value),elementos})
   const file=new Blob([JSON.stringify(p)],{type:'application/json'})
   if(file.size>limite)throw Error('Projeto acima de 32 MiB.')
   const omitidas=preparar(parts,elementos).mantidas
   if(omitidas && !confirm(omitidas+' malhas sem identificação única ou com etapas divergentes ficarão fora da cópia. Continuar?'))return
   download(file,sourceFiles[0].name.replace(/\.ifc$/i,'.e4d'))
   msg('Cópia solicitada com '+elementos.length+' elementos. Guarde os IFCs em separado.')
 }catch(err){msg(err.message)}
}
$('lerE4D').onclick=()=>$('arquivoE4D').click()
$('arquivoE4D').onchange=async e=>{
 const file=e.target.files[0], original=parts
 e.target.value=''
 if(!file || !sourceFiles.length || playing)return
 try{
   if(file.size>limite)throw Error('Projeto acima de 32 MiB.')
   const p=validarProjeto(JSON.parse(await file.text()))
   if(original!==parts || playing)throw Error('Modelo ou reprodução mudou. Tente novamente.')
   const r=preparar(parts,p.elementos)
   if(!r.coincidem)throw Error('Nenhum GlobalId compatível. Projeto preservado.')
   if(!confirm('Origem: '+p.modelos.join(', ').slice(0,300)+'\nDestino: '+sourceFiles.map(f=>f.name).join(', ').slice(0,300)+
     '\n'+r.coincidem+' elementos compatíveis. '+r.ausentes+' vínculos sem correspondência. '+
     r.mantidas+' malhas manterão suas etapas.\nSubstituir cronograma, custos, câmera, iluminação e etapas correspondentes?'))return
   aplicarEtapas(r.steps)
   A=p.A;B=p.B
   $('route').value=p.route;$('sec').value=p.seconds;$('complete').checked=p.finished
   $('grade').value=p.light;$('grade').onchange()
   projectPlan.read(p.plan5)
   guardarAjustes()
   msg('Projeto aplicado a '+r.coincidem+' elementos. Confira o cronograma e o enquadramento.')
 }catch(err){msg(err instanceof SyntaxError?'Arquivo .e4d ilegível.':err.message)}
}

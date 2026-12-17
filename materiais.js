import {biblioteca,canaisPBR} from './acervo'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Cor, rugosidade, metalicidade, relevo, opacidade e repetição.
const dados={
 wood:['Carvalho natural','#c38a57',57,0,42,100,1],
 stone:['Concreto aparente','#b3b3ad',88,0,65,100,1],
 glass:['Vidro fumê','#6196a1',12,24,0,54,1],
 metal:['Alumínio preto','#444649',34,85,7,100,1],
 roof:['Aço grafite','#59636b',46,74,18,100,1],
 plaster:['Pintura fosca','#f4efe3',92,0,18,100,1],
 brick:['Tijolo cerâmico','#c87959',85,0,85,100,1],
 tile:['Porcelanato','#ded8cb',29,0,30,100,1]
}
const preset=id=>{
 const [nome,cor,rug,met,alt,op,rep]=dados[id]
 return {id,nome,cor,rug,met,alt,op,rep}
}
const mapas=new Map(),base=new WeakMap()
const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
function textura(c,cor=false){
 const t=new T.CanvasTexture(c)
 if(cor)t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
 return t
}
// Um panorama local com janelas e horizonte para os reflexos.
let ambiente
function reflexo(){
 if(ambiente)return ambiente
 const c=canvas(512,256),g=c.getContext('2d'),grad=g.createLinearGradient(0,0,0,256)
 for(const [k,v] of [[0,'#92a9c4'],[.47,'#eef3fc'],[.5,'#464d45'],[.8,'#85827f'],[1,'#444446']])grad.addColorStop(k,v)
 g.fillStyle=grad;g.fillRect(0,0,512,256)
 for(let i=0;i<4;i++){
 g.fillStyle='#242729';g.fillRect(12+128*i,50,68,95)
 g.fillStyle='white';for(let j=0;j<3;j++)g.fillRect(15+128*i+j*21,54,19,85)
 }
 ambiente=textura(c,true);ambiente.mapping=T.EquirectangularReflectionMapping
 return ambiente
}
function mapasDe(id){
 if(mapas.has(id))return mapas.get(id)
 const n=512,c=canvas(n),h=canvas(n),g=c.getContext('2d'),b=h.getContext('2d')
 const al=g.createImageData(n,n),rel=b.createImageData(n,n)
 let seed=19
 const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const grid=Float32Array.from({length:256*256},()=>rnd()-.5)
 function ruido(u,v,w,d=w){
 const x=u*w,y=v*d,i=Math.floor(x),j=Math.floor(y)
 let a=x-i,f=y-j;a=a*a*(3-2*a);f=f*f*(3-2*f)
 const i0=i%w,i1=(i+1)%w,j0=(j%d)*256,j1=((j+1)%d)*256
 return ((1-a)*grid[j0+i0]+a*grid[j0+i1])*(1-f)+((1-a)*grid[j1+i0]+a*grid[j1+i1])*f
 }
 const tau=2*Math.PI
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const i=(x+y*n)*4,u=x/n,v=y/n,r=rnd()-.5
 const nube=ruido(u,v,6)+.5*ruido(u,v,16)+.25*ruido(u,v,52)
 let lum=232+r*10,z=130+r*40,gray=false
 if(id==='wood'){
 const t=v+.024*ruido(u,v,3,6)+.008*Math.sin(tau*u)
 const veta=Math.sin(tau*(t*49+ruido(u,v,5,12)*2))
 const fibra=ruido(u,t+1,12,250)
 lum=210+34*nube+60*fibra-40*Math.pow((veta+1)/2,6)+r*13
 z=128+fibra*100+veta*22+r*16
 }else if(id==='stone'){
 const poro=ruido(u,v,132)>.37?68:0
 lum=223+32*nube+27*r-poro;z=145+38*r-poro*1.7
 }else if(id==='brick'||id==='tile'){
 const ladrillo=id==='brick',sx=ladrillo?128:256,sy=ladrillo?64:256
 const dx=(x+(Math.floor(y/sy)%2&&ladrillo?64:0))%sx,dy=y%sy
 const borde=Math.min(dx,dy,sx-dx,sy-dy)
 const junta=borde<(ladrillo?3:1.5)
 lum=junta?134:226+nube*26+r*(ladrillo?36:6)
 z=junta?30:165+r*(ladrillo?60:5);gray=junta
 }else if(id==='plaster'){lum=248+r*11;z=130+r*90}
 else if(id==='glass'){lum=255;z=128}
 else{lum=235+r*8+ruido(u,v,3,256)*14;z=128+r*20+ruido(u,v,3,256)*45}
 al.data[i]=lum;al.data[i+1]=lum+(gray&&id==='brick'?45:0);al.data[i+2]=lum+(gray&&id==='brick'?70:0)
 rel.data[i]=z;rel.data[i+1]=id==='glass'?255:234+25*r+12*nube;rel.data[i+2]=255
 al.data[i+3]=rel.data[i+3]=255
 }
 g.putImageData(al,0,0);b.putImageData(rel,0,0)
 const par={map:textura(c,true),bumpMap:textura(h)}
 par.roughnessMap=par.bumpMap;mapas.set(id,par);return par
}
function material(p,previa=false){
 return new T.MeshStandardMaterial({...canaisPBR(p,mapasDe(p.id),previa),normalScale:new T.Vector2(p.alt/50,p.alt/50),displacementScale:p.alt*.0012,displacementBias:-p.alt*.0006,color:p.cor,metalness:p.met/100,
 roughness:p.rug/100,bumpScale:p.alt*.00055,envMap:reflexo(),envMapIntensity:p.id==='glass'?1.45:.72,
 transparent:p.op<100,opacity:p.op/100,depthWrite:p.op===100,side:T.DoubleSide})
}
function ajustarUV(geo,p,caixa=false){
 const pos=geo.attributes.position,n=geo.attributes.normal
 if(caixa||!geo.attributes.uv){
 if(!n)geo.computeVertexNormals()
 const normal=geo.attributes.normal,a=new Float32Array(pos.count*2)
 for(let i=0;i<pos.count;i++){
 const x=Math.abs(normal.getX(i)),y=Math.abs(normal.getY(i)),z=Math.abs(normal.getZ(i))
 const u=x>y&&x>z?pos.getZ(i):pos.getX(i),v=y>x&&y>z?pos.getZ(i):pos.getY(i)
 const vertical=p.id==='wood'&&geo.parameters?.height>geo.parameters?.width
 a[i*2]=(vertical?v:u)*p.rep/1.6;a[i*2+1]=(vertical?u:v)*p.rep/1.6
 }
 geo.setAttribute('uv',new T.BufferAttribute(a,2))
 }else{
 const uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*p.rep,uv.getY(i)*p.rep)
 uv.needsUpdate=true
 }
}
function aplicar(o,p){
 if(!base.has(o))base.set(o,{geo:o.geometry,mat:o.material})
 const original=base.get(o)
 if(o.geometry!==original.geo){o.geometry.dispose();o.material.dispose()}
 o.geometry=original.geo;o.material=original.mat
 if(p){
 o.geometry=o.geometry.clone();ajustarUV(o.geometry,p,o.geometry.isBoxGeometry||o.geometry.type==='BoxGeometry')
 o.material=material(p);o.material.userData.amostra={...p}
 }
 if(o.original)o.original=o.material
}
export function casa(o){
 const id=/^Piso/.test(o.name)?'stone':/^Volume/.test(o.name)?'plaster':/^(Janela|Vidro)/.test(o.name)?'glass':/^(Porta|Ripado|Marquise)/.test(o.name)?'wood':/^(Cobertura|Friso)/.test(o.name)?'roof':'metal'
 o.material.dispose();o.material=material(preset(id));o.material.userData.amostra=preset(id)
 o.castShadow=id!=='glass';ajustarUV(o.geometry,preset(id),true)
 // Para mudar de acabamento, projetar de novo nas dimensões da peça.
}
export function laboratorio({similares,alvo,render,pesado}){
 const $=id=>document.getElementById(id)
 const dlg=document.createElement('dialog');dlg.id='labPBR';dlg.setAttribute('aria-labelledby','tituloPBR')
 const sliders=[['rug','Rugosidade'],['met','Metalicidade'],['alt','Relevo'],['op','Opacidade'],['rep','Repetição']]
 dlg.innerHTML=`<div class="labHead"><strong id="tituloPBR">Materiais</strong><span>Estúdio 4D</span><button aria-label="Fechar materiais" id="sairPBR">×</button></div>
 <div class="labGrid"><div class="labLib"><h3>Acabamentos</h3><div id="catalogo"></div></div>
 <div class="labCentro"><div id="palcoPBR"><canvas id="vistaPBR" aria-label="Prévia 3D do acabamento"></canvas>
 <div class="labTopo"><b id="nomePBR"></b><button id="giroPBR" aria-pressed="false">Girar</button></div>
 <div class="labRodape">Arraste para orbitar · Roda para ampliar</div></div>
 <div class="labBar"><select id="formaPBR" aria-label="Forma da amostra"><option>Esfera</option><option>Bloco</option><option>Placa</option></select>
 <select id="luzPBR" aria-label="Iluminação da amostra"><option>Estúdio</option><option>Luz quente</option><option>Luz rasante</option></select>
 <button id="voltarPBR" title="Restaurar enquadramento">Vista inicial</button></div></div>
 <div class="labParams"><h3>Ajustes da amostra</h3><label>Cor<input id="corPBR" type="color"></label>
 ${sliders.map(([k,t])=>'<label>'+t+'<output id="v'+k+'"></output><input id="p'+k+'" type="range" min="'+(k==='rep'?0.25:k==='op'?5:k==='rug'?3:0)+'" max="'+(k==='rep'?5:100)+'" step="'+(k==='rep'?.25:1)+'"></label>').join('')}
 <button id="padraoPBR">Redefinir amostra</button>
 <div class="labTarget"><small>Peça selecionada</small><b id="pecaPBR"></b>
 <label id="lblSim"><input type="checkbox" id="simLab"><span id="qtdLab"></span></label><button id="usarPBR">Aplicar à peça</button><button id="originalPBR">Restaurar original</button>
 <small id="notaPBR"></small></div></div></div>`
 document.body.append(dlg)
 $('info4').insertAdjacentHTML('afterend','<button id="abrirPBR">Testar materiais</button>')
 $('sairPBR').onclick=()=>dlg.close()
 let sync,grupo=[]
 let renderer,camera,scene,orb,mesh,sol,amostra,linha,frame=0
 function desenhar(){
 if(!dlg.open||!renderer)return
 renderer.render(scene,camera)
 }
 function animar(){
 frame=0
 if(!dlg.open||!orb.autoRotate)return
 orb.update();frame=requestAnimationFrame(animar)
 }
 function tamanho(){
 if(!dlg.open||!renderer)return
 const {clientWidth:w,clientHeight:h}=$('palcoPBR')
 if(!w||!h)return
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();desenhar()
 }
 function vista(){
 camera.position.set(.4,.32,4.35);orb.target.set(0,0,0);orb.update();desenhar()
 }
 function forma(){
 const f=$('formaPBR').selectedIndex
 mesh.geometry.dispose()
 mesh.geometry=f===0?new T.SphereGeometry(1.12,96,64):f===1?new RoundedBoxGeometry(1.68,1.68,1.68,5,.075):amostra.files?.displacementMap?new T.PlaneGeometry(2,2,128,128):new RoundedBoxGeometry(2,2,.105,3,.025)
 mesh.rotation.set(f===1?.29:0,f===1?-.63:0,0)
 ajustarUV(mesh.geometry,amostra,false);vista()
 }
 function init(){
 renderer=new T.WebGLRenderer({canvas:$('vistaPBR'),antialias:true,alpha:true,preserveDrawingBuffer:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
 camera=new T.PerspectiveCamera(42,1,.05,50);scene=new T.Scene()
 orb=new OrbitControls(camera,renderer.domElement);orb.enablePan=false;orb.minDistance=1.9;orb.maxDistance=8;orb.autoRotateSpeed=2.5
 orb.addEventListener('change',desenhar)
 mesh=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial())
 sol=new T.DirectionalLight(0xfff1df,2.3);sol.position.set(-3,4,3)
 const rim=new T.DirectionalLight(0xc8e1ff,1.45);rim.position.set(3,2,-4)
 scene.add(mesh,sol,rim,new T.HemisphereLight(0xf2f5ff,0x87817b,1.35))
 new ResizeObserver(tamanho).observe($('palcoPBR'))
 for(const [id,[nome,cor]] of Object.entries(dados)){
 const btn=document.createElement('button'),c=canvas(96,68),ctx=c.getContext('2d')
 ctx.drawImage(mapasDe(id).map.image,0,0,96,68)
 ctx.globalCompositeOperation='multiply';ctx.fillStyle=cor;ctx.fillRect(0,0,96,68)
 btn.dataset.pbr=id;btn.append(c,nome);btn.onclick=()=>escolher(preset(id))
 $('catalogo').append(btn)
 }
 sync=biblioteca({ler:()=>amostra,escolher,mini:()=>{
 desenhar()
 const c=canvas(120,96),v=renderer.domElement,d=Math.min(v.width,v.height)
 c.getContext('2d').drawImage(v,(v.width-d)/2,(v.height-d)/2,d,d,12,0,96,96)
 return c.toDataURL()
 }})
 }
 function escolher(p){
 amostra={...p};$('nomePBR').textContent=p.nome;$('corPBR').value=p.cor
 for(const [k] of sliders)$('p'+k).value=p[k]
 for(const b of $('catalogo').children)b.setAttribute('aria-pressed',String(b.dataset.pbr===p.id))
 mesh.material.dispose();mesh.material=material(p,true);sync(p)
 forma();ajuste()
 }
 function ajuste(){
 const m=mesh.material
 amostra.cor=$('corPBR').value;m.color.set(amostra.cor)
 for(const [k] of sliders){
 amostra[k]=+$('p'+k).value
 $('v'+k).value=amostra[k].toLocaleString('pt-BR')+(k==='rep'?'×':'%')
 }
 m.roughness=amostra.rug/100;m.metalness=amostra.met/100;m.bumpScale=amostra.alt*.00055;m.normalScale.setScalar(amostra.alt/50);m.displacementScale=amostra.alt*.0012;m.displacementBias=-amostra.alt*.0006
 m.opacity=amostra.op/100;m.transparent=m.opacity<1;m.depthWrite=!m.transparent
 desenhar()
 }
 for(const [k] of sliders)$('p'+k).oninput=()=>{ajuste();if(k==='rep')forma()}
 $('corPBR').oninput=ajuste
 $('formaPBR').onchange=forma;$('voltarPBR').onclick=vista
 $('luzPBR').onchange=()=>{
 const i=$('luzPBR').selectedIndex
 sol.color.set([0xfff1df,0xffb16a,0xffffff][i])
 sol.position.set(...[[-3,4,3],[3,1.4,2],[-5,1,.25]][i]);desenhar()
 }
 $('giroPBR').onclick=()=>{
 orb.autoRotate=!orb.autoRotate
 $('giroPBR').setAttribute('aria-pressed',String(orb.autoRotate))
 $('giroPBR').textContent=orb.autoRotate?'Parar':'Girar'
 if(orb.autoRotate&&!frame)animar()
 }
 dlg.onclose=()=>{cancelAnimationFrame(frame);frame=0;if(orb)orb.autoRotate=false;$('giroPBR').textContent='Girar';$('giroPBR').setAttribute('aria-pressed','false')}
 $('padraoPBR').onclick=()=>escolher(preset(amostra.id))
 function usar(p){
 if(pesado()||linha!==alvo())return
 for(const o of ($('simLab').checked?grupo:linha.itens))aplicar(o,p)
 dlg.close();render()
 }
 $('usarPBR').onclick=()=>usar(amostra)
 $('originalPBR').onclick=()=>usar(null)
 $('abrirPBR').onclick=()=>{
 linha=alvo();if(!linha)return
 dlg.showModal()
 if(!renderer)init()
 $('filtrarLab').value='Todos';$('filtrarLab').onchange()
 $('ajLab').click()
 $('gravarLab').open=false
 grupo=pesado()?[]:similares(linha.itens[0])
 $('simLab').checked=false;$('lblSim').hidden=grupo.length<=linha.itens.length
 $('qtdLab').textContent='Incluir semelhantes · '+grupo.length+' peças'
 $('lblSim').title='Mesmo nome de elemento no mesmo arquivo, sem a numeração final.'
 $('pecaPBR').textContent=linha.nome
 $('usarPBR').disabled=pesado()
 $('originalPBR').disabled=pesado()||!linha.itens.some(o=>base.has(o)&&o.geometry!==base.get(o).geo)
 $('notaPBR').textContent=pesado()?'Modelo em blocos. Apenas prévia disponível.':'Alteração válida nesta sessão. A aplicação usa o modo Realista.'
 tamanho();escolher(linha.itens[0].material.userData?.amostra||preset('wood'))
 }
}

export {aplicar,preset,dados}

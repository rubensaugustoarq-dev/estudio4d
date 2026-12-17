import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const $=id=>document.getElementById(id)
function criar(tipo){
 const g=new T.Group()
 function parte(geo,cor,x,y,z){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:cor,roughness:.69}))
 m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m
 }
 const caixa=(w,h,d,...args)=>parte(new T.BoxGeometry(w,h,d),...args)
 const metal=0x333332
 if(tipo==='Banco'){
 for(const x of [-.65,.65]){
 for(const z of [-.17,.17])caixa(.055,.42,.055,metal,x,.21,z)
 caixa(.06,.04,.45,metal,x,.395,0)
 }
 for(let i=-2;i<=2;i++)caixa(1.82,.05,.078,i%2?0xae7349:0xbc8457,0,.44,i*.09)
 }else if(tipo==='Jardineira'){
 parte(new T.CylinderGeometry(.34,.25,.52,32),0xc3b8a7,0,.26,0)
 parte(new T.CylinderGeometry(.31,.31,.018,32),0x493828,0,.52,0)
 for(let i=0;i<28;i++){
 const a=2.4*i,t=.24+.2*(i%5),h=.31+.04*(i%4)
 const folha=parte(new T.SphereGeometry(1,10,8),[0x526936,0x809358,0x36563d][i%3],Math.sin(a)*h*Math.sin(t),.51+h*Math.cos(t),Math.cos(a)*h*Math.sin(t))
 folha.scale.set(.071,h,.026);folha.rotation.order='YXZ';folha.rotation.set(t,a,0)
 }
 }else{
 caixa(.13,.62,.13,metal,0,.31,0)
 caixa(.12,.115,.12,0xfff3bf,0,.677,0).material.emissive.setHex(0x876737)
 caixa(.14,.04,.14,metal,0,.755,0)
 }
 return g
}
function liberar(o){
 const recursos=new Set()
 o.traverse(m=>{
 if(!m.isMesh)return
 recursos.add(m.geometry)
 for(const mat of [].concat(m.material)){
 recursos.add(mat)
 for(const v of Object.values(mat))if(v?.isTexture)recursos.add(v)
 }
 })
 for(const r of recursos)r.dispose()
}
export function blocos({s,cam,draw,modo,escala,msg,pesado}){
 const raiz=new T.Group();s.add(raiz)
 $('abrirPBR').insertAdjacentHTML('afterend',`<details id="blocosLab"><summary>Blocos 3D</summary>
 <small>Ambientação local · fora das quantidades BIM</small>
 <div id="tiposLab"><button>Banco</button><button>Jardineira</button><button>Balizador</button></div>
 <input type="file" hidden id="glbLab" accept=".glb"><button id="importLab">Adicionar GLB local</button>
 <div id="editarLab" hidden><select id="instLab" aria-label="Bloco em edição"></select>
 <label>Giro <input type="range" id="rotLab" min="-180" max="180"></label>
 <label>Escala <input type="range" id="tamLab" min="0.1" max="4" step="0.05"></label>
 <label>Elevação <input type="number" id="altLab" step="0.1"></label>
 <div class="line"><button id="moverLab">Posicionar</button><button id="tirarLab">Remover</button></div></div>
 <small id="msgLab" role="status"></small></details>`)
 const lista=$('instLab'),view=$('view'),atual=()=>raiz.children[lista.selectedIndex]
 let mover=false,seq=0,versao=0
 function posicionar(on){
 mover=on;view.style.cursor=on?'crosshair':''
 $('moverLab').textContent=on?'Cancelar':'Posicionar'
 $('msgLab').textContent=on?'Clique no chão para posicionar. Esc cancela.':''
 if(on)document.body.classList.remove('drawerR')
 }
 function painel(){
 posicionar(false)
 const o=atual();$('editarLab').hidden=!o
 if(!o)return
 $('rotLab').value=o.rotation.y*180/Math.PI;$('tamLab').value=o.scale.x/o.userData.unidade
 $('altLab').value=o.position.y/o.userData.unidade
 }
 function adicionar(obj,nome,local=false){
 const box=new T.Box3().setFromObject(obj),c=box.getCenter(new T.Vector3()),diag=box.getSize(new T.Vector3()).length()
 if(!Number.isFinite(diag)||diag<=0){liberar(obj);throw Error()}
 obj.position.sub(new T.Vector3(c.x,box.min.y,c.z))
 const g=new T.Group();g.add(obj)
 g.userData.unidade=local?1.7/diag:escala()
 g.scale.setScalar(g.userData.unidade);g.position.set(0,0,3.35)
 raiz.add(g);lista.add(new Option(nome+' · '+(++seq)));lista.selectedIndex=lista.length-1
 painel();modo();posicionar(true);draw()
 }
 for(const b of $('tiposLab').children)b.onclick=()=>adicionar(criar(b.textContent),b.textContent)
 $('importLab').onclick=()=>$('glbLab').click()
 $('glbLab').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 const v=versao
 try{
 const manager=new T.LoadingManager()
 manager.setURLModifier(url=>{if(!/^(blob:|data:)/.test(url))throw Error();return url})
 const {scene}=await new GLTFLoader(manager).parseAsync(await f.arrayBuffer(),'')
 if(v!==versao){liberar(scene);return}
 scene.traverse(o=>{if(o.isLight)o.visible=false})
 adicionar(scene,f.name,true)
 }catch{msg('Use um GLB com geometria e texturas incorporadas.')}
 }
 lista.onchange=painel
 for(const id of ['rotLab','tamLab','altLab'])$(id).oninput=()=>{
 const o=atual();if(!o)return
 o.rotation.y=+$('rotLab').value*Math.PI/180;o.scale.setScalar(o.userData.unidade*+$('tamLab').value)
 o.position.y=o.userData.unidade*+$('altLab').value;draw()
 }
 $('tirarLab').onclick=()=>{
 const o=atual();if(!o)return
 lista.remove(lista.selectedIndex);raiz.remove(o);liberar(o);painel();draw()
 }
 $('moverLab').onclick=()=>{modo();posicionar(!mover)}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mover)posicionar(false)})
 let start
 view.addEventListener('pointerdown',e=>{start=e},true)
 view.addEventListener('pointerup',e=>{
 if(!mover||!start||e.button||Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>5)return
 const rec=view.getBoundingClientRect(),ray=new T.Raycaster(),pt=new T.Vector3()
 ray.setFromCamera({x:(e.clientX-rec.left)*2/rec.width-1,y:1-(e.clientY-rec.top)*2/rec.height},cam)
 if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),pt))return
 e.stopImmediatePropagation()
 const o=atual();o.position.x=pt.x;o.position.z=pt.z;posicionar(false);draw()
 },true)
 return {atualizar(leve){
 $('blocosLab').hidden=pesado()
 raiz.visible=!leve&&!document.body.matches('.review,.inicio')
 if(!raiz.visible&&mover)posicionar(false)
 },limpar(){versao++;posicionar(false);for(const o of raiz.children)liberar(o);raiz.clear();lista.replaceChildren();painel()}}
}

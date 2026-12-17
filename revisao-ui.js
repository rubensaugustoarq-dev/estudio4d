import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {comparar,cores,relatorio} from './revisao.mjs'
import {readIFC} from './bim'

export function revisao(atual,download){
 const $=id=>document.getElementById(id)
 $('json').insertAdjacentHTML('afterend',`<section id="rvEntrada" hidden>
 <h3>Comparar revisões</h3>
 <p>O modelo aberto é a revisão atual. Selecione os IFCs anteriores das mesmas disciplinas e com a mesma origem.</p>
 <button id="rvAbrir">Selecionar revisão anterior</button>
 <input type="file" id="rvArquivo" accept=".ifc" multiple hidden>
 <p role="status" id="rvStatus"></p></section>`)
 document.body.insertAdjacentHTML('beforeend',`<dialog id="rv" aria-labelledby="rvTitulo">
 <div class="line"><strong id="rvTitulo">Revisões IFC</strong><button id="rvCSV">Baixar CSV completo</button><button id="rvFechar">Fechar</button></div>
 <p id="rvNomes"></p><div id="rvFiltros" class="line"></div>
 <div id="rvCena"></div><p id="rvNota"></p>
 <small>Triagem por GlobalId, classe, nome, pavimento e geometria arredondada ao milímetro. Mudanças de origem ou triangulação podem gerar diferenças. Propriedades adicionais não são comparadas.</small></dialog>`)
 const dlg=$('rv'),box=$('rvCena')
 let render
 $('rvFechar').onclick=()=>dlg.close()
 $('rvAbrir').onclick=()=>$('rvArquivo').click()
 $('rvArquivo').onchange=async e=>{
   const files=[...e.target.files], parts=atual()
   e.target.value=''
   if(!files.length||!parts[0]?.ifcClass)return
   let old,controls,observer
   const mats=new Map()
   function limpar(){
     observer?.disconnect()
     controls?.dispose()
     for(const m of mats.values())m.dispose()
     for(const m of old?.children||[]){m.geometry.dispose();m.material.dispose()}
     render?.renderLists.dispose()
     $('rvFiltros').replaceChildren()
     $('rvCSV').onclick=null
     dlg.onclose=null
   }
   document.body.classList.add('busy')
   $('rvStatus').textContent='Lendo revisão anterior…'
   try{
     old=await readIFC(files,false)
     if(parts!==atual())throw Error('O modelo mudou. Repita a comparação.')
     const rows=comparar(old.children,parts)
     const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.01,200)
     scene.background=new T.Color(0xf1f4f7)
     scene.add(new T.HemisphereLight(0xffffff,0xb0bad0,2))
     const light=new T.DirectionalLight(0xffffff,1.6)
     light.position.set(4,8,6);scene.add(light)
     const root=new T.Group(),groups={}
     for(const [key,color] of Object.entries(cores)){
       mats.set(key,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
       groups[key]=new T.Group()
       root.add(groups[key])
     }
     for(const row of rows)for(const src of row.elemento.malhas){
       const mesh=new T.Mesh(src.geometry,mats.get(row.estado))
       mesh.matrixAutoUpdate=false
       mesh.matrix.copy(src.matrix)
       groups[row.estado].add(mesh)
     }
     const bounds=new T.Box3().setFromObject(root),size=bounds.getSize(new T.Vector3()).length()
     if(!Number.isFinite(size)||size<=0)throw Error('Extensão de modelo inválida.')
     root.scale.setScalar(10/size)
     root.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-10/size)
     scene.add(root)
     if(!render){
       render=new T.WebGLRenderer({antialias:true})
       box.append(render.domElement)
     }
     camera.position.set(9,8,12)
     controls=new OrbitControls(camera,render.domElement)
     controls.maxDistance=90
     const draw=()=>render.render(scene,camera)
     controls.addEventListener('change',draw)
     const filtros=$('rvFiltros')
     filtros.replaceChildren()
     for(const [key,color] of Object.entries(cores)){
       const n=rows.filter(r=>r.estado===key).length
       const b=document.createElement('button')
       b.textContent=key+' · '+n
       b.disabled=!n
       b.style.borderLeft='6px solid '+color
       b.setAttribute('aria-pressed','true')
       b.onclick=()=>{const g=groups[key];g.visible=!g.visible;b.setAttribute('aria-pressed',String(g.visible));draw()}
       filtros.append(b)
     }
     const nomes=list=>[...new Set(list.map(x=>x.ifcFile))].join(', ')
     $('rvNomes').textContent=nomes(old.children)+' → '+nomes(parts)
     $('rvNota').textContent=(rows.some(r=>r.old&&r.now)?'':'Atenção! Nenhum GlobalId único em comum. Confira as disciplinas e a exportação. ')+
       'Clique nas categorias para ocultar ou exibir. Removidos usam a geometria anterior. Indeterminados são contados por revisão.'
     $('rvCSV').onclick=()=>download(new Blob([relatorio(rows)],{type:'text/csv;charset=utf-8'}),'revisoes-ifc.csv')
     dlg.onclose=limpar
     dlg.showModal()
     const resize=()=>{
       if(!box.clientWidth||!box.clientHeight)return
       camera.aspect=box.clientWidth/box.clientHeight
       camera.updateProjectionMatrix()
       render.setSize(box.clientWidth,box.clientHeight,false)
       draw()
     }
     observer=new ResizeObserver(resize);observer.observe(box);resize()
     $('rvStatus').textContent=''
   }catch(err){
     if(dlg.open)dlg.close()
     limpar()
     $('rvStatus').textContent='Falha ao comparar. '+err.message
   }finally{document.body.classList.remove('busy')}
 }
}

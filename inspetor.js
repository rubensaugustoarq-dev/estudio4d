import {arvore} from './arvore-ui'
import * as T from 'three'

export function inspetor({canvas,cam,phases,partes,atualizar,ativo,disponivel,medir,aceita}){
 const $=id=>document.getElementById(id)
 $('bim').insertAdjacentHTML('afterbegin',`<section id="inspetor" hidden>
 <h3>Propriedades IFC</h3>
 <p id="insAjuda" role="status">Clique em uma peça no modelo para consultar os dados.</p>
 <div class="line"><button id="insIsolar">Isolar</button><button id="insOcultar">Ocultar</button><button id="insTudo">Mostrar tudo</button></div>
 <div id="insDados"></div></section>`)
 const box=$('insDados'),painel=$('inspetor')
 const ray=new T.Raycaster(),ocultos=new Set()
 let selecionado=null,isolado=null,inicio=null
 const arv=arvore({ocultos,mudar,disponivel,isolado:()=>isolado,liberar:()=>isolado=null})
 function mostrar(o){
   arv.contar()
   selecionado=o?.item??null
   $('insIsolar').disabled=$('insOcultar').disabled=!o
   $('insTudo').disabled=!o&&!ocultos.size&&!isolado
   box.replaceChildren()
   $('insAjuda').textContent=o?(o.ifcName||o.ifcClass):ocultos.size?
     ocultos.size+' elemento(s) oculto(s). Clique em outra peça ou mostre tudo.':
     'Clique em uma peça no modelo para consultar os dados.'
   if(!o)return
   const d=o.dados
   function campo(dest,k,v){
     if(v==null||v==='')return
     const row=document.createElement('div'),label=document.createElement('small'),value=document.createElement('span')
     label.textContent=k
     value.textContent=v
     row.append(label,value);dest.append(row)
   }
   campo(box,'Classe',o.ifcClass)
   campo(box,'Família / tipo',d.tipo)
   campo(box,'Arquivo',o.ifcFile)
   campo(box,'Pavimento / local',o.place)
   campo(box,'GlobalId',o.guid||'Não informado')
   campo(box,'Express ID','#'+d.expressID)
   campo(box,'Identificação',d.tag)
   const etapas=new Set(partes().filter(x=>x.item===o.item).map(x=>phases[x.step]))
   campo(box,'Etapa 4D',[...etapas].join(', '))
   campo(box,'Materiais',[...new Set(d.materiais)].join(', '))
   campo(box,'Unidade de comprimento',d.unidade)
   campo(box,'Largura',d.largura)
   campo(box,'Altura',d.altura)
   let count=0
   for(const g of d.grupos){
     if(!g.campos.length)continue
     const group=document.createElement('details'),title=document.createElement('summary')
     title.textContent=g.nome+' · '+g.campos.length
     group.append(title)
     group.open=!!/Qto_|Quantit/i.test(g.nome)
     for(const [k,v,u] of g.campos)campo(group,k,u?v+' '+u:v)
     box.append(group);count++
   }
   campo(box,'Dados IFC',count?'Valores originais. Confira as unidades no projeto.':'Sem conjuntos de propriedades legíveis.')
   $('bim').scrollTop=0
 }
 function limpar(){
   ocultos.clear();isolado=null;mostrar(null)
 }
 function mudar(o){
   mostrar(o)
   atualizar()
 }
 $('insTudo').onclick=()=>{limpar();atualizar()}
 $('insIsolar').onclick=()=>{isolado=selecionado;arv.contar();atualizar()}
 $('insOcultar').onclick=()=>{
   ocultos.add(selecionado);isolado=null;mudar(null)
 }
 canvas.addEventListener('pointerdown',e=>{
   inicio=e.button===0&&e.isPrimary?[e.clientX,e.clientY]:null
 })
 canvas.addEventListener('pointercancel',()=>inicio=null)
 canvas.addEventListener('pointermove',e=>{
   if(inicio&&Math.hypot(e.clientX-inicio[0],e.clientY-inicio[1])>5)inicio=null
 })
 canvas.addEventListener('pointerup',e=>{
   if(!inicio||!ativo()||painel.hidden||$('bim').hidden)return
   inicio=null
   const b=canvas.getBoundingClientRect()
   cam.updateMatrixWorld()
   ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},cam)
   const hit=ray.intersectObjects(partes().filter(x=>x.visible),false).find(h=>aceita(h.point))
   if(medir(hit,e,b))return
   if(hit)mudar(hit.object)
   else if(!isolado)mudar(null)
 })
 return {
   iniciar(ifc,lista){painel.hidden=!ifc;arv.iniciar(ifc?lista:[]);limpar()},
   limpar,
   visivel:o=>!ocultos.has(o.item)&&(!isolado||o.item===isolado),
   marcado:o=>selecionado!==null&&o.item===selecionado
 }
}

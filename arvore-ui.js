import {indexar,pesquisar,agrupar,aplicar} from './arvore.mjs'
export function arvore({ocultos,mudar,disponivel,isolado,liberar}){
 const $=id=>document.getElementById(id)
 $('inspetor').insertAdjacentHTML('afterend',`<details id="modelosIFC" hidden open>
 <summary>Árvore de modelos</summary>
 <details id="disciplinasIFC"><summary>Definir disciplinas por arquivo</summary><div id="fontesIFC"></div></details>
 <input type="search" id="buscarIFC" aria-label="Pesquisar elementos IFC" placeholder="Arquivo, pavimento, tipo ou GUID">
 <small id="contagemIFC" role="status"></small>
 <div class="line"><button id="isolarBusca">Isolar resultados</button><button id="restaurarIFC">Mostrar tudo</button></div>
 <div id="ramosIFC"></div>
 <small>Os filtros afetam só a vista. Com uma busca ativa, as ações de grupo valem apenas para os resultados.</small></details>`)
 const painel=$('modelosIFC'),ramos=$('ramosIFC'),busca=$('buscarIFC')
 const disciplinas=new Map()
 let lista=[],resultados=[],timer
 const criar=(tag,texto)=>{const e=document.createElement(tag);if(texto!=null)e.textContent=texto;return e}
 const visivel=x=>!ocultos.has(x.id)&&(!isolado()||x.id===isolado())
 function contar(){
   if(painel.hidden)return
   const n=resultados.reduce((s,x)=>s+Number(visivel(x)),0)
   $('contagemIFC').textContent=resultados.length+' de '+lista.length+' elementos · '+n+(n===1?' visível no filtro':' visíveis no filtro')
   $('isolarBusca').disabled=!resultados.length
   $('restaurarIFC').disabled=!ocultos.size&&!isolado()
   for(const el of ramos.querySelectorAll('.ramoIFC')){
     const qtd=el.itens.reduce((s,x)=>s+Number(visivel(x)),0)
     el.querySelector('.qtdIFC').textContent=qtd+'/'+el.itens.length
   }
 }
 function acao(itens,op){
   if(!disponivel())return
   if(isolado())for(const x of lista)if(x.id!==isolado())ocultos.add(x.id)
   liberar()
   aplicar(ocultos,lista,itens,op)
   mudar(null)
 }
 function montar(dest,items,nivel){
   for(const {nome,itens} of agrupar(items,nivel)){
     const node=criar('div'),linha=criar('div'),nomeBtn=criar('button',nome),qtd=criar('small'),menu=criar('select')
     node.className='ramoIFC';node.itens=itens
     linha.className='linhaIFC';qtd.className='qtdIFC'
     nomeBtn.title=nome;nomeBtn.setAttribute('aria-label',nome)
     menu.setAttribute('aria-label','Visibilidade de '+nome)
     for(const [v,t] of [['','Ações'],['isolar','Isolar'],['ocultar','Ocultar'],['mostrar','Exibir']])menu.add(new Option(t,v))
     menu.onchange=()=>{if(menu.value)acao(itens,menu.value);menu.value=''}
     linha.append(nomeBtn,qtd,menu)
     node.append(linha)
     if(nivel<4){
       const sub=criar('div')
       sub.hidden=true;sub.className='subIFC'
       nomeBtn.setAttribute('aria-expanded','false')
       nomeBtn.onclick=()=>{
         if(!sub.childElementCount)montar(sub,itens,nivel+1)
         sub.hidden=!sub.hidden
         nomeBtn.setAttribute('aria-expanded',String(!sub.hidden))
         contar()
       }
       node.append(sub)
     }else nomeBtn.replaceWith(criar('span',nome))
     dest.append(node)
   }
 }
 function filtrar(){
   clearTimeout(timer)
   resultados=pesquisar(lista,busca.value)
   ramos.replaceChildren()
   if(resultados.length)montar(ramos,resultados,disciplinas.size?0:1)
   else ramos.textContent='Nenhum elemento encontrado.'
   contar()
 }
 busca.oninput=()=>{
   clearTimeout(timer)
   $('isolarBusca').disabled=true
   ramos.replaceChildren()
   $('contagemIFC').textContent='Pesquisando…'
   timer=setTimeout(filtrar,140)
 }
 $('isolarBusca').onclick=()=>acao(resultados,'isolar')
 $('restaurarIFC').onclick=()=>{if(disponivel()){liberar();ocultos.clear();mudar(null)}}
 function iniciar(parts){
   clearTimeout(timer)
   disciplinas.clear();busca.value=''
   $('fontesIFC').replaceChildren()
   $('disciplinasIFC').open=false
   painel.hidden=!parts.length
   const arquivos=new Map()
   for(const o of parts)arquivos.set(o.source,o.ifcFile)
   for(const [i,nome] of arquivos){
     const label=criar('label',nome),sel=criar('select')
     for(const d of ['Sem disciplina','Arquitetura','Estrutura','Hidrossanitário','Elétrica','Climatização','Incêndio','Infraestrutura','Outras'])sel.add(new Option(d,d))
     sel.onchange=()=>{disciplinas.set(i,sel.value);lista=indexar(parts,disciplinas);filtrar()}
     label.append(sel);$('fontesIFC').append(label)
   }
   lista=indexar(parts,disciplinas)
   filtrar()
 }
 return {iniciar,contar}
}

import {extrair,resumir,colunas,resumoCSV,detalhesCSV} from './qto.mjs'
export function quantitativos(partes,download){
 const $=id=>document.getElementById(id)
 $('bim').insertAdjacentHTML('afterbegin','<button class="primary" id="abrirQto" hidden>Quantitativos IFC</button>')
 document.body.insertAdjacentHTML('beforeend',`<dialog id="qto" aria-labelledby="tituloQto">
 <div class="line"><strong id="tituloQto">Quantitativos IFC</strong><button id="qResumo">Resumo CSV</button><button id="qDetalhe">Elementos CSV</button><button id="qFechar">Fechar</button></div>
 <p>Modelo completo, incluindo peças ocultas e fora do corte. Cada elemento conta uma vez por arquivo. Os arquivos CSV seguem os filtros abaixo.</p>
 <div class="line"><label>Classe <select id="qClasse"></select></label><label>Agrupar por <select id="qGrupo"></select></label>
 <input id="qBusca" type="search" placeholder="Arquivo, tipo, material ou GUID" aria-label="Pesquisar quantitativos">
 <label><input id="qPend" type="checkbox"> Só pendências</label></div>
 <h3 id="qTotais" role="status"></h3>
 <div id="qLista"></div>
 <p id="qAviso"></p>
 <small>Somente quantidades de instância declaradas no IFC. Campos com unidade ausente, incompatível ou duplicados ficam fora das somas. Materiais compostos permanecem juntos. O CSV de elementos traz uma linha por campo e identifica as pendências.</small>
 </dialog>`)
 const dlg=$('qto'),classe=$('qClasse'),por=$('qGrupo'),busca=$('qBusca'),pend=$('qPend')
 for(const [key,label] of Object.entries(colunas))por.add(new Option(label,key))
 let lista=[],itens=[],grupos=[],timer
 const el=(tag,t)=>{const o=document.createElement(tag);if(t!=null)o.textContent=t;return o}
 const normal=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
 const falta=a=>!a.medidas.length||a.medidas.some(m=>m.erro)
 function render(){
   clearTimeout(timer)
   const termo=normal(busca.value)
   itens=lista.filter(a=>(!classe.value||a.classe===classe.value)&&(!pend.checked||falta(a))&&
     (!termo||normal([a.arquivo,a.classe,a.nome,a.pavimento,a.material,a.tipo,a.guid,'#'+a.id].join(' ')).includes(termo)))
   grupos=resumir(itens,por.value)
   const n=itens.filter(falta).length
   $('qTotais').textContent=itens.length+' elementos · '+grupos.length+(grupos.length===1?' grupo · ':' grupos · ')+n+' com pendência'
   $('qResumo').disabled=$('qDetalhe').disabled=!itens.length
   const listaUI=$('qLista')
   listaUI.replaceChildren()
   listaUI.scrollTop=0
   if(!itens.length){listaUI.textContent='Nenhum elemento para estes filtros.';return}
   let pos=0
   function pagina(){
     const fim=Math.min(pos+100,grupos.length)
     for(;pos<fim;pos++){
       const g=grupos[pos],box=el('div'),title=el('strong',g.classe+(por.value==='classe'?'':' · '+g.grupo))
       box.append(title,el('span',g.qtd+' un. · '+g.pendentes+' com pendência'))
       if(!g.somas.size)box.append(el('small','Sem medidas válidas para somar.'))
       for(const m of g.somas.values()){
         const linha=el('div')
         linha.append(el('span',m.grupo+' / '+m.campo),el('small',m.qtd+' de '+g.qtd+' peças'),el('b',m.total.toLocaleString('pt-BR',{maximumSignificantDigits:12})+' '+m.un))
         box.append(linha)
       }
       listaUI.append(box)
     }
     if(pos<grupos.length){
       const mais=el('button','Mostrar mais grupos')
       mais.onclick=()=>{mais.remove();pagina()}
       listaUI.append(mais)
     }
   }
   pagina()
 }
 $('abrirQto').onclick=()=>{
   lista=extrair(partes())
   classe.replaceChildren(new Option('Todas',''))
   for(const nome of [...new Set(lista.map(a=>a.classe))].sort())classe.add(new Option(nome,nome))
   const guids=new Set(),repetidos=new Set()
   for(const a of lista)if(a.guid){if(guids.has(a.guid))repetidos.add(a.guid);guids.add(a.guid)}
   $('qAviso').textContent=repetidos.size?repetidos.size+' GlobalId(s) repetidos no modelo. Confira se há arquivos sobrepostos antes de usar os totais.':''
   busca.value='';pend.checked=false;por.value='classe'
   render();dlg.showModal()
 }
 for(const input of [classe,por,pend])input.onchange=render
 busca.oninput=()=>{
   clearTimeout(timer)
   $('qResumo').disabled=$('qDetalhe').disabled=true
   timer=setTimeout(render,150)
 }
 $('qFechar').onclick=()=>dlg.close()
 dlg.onclose=()=>{clearTimeout(timer);lista=[];itens=[];grupos=[];$('qLista').replaceChildren()}
 const salvar=(s,n)=>download(new Blob([s],{type:'text/csv;charset=utf-8'}),n)
 $('qResumo').onclick=()=>salvar(resumoCSV(grupos,por.value),'quantitativos-resumo.csv')
 $('qDetalhe').onclick=()=>salvar(detalhesCSV(itens),'quantitativos-elementos.csv')
}

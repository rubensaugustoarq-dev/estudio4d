import {aplicar,preset,dados} from './materiais'
import {operar,decodificar} from './acervo'
const $=id=>document.getElementById(id)
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const termos={
 stone:/\b(concreto|concrete|betao|cimento|cement)\b/,
 wood:/\b(madeira|wood|timber|oak|carvalho|freijo|mdf|compensado|plywood|ipe)\b/,
 plaster:/\b(pintura|paint|painted|tinta|reboco|plaster|stucco|latex)\b/,
 metal:/\b(aluminio|aluminum|aluminium)\b/,
 glass:/\b(vidro|glass|glazing)\b/,
 roof:/\b(aco|steel|galvanizado|galvanized)\b/,
 brick:/\b(tijolo|brick|bricks)\b/,
 tile:/\b(porcelanato|porcelain)\b/
}
function sugestao(s){
 const hits=Object.keys(termos).filter(k=>termos[k].test(normal(s)))
 return hits.length===1?hits[0]:''
}
const chave='estudio4d.ifc.acabamentos.1'
function preferencias(){
 try{return new Map(JSON.parse(localStorage.getItem(chave)||'[]'))}catch{return new Map()}
}
function agrupar(parts){
 const mapa=new Map()
 for(const o of parts){
 const {nomes,origem}=o.acabamento
 const nome=nomes.join(' + ')||'Sem material · '+o.ifcClass
 const id=JSON.stringify([o.source,origem,nomes.length?nomes:o.ifcClass])
 if(!mapa.has(id))mapa.set(id,{nome,origem,arquivo:o.arquivo,nomes,ids:new Set(),pecas:[],classes:new Set()})
 const g=mapa.get(id)
 g.ids.add(o.item);g.pecas.push(o);g.classes.add(o.ifcClass)
 }
 return [...mapa.values()].sort((a,b)=>a.arquivo.localeCompare(b.arquivo)||a.nome.localeCompare(b.nome,'pt-BR'))
}
export function associacoes({partes,pesado,preparar,finalizar}){
 const dlg=document.createElement('dialog');dlg.id='ifcLab';dlg.setAttribute('aria-labelledby','ifcTit')
 dlg.innerHTML=`<div class="ifcTopo"><div><small>ESTÚDIO 4D</small><h2 id="ifcTit">Materiais do IFC</h2></div><button id="ifcFechar" aria-label="Fechar materiais do IFC">×</button></div>
 <p id="ifcResumo"></p>
 <div class="ifcBusca"><input type="search" placeholder="Buscar material, classe ou arquivo" aria-label="Buscar associações" id="ifcFiltro"><button id="ifcLimpar">Manter todos</button></div>
 <div id="ifcGrupos"></div>
 <small id="ifcNota"></small>
 <label><input type="checkbox" id="ifcLembrar"> Lembrar equivalências por nome neste navegador</label>
 <div class="ifcRodape"><b id="ifcQtd" aria-live="polite"></b><button id="ifcUndo">Desfazer último lote</button><button class="primary" id="ifcAplicar">Aplicar selecionados</button></div>`
 document.body.append(dlg)
 $('bim').insertAdjacentHTML('afterbegin','<button class="primary" id="ifcRever" hidden>Revisar materiais IFC</button>')
 $('abrirPBR').insertAdjacentHTML('afterend','<button id="ifcModelo" hidden>Materiais do IFC</button>')
 let preferenciasLocais,grupos=[],anterior=null,opcoes,geracao=0,ocupado=false
 const nota=t=>$('ifcNota').textContent=t
 const habilitar=()=>{
 const ativos=grupos.filter(g=>g.sel.value)
 const n=ativos.reduce((a,g)=>a+g.ids.size,0)
 $('ifcQtd').textContent=n+' '+(n===1?'elemento selecionado':'elementos selecionados')
 $('ifcAplicar').disabled=ocupado||pesado()||!n
 $('ifcUndo').hidden=!anterior
 }
 function listar(){
 geracao++;anterior=null
 const tem=!!partes()?.[0]?.acabamento
 $('ifcRever').hidden=$('ifcModelo').hidden=!tem
 grupos=tem?agrupar(partes()):[]
 $('ifcGrupos').replaceChildren()
 if(tem){
 const n=grupos.reduce((a,g)=>a+(g.nomes.length?g.ids.size:0),0)
 $('ifcRever').textContent='Revisar materiais IFC · '+n+' com material'
 }
 }
 function mostrar(g){
 const row=document.createElement('div'),info=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small'),sel=document.createElement('select')
 g.row=row;g.sel=sel;row.className='ifcLinha'
 const unico=g.nomes.length===1,preferido=unico?preferenciasLocais.get(normal(g.nome)):null
 const salvo=preferido&&opcoes.has(preferido)
 const id=salvo?preferido:unico?sugestao(g.nome):''
 b.textContent=g.nome
 s.textContent=[g.arquivo,g.origem,[...g.classes].join(', '),g.ids.size+(g.ids.size===1?' elemento':' elementos')].join(' · ')
 const tag=document.createElement('small')
 tag.textContent=g.nomes.length>1?'Composto · escolha manual para a peça inteira':salvo?'Preferência local':id?'Sugestão pelo nome':'Sem sugestão'
 info.append(b,s,tag);sel.add(new Option('Manter atual',''))
 for(const [k,p] of opcoes)sel.add(new Option(p.nome,k))
 sel.value=id;sel.disabled=pesado();sel.setAttribute('aria-label','Acabamento para '+g.nome+' em '+g.arquivo)
 const chip=document.createElement('span')
 function atualizar(){chip.style.backgroundColor=opcoes.get(sel.value)?.cor||'transparent';row.classList.toggle('ifcAtiva',!!sel.value)}
 sel.onchange=()=>{atualizar();tag.textContent=sel.value?'Escolha manual':'Manter atual';habilitar()}
 atualizar();row.append(info,chip,sel);$('ifcGrupos').append(row)
 }
 async function abrir(){
 const v=++geracao
 $('ifcFiltro').value='';$('ifcLembrar').checked=false
 $('ifcGrupos').replaceChildren();$('ifcResumo').textContent='Lendo a biblioteca local…'
 $('ifcAplicar').disabled=$('ifcLimpar').disabled=true;$('ifcUndo').hidden=true;$('ifcQtd').textContent='';nota('')
 dlg.showModal()
 opcoes=new Map(Object.keys(dados).map(k=>[k,preset(k)]))
 let locais=[]
 try{locais=await operar('getAll')}catch{}
 if(v!==geracao||!dlg.open)return
 for(const p of locais)opcoes.set(p.uid,p)
 preferenciasLocais=preferencias()
 for(const g of grupos)mostrar(g)
 const total=grupos.reduce((n,g)=>n+g.ids.size,0),sem=grupos.reduce((n,g)=>n+(!g.nomes.length?g.ids.size:0),0)
 $('ifcResumo').textContent=total+' elementos · '+(total-sem)+' com material · '+sem+' sem material'
 $('ifcLimpar').disabled=pesado();$('ifcLembrar').disabled=pesado()
 nota(pesado()?'Modelo acima de 2.000 malhas. Consulta disponível, aplicação desativada.':'Revise as sugestões. O filtro apenas muda a lista visível. A aplicação inclui todos os selecionados e mantém o IFC original.')
 habilitar()
 }
 $('ifcModelo').onclick=$('ifcRever').onclick=abrir
 $('ifcFechar').onclick=()=>dlg.close()
 $('ifcFiltro').oninput=()=>{
 const q=normal($('ifcFiltro').value)
 for(const g of grupos)if(g.row)g.row.hidden=!normal(g.nome+' '+g.arquivo+' '+[...g.classes].join(' ')).includes(q)
 }
 $('ifcLimpar').onclick=()=>{for(const g of grupos){g.sel.value='';g.row.classList.remove('ifcAtiva');g.row.querySelector('span').style.backgroundColor='transparent';g.row.querySelector('small:last-child').textContent='Manter atual'}habilitar()}
 $('ifcAplicar').onclick=async()=>{
 if(ocupado||pesado())return
 const v=geracao,alvos=grupos.filter(g=>g.sel.value).map(g=>[g,opcoes.get(g.sel.value)])
 const memorizar=$('ifcLembrar').checked
 ocupado=true;dlg.inert=true;habilitar()
 try{
 for(const p of new Set(alvos.map(a=>a[1])))for(const [k,f] of Object.entries(p.files||{}))await decodificar(f,k)
 if(v!==geracao||!dlg.open)return
 preparar()
 const backup=[],prefs=preferencias(),novas=new Map()
 let n=0
 try{
 for(const [g,p] of alvos){
 n+=g.ids.size
 if(memorizar&&g.nomes.length===1){
 const k=normal(g.nome),val=p.uid||p.id
 if(k)novas.set(k,novas.has(k)&&novas.get(k)!==val?null:val)
 }
 for(const o of g.pecas){
 backup.push([o,o.material.userData.amostra||null])
 aplicar(o,p)
 }
 }
 }catch(err){for(const [o,p] of backup)aplicar(o,p);throw err}
 anterior=backup
 let aviso=''
 if(novas.size)try{
 for(const [k,val] of novas)if(val)prefs.set(k,val)
 localStorage.setItem(chave,JSON.stringify([...prefs]))
 }catch{aviso=' · Preferências não salvas'}
 dlg.close();finalizar('Acabamentos aplicados em '+n+' elementos'+aviso)
 }catch{nota('Falha ao aplicar. Confira os mapas das amostras locais.')}
 finally{ocupado=false;dlg.inert=false;if(v===geracao)habilitar()}
 }
 $('ifcUndo').onclick=()=>{
 if(!anterior)return
 preparar()
 for(const [o,p] of anterior)aplicar(o,p)
 anterior=null;dlg.close();finalizar('Último lote de acabamentos desfeito.')
 }
 return listar
}

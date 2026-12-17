import * as T from 'three'
import {estados,graus,par,chave,filtro,csv} from './ocorrencias.mjs'
import {pacote,relatorio} from './saidas-bim'
export function central({canvas,cam,modelo,inspecionar,draw,download,invalidar,emFoco}){
 const $=id=>document.getElementById(id)
 $('scan').parentElement.insertAdjacentHTML('beforebegin',`<div id="regrasBIM" hidden>
 <details><summary>Matriz de comparação</summary><div id="paresBIM"></div></details>
 <label>Sobreposição mínima (mm) <input id="minBIM" type="number" min="0" step="any" required value="0"></label>
 <small>Filtro pela menor sobreposição das caixas nos três eixos. Não mede a profundidade da colisão.</small></div>`)
 $('results').insertAdjacentHTML('beforebegin',`<div id="editorBIM" hidden>
 <b id="refBIM"></b><p id="itensBIM"></p>
 <label>Estado <select id="estadoBIM"></select></label><label>Gravidade <select id="grauBIM"></select></label>
 <label>Responsável <input id="pessoaBIM" maxlength="90"></label>
 <label>Observações <textarea id="notaBIM" rows="3" maxlength="1200"></textarea></label>
 <div class="line"><button id="fotoBIM">Capturar vista</button><button id="pngBIM">Baixar PNG</button></div>
 <img hidden alt="Vista da ocorrência" id="previaBIM">
 <small>Dados salvos neste navegador para o mesmo conjunto de arquivos. Capturas ficam apenas na sessão.</small></div>
 <div id="saidasBIM" class="line" hidden><button id="pdfBIM">Relatório PDF</button><button id="bcfBIM">BCF 2.1</button></div>
 <p id="avisoBIM" role="status"></p>`)
 for(const [id,opcoes] of [['estadoBIM',estados],['grauBIM',graus]])for(const x of opcoes)$(id).add(new Option(x,x))
 let arquivos=[],regras=[],lista=[],atual=null,cache=new Map(),storage='',minimo=0,url
 const aviso=t=>$('avisoBIM').textContent=t
 const link=(dados,nome,tipo)=>download(new Blob([dados],{type:tipo}),nome)
 function matriz(){
   const dest=$('paresBIM')
   dest.replaceChildren()
   const sels=[...document.querySelectorAll('#fontesIFC select')]
   const nome=i=>[sels[i]?.value,arquivos[i]].filter(x=>x&&x!=='Sem disciplina').join(' · ')
   for(const p of regras){
     const label=document.createElement('label')
     label.hidden=$('cross').checked&&p.a===p.b
     label.append(p.el,p.a===p.b?' Dentro de '+nome(p.a):' '+nome(p.a)+' × '+nome(p.b))
     dest.append(label)
   }
 }
 $('fontesIFC').addEventListener('change',matriz)
 function iniciar(parts,id){
   arquivos=[];cache=new Map();regras=[]
   for(const o of parts)if(o.ifcFile)arquivos[o.source]=o.ifcFile
   storage='estudio4d.ocorrencias.'+id
   $('regrasBIM').hidden=!arquivos.length
   $('minBIM').value='0'
   for(let a=0;a<arquivos.length;a++)for(let b=a;b<arquivos.length;b++){
     const el=document.createElement('input')
     el.type='checkbox';el.checked=true;el.onchange=invalidar
     regras.push({a,b,el})
   }
   matriz()
 }
 function criterios(){
   if(!$('minBIM').reportValidity())return null
   minimo=Number($('minBIM').value)
   const pares=new Set(regras.filter(p=>p.el.checked&&(!$('cross').checked||p.a!==p.b)).map(p=>par(p.a,p.b)))
   if(!pares.size){aviso('Escolha ao menos um par na matriz.');return null}
   return filtro(pares,minimo,modelo().scale.x)
 }
 $('minBIM').oninput=invalidar
 $('cross').onchange=()=>{matriz();invalidar()}
 function limpar(){
   atual=null;lista=[]
   $('saidasBIM').hidden=$('editorBIM').hidden=true
   $('results').replaceChildren();$('report').disabled=true;$('total').textContent=''
   if(url)URL.revokeObjectURL(url)
   $('previaBIM').removeAttribute('src')
   aviso('')
 }
 function camera(c){
   const pos=modelo().worldToLocal(c.position.clone())
   return {pos,dir:c.getWorldDirection(new T.Vector3()),up:new T.Vector3(0,1,0).applyQuaternion(c.quaternion),fov:c.fov}
 }
 function ler(q){
   const k=chave(q)
   if(cache.has(k))return cache.get(k)
   let r
   try{r=JSON.parse(localStorage.getItem(storage+'|'+k))}catch{}
   if(!r||!estados.includes(r.estado)||!graus.includes(r.grau)||![r.id,r.vista].every(v=>/^[0-9a-f-]{36}$/.test(v)))
     r={id:crypto.randomUUID(),vista:crypto.randomUUID(),data:new Date().toISOString(),estado:estados[0],grau:graus[0],responsavel:'',nota:''}
   const c=cam.clone()
   c.position.copy(q.center).addScaledVector(new T.Vector3(.75,.55,1),Math.max(.2,q.size*3))
   c.lookAt(q.center)
   const d={registro:r,camera:camera(c)}
   cache.set(k,d)
   return d
 }
 const campos={estadoBIM:'estado',grauBIM:'grau',pessoaBIM:'responsavel',notaBIM:'nota'}
 function rotulo(q){
   q.btn.textContent=q.num+' · '+q.registro.estado+' · '+q.a.name+' × '+q.b.name
 }
 function salvar(q){
   try{localStorage.setItem(storage+'|'+chave(q),JSON.stringify(q.registro))}
   catch{aviso('Não foi possível salvar no navegador. Exporte os registros antes de sair.')}
 }
 for(const [id,k] of Object.entries(campos))$(id).oninput=()=>{
   if(!atual)return
   atual.registro[k]=$(id).value
   rotulo(atual);salvar(atual)
 }
 function previa(q){
   if(url)URL.revokeObjectURL(url)
   $('previaBIM').hidden=$('pngBIM').disabled=!q.foto
   if(q.foto){
     url=URL.createObjectURL(new Blob([q.foto],{type:'image/png'}))
     $('previaBIM').src=url
   }
 }
 function abrir(q){
   atual=q;aviso('')
   inspecionar(q,q.num-1,q.btn)
   $('editorBIM').hidden=false
   $('refBIM').textContent='Ocorrência '+q.num+' · '+q.mm.toLocaleString('pt-BR',{maximumFractionDigits:3})+' mm nas caixas'
   $('itensBIM').textContent=q.a.name+' × '+q.b.name
   for(const [id,k] of Object.entries(campos))$(id).value=q.registro[k]
   previa(q)
 }
 function mostrar(pares){
   lista=pares
   $('total').textContent=lista.length===1?'1 possível interferência':lista.length+' possíveis interferências'
   lista.forEach((q,i)=>{
     Object.assign(q,ler(q),{num:i+1,btn:document.createElement('button')})
     q.btn.onclick=()=>abrir(q)
     rotulo(q);salvar(q);$('results').append(q.btn)
   })
   $('report').disabled=$('saidasBIM').hidden=!lista.length
   if(lista.length)abrir(lista[0])
 }
 $('fotoBIM').onclick=async()=>{
   const q=atual,colecao=cache
   if(!q)return
   if(!emFoco(q))abrir(q)
   draw()
   const c=camera(cam),tmp=document.createElement('canvas')
   tmp.width=Math.min(1280,canvas.width);tmp.height=Math.round(tmp.width*canvas.height/canvas.width)
   tmp.getContext('2d').drawImage(canvas,0,0,tmp.width,tmp.height)
   const blob=await new Promise(ok=>tmp.toBlob(ok,'image/png'))
   if(!blob)return aviso('Falha na captura.')
   const foto=new Uint8Array(await blob.arrayBuffer())
   Object.assign(q,{foto,camera:c})
   Object.assign(colecao.get(chave(q))||{},{foto,camera:c})
   if(q===atual)previa(q)
 }
 $('pngBIM').onclick=()=>link(atual.foto,'ocorrencia-'+atual.num+'.png','image/png')
 $('report').onclick=()=>link(csv(lista,minimo),'revisao.csv','text/csv;charset=utf-8')
 for(const [id,gerar,nome,tipo] of [['bcfBIM',pacote,'interferencias.bcfzip','application/zip'],['pdfBIM',relatorio,'interferencias.pdf','application/pdf']]){
   $(id).onclick=async()=>{
     $(id).disabled=true
     try{
       const snapshot=lista.map(q=>({...q,registro:{...q.registro}}))
       link(await gerar(snapshot,minimo),nome,tipo)
     }catch(e){console.error(e);aviso('Falha ao gerar '+nome)}
     finally{$(id).disabled=false}
   }
 }
 return {iniciar,limpar,criterios,mostrar}
}

export function grafite(app){
 const $=id=>document.getElementById(id),q=s=>document.querySelector(s),body=document.body
 const icon=d=>'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
 const eye=icon('M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0')
 const left=icon('M3 4h18v16H3zM9 4v16'),right=icon('M3 4h18v16H3zM15 4v16')
 const nav=$('trilho');nav.id='topo'
 const name=document.createElement('strong');name.textContent='Estúdio 4D'
 q('.logo').after(name,$('title'))
 for(const [id,t] of Object.entries({home:'Modelo',openPlan:'Planejar',review:'Coordenar',openAthis:'Pranchas'}))$(id).append(t)
 nav.insertAdjacentHTML('beforeend','<button id="apresentar">'+icon('M3 4h18v13H3zM9 21h6M12 17v4M10 8l5 3-5 3z')+'Apresentar</button>')
 nav.append($('openAthis'),$('tema'))
 for(const b of nav.querySelectorAll('[aria-label]'))b.title=b.getAttribute('aria-label')
 const menu=$('menu')
 menu.insertAdjacentHTML('beforebegin',`<aside id="browser4"><div class="cap">Navegador<button id="fl" aria-label="Recolher navegador">«</button></div>
 <input type="search" id="busca" placeholder="Buscar elemento…" aria-label="Buscar elemento">
 <div id="tree4"></div><button id="todos" hidden>Mostrar todos</button><small id="quant"></small></aside>`)
 $('browser4').append(q('header'))
 $('importar').tabIndex=0
 $('importar').onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();$('file').click()}}
 for(const [id,label] of Object.entries({grade:'Iluminação',route:'Trajetória da câmera',sec:'Duração em segundos',quality:'Resolução de exportação'}))$(id).setAttribute('aria-label',label)
 $('panel').insertAdjacentHTML('beforebegin','<div class="cap"><span id="capTitle">Propriedades</span><button id="fr" aria-label="Recolher propriedades">»</button></div>')
 $('panel').firstElementChild.remove()
 $('panel').insertAdjacentHTML('afterbegin',`<div id="info4">
 <small id="classe4"></small><h2 id="nome4"></h2><div class="line"><button id="solo">Isolar</button><button id="hide4">Ocultar</button></div>
 <label for="fase4">Etapa de entrada</label><select id="fase4"></select><small id="meta4"></small></div>`)
 app.phases.forEach(t=>$('fase4').add(new Option(t)))
 $('panel').querySelector('h3').id='camera4'
 q('section').insertAdjacentHTML('afterbegin',`<div id="bar4"><button id="tl" title="Navegador" aria-label="Navegador">${left}</button><button id="tr" title="Propriedades" aria-label="Propriedades">${right}</button></div>`)
 $('tr').before($('modo'))
 $('tools').prepend($('reset'))
 body.insertAdjacentHTML('beforeend','<footer id="timeline"><div id="steps4"></div></footer>')
 $('timeline').prepend(q('.barra'));$('time').after($('ledger'))
 $('play').insertAdjacentHTML('afterbegin',icon('M6 4l13 8-13 8z'))
 $('browser4').querySelector('header').prepend($('badge'))
 const small=matchMedia('(max-width:980px)')
 function toggle(side,show){
 if(expandido)ampliar(false)
 const c=small.matches?'drawer':'closed',op=side==='L'?'R':'L'
 if(small.matches)body.classList.remove('drawer'+op)
 body.classList.toggle(c+side,show===undefined?!body.classList.contains(c+side):small.matches?show:!show)
 }
 for(const side of ['L','R']){
 $('t'+side.toLowerCase()).onclick=()=>toggle(side)
 $('f'+side.toLowerCase()).onclick=()=>toggle(side,false)
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape')body.classList.remove('drawerL','drawerR')})
 $('apresentar').onclick=()=>{
 if(body.matches('.inicio,.review'))$('home').click()
 toggle('R',true);$('camera4').scrollIntoView({block:'start'});$('route').focus()
 }
 const mode=()=>{
 const review=body.matches('.review')
 $('capTitle').textContent=review?'Coordenação BIM':'Propriedades'
 if(review!==prev){prev=review;if(review)toggle('R',true)}
 }
 let prev=false
 new MutationObserver(mode).observe(body,{attributes:true,attributeFilter:['class']})
 $('review').addEventListener('click',()=>toggle('R',true))
 const cores=['#85858b','#b78a44','#69916b','#bf7254','#378b88','#9074b5','#ba6786']
 let atual,solo,isolados,ocultos=new Set(),n=6
 // A moldura pertence à interface, fora do canvas exportado.
 $('view').insertAdjacentHTML('afterend','<div id="moldura" hidden aria-hidden="true"></div>')
 $('meta4').insertAdjacentHTML('afterend','<button id="irEtapa" hidden></button>')
 $('busca').insertAdjacentHTML('afterend','<div id="resultado4" role="status" hidden></div>')
 $('bar4').insertAdjacentHTML('beforeend','<button id="foco4" aria-pressed="false" title="Ampliar área do modelo (F)" aria-label="Ampliar área do modelo">'+icon('M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15')+'</button>')
 $('time').insertAdjacentHTML('beforebegin','<span id="agora4"></span>')
 let pontos=[],expandido=false,antes=[]
 function marcar(){
 const alvo=$('moldura')
 alvo.hidden=true
 if(!pontos.length||!atual?.itens[0].visible||body.matches('.busy,.review,.inicio'))return
 const pp=pontos.map(app.projetar)
 if(pp.some(p=>!Number.isFinite(p.x+p.y+p.z)||Math.abs(p.z)>1))return
 const x=pp.map(p=>(1+p.x)*50),y=pp.map(p=>(1-p.y)*50)
 const l=Math.min(...x),r=Math.max(...x),t=Math.min(...y),b=Math.max(...y)
 if(r<0||l>100||b<0||t>100)return
 Object.assign(alvo.style,{left:l+'%',top:t+'%',width:(r-l)+'%',height:(b-t)+'%'})
 alvo.hidden=false
 }
 function aviso(){
 const k=atual?.sel.selectedIndex||0
 $('irEtapa').hidden=k<=n
 $('irEtapa').textContent='Ver na etapa '+app.phases[k]+' →'
 }
 $('irEtapa').onclick=()=>$('steps4').children[atual.sel.selectedIndex-1]?.click()
 function ampliar(valor){
 if(valor===expandido)return
 if(valor)antes=['L','R'].map(s=>!body.classList.contains('closed'+s))
 expandido=valor
 if(!small.matches)['L','R'].forEach((s,i)=>body.classList.toggle('closed'+s,valor||!antes[i]))
 body.classList.toggle('ampliado',valor)
 const btn=$('foco4')
 btn.setAttribute('aria-pressed',String(valor))
 btn.title=valor?'Restaurar painéis (Esc)':'Ampliar área do modelo (F)'
 btn.setAttribute('aria-label',valor?'Restaurar painéis':'Ampliar área do modelo')
 }
 $('foco4').onclick=()=>ampliar(!expandido)
 small.addEventListener('change',()=>{
 if(expandido){ampliar(false);['L','R'].forEach((s,i)=>body.classList.toggle('closed'+s,!antes[i]))}
 body.classList.remove('drawerL','drawerR')
 })
 document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||body.matches('.busy,.inicio')||q('dialog[open]'))return
 if(e.key==='Escape'){ampliar(false);pontos=[];marcar();return}
 if(e.target.closest('input,select,textarea,[contenteditable]'))return
 if(e.key.toLowerCase()==='f'&&!small.matches)ampliar(!expandido)
 if(e.key==='/'){e.preventDefault();toggle('L',true);$('busca').focus();$('busca').select()}
 })
 $('inicio').addEventListener('click',()=>ampliar(false))
 const visivel=o=>!ocultos.has(o)&&(!isolados||isolados.has(o))
 const oculto=l=>ocultos.has(l.itens[0])
 function atualizar(){
 if(!atual)return
 $('todos').hidden=!solo&&!ocultos.size
 $('solo').textContent=solo===atual?'Sair do isolamento':'Isolar'
 $('hide4').textContent=oculto(atual)?'Mostrar':'Ocultar'
 for(const l of app.linhas){
 if(!l.node)continue
 l.node.classList.toggle('off',!visivel(l.itens[0]))
 l.eye.title=oculto(l)?'Mostrar':'Ocultar'
 l.eye.setAttribute('aria-label',l.eye.title+' '+l.nome)
 }
 }
 function limpar(){pontos=[];marcar();solo=isolados=null;ocultos.clear();atualizar()}
 function esconder(l){
 if(body.matches('.review'))$('home').click()
 const esconder=!oculto(l)
 if(solo){solo=isolados=null}
 l.itens.forEach(o=>esconder?ocultos.add(o):ocultos.delete(o))
 atualizar();app.redesenhar()
 }
 $('todos').onclick=()=>{limpar();app.redesenhar()}
 $('solo').onclick=()=>{
 if(solo===atual)solo=isolados=null
 else{solo=atual;isolados=new Set(atual.itens);atual.itens.forEach(o=>ocultos.delete(o))}
 atualizar();app.redesenhar()
 }
 $('hide4').onclick=()=>esconder(atual)
 $('fase4').onchange=()=>{
 atual.sel.selectedIndex=$('fase4').selectedIndex;atual.sel.onchange()
 atual.node.style.setProperty('--dot',cores[atual.sel.selectedIndex]);detalhes(atual)
 }
 function detalhes(l,abrir=false){
 if(abrir&&body.matches('.review'))$('home').click()
 atual?.node.classList.remove('chosen');atual=l;l.node.classList.add('chosen')
 const o=l.itens[0]
 $('classe4').textContent=o.ifcClass||l.grupo
 $('nome4').textContent=l.nome
 $('meta4').textContent=[l.row.title,o.place,l.itens.length+' '+(l.itens.length===1?'malha':'malhas'),l.itens.length===1?o.guid:''].filter(Boolean).join(' · ')
 $('fase4').selectedIndex=l.sel.selectedIndex
 $('solo').textContent=solo===l?'Sair do isolamento':'Isolar'
 $('hide4').textContent=oculto(l)?'Mostrar':'Ocultar'
 if(abrir)pontos=app.limites(l.itens)
 aviso();marcar()
 if(abrir){toggle('R',true);$('panel').scrollTop=0}
 }
 function grupo(o){
 if(!app.demo)return o.place||o.ifcClass||'Elementos'
 return /^Pilar|^Piso/.test(o.name)?'Estrutura':/^Friso|^Ripado|^Caixilho|^Vidro/.test(o.name)?'Detalhes':'Arquitetura'
 }
 function listar(){
 pontos=[];$('resultado4').hidden=true;atual=null;$('busca').value='';$('tree4').replaceChildren()
 const groups=new Map()
 for(const l of app.linhas){
 l.nome=l.row.firstChild.textContent;l.grupo=grupo(l.itens[0])
 if(!groups.has(l.grupo)){
 const d=document.createElement('details'),s=document.createElement('summary')
 s.textContent=l.grupo;d.append(s);d.open=l.grupo!=='Detalhes'&&groups.size<8;groups.set(l.grupo,d)
 }
 const node=l.node=document.createElement('div');node.className='leaf'
 node.style.setProperty('--dot',cores[l.sel.selectedIndex])
 const b=document.createElement('button');b.textContent=b.title=l.nome;b.onclick=()=>detalhes(l,true)
 const e=l.eye=document.createElement('button');e.innerHTML=eye;e.onclick=()=>esconder(l)
 node.append(b,e);groups.get(l.grupo).append(node)
 }
 if(app.demo)$('tree4').append(groups.get('Arquitetura'))
 for(const d of groups.values())if(!d.parentNode)$('tree4').append(d)
 $('quant').textContent=$('count').textContent.split(' · ')[0]
 $('badge').textContent=app.demo?'Sequência ilustrativa':'Modelo importado'
 detalhes(app.linhas.find(l=>l.grupo==='Arquitetura')||app.linhas[0]);atualizar()
 }
 const normal=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 $('busca').oninput=()=>{
 const txt=normal($('busca').value.trim())
 for(const l of app.linhas)l.node.hidden=!normal(l.nome+' '+l.grupo).includes(txt)
 const qtd=$('tree4').querySelectorAll('.leaf:not([hidden])').length
 $('resultado4').hidden=!txt
 $('resultado4').textContent=qtd?(qtd===1?'1 resultado':qtd+' resultados'):'Nenhum elemento encontrado'
 for(const d of $('tree4').children){d.hidden=!d.querySelector('.leaf:not([hidden])');if(txt)d.open=true}
 }
 let down
 $('view').addEventListener('pointerdown',e=>{down=e})
 $('view').addEventListener('pointerup',e=>{
 if(!down||e.button||body.matches('.busy,.review')||Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>4)return
 const l=app.selecionar(e.clientX,e.clientY)
 if(!l){pontos=[];marcar()}
 if(l){$('busca').value='';$('busca').oninput();l.node.parentNode.open=true;l.node.scrollIntoView({block:'nearest'});detalhes(l,true)}
 })
 app.phases.slice(1).forEach((nome,i)=>{
 const b=document.createElement('button');b.style.setProperty('--dot',cores[i+1])
 b.innerHTML='<small>0'+(i+1)+'</small>'+nome
 b.onclick=()=>{
 if(body.matches('.review'))$('home').click()
 const p=app.projectPlan.serialize(),dias=p.values.map(v=>p.active?Math.max(1,Math.round(+v[0]||1)):1)
 const soma=a=>a.reduce((x,y)=>x+y,0)
 $('complete').checked=false
 $('time').value=Math.round(1000*(soma(dias.slice(0,i))+dias[i]/2)/soma(dias))
 $('time').oninput()
 }
 $('steps4').append(b)
 })
 function etapa(k){if(n===k&&$('steps4').children[k-1].hasAttribute('aria-current'))return;if(n)$('steps4').children[n-1].removeAttribute('aria-current');n=k;aviso();$('agora4').textContent='0'+n+' / 06  ·  '+app.phases[n];$('steps4').children[k-1].setAttribute('aria-current','step')}
 return {alvo:()=>atual,marcar,listar,limpar,etapa,visivel,filtrar:parts=>solo||ocultos.size?parts.filter(visivel):parts}
}

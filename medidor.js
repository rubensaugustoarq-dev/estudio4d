import {Vector3} from 'three'
import {deslocamento,superficie,formatar} from './metrica.mjs'
export function medidor({canvas,cam,escala,disponivel,aceita}){
 const $=id=>document.getElementById(id)
 $('bim').insertAdjacentHTML('afterbegin',`<div id="medidor" hidden>
 <h3>Medição 3D</h3>
 <div class="line"><select id="medModo" aria-label="Ferramenta de medição">
 <option value="">Inspecionar</option><option value="dist">Distância</option><option value="area">Área plana</option></select>
 <select id="medUn" aria-label="Unidade de medida"><option>m</option><option>cm</option><option>mm</option></select></div>
 <div id="medPainel" hidden>
 <label><input type="checkbox" checked id="medSnap"> Capturar vértices</label>
 <p id="medAviso" role="status"></p><div id="medResultado"></div>
 <div class="line"><button id="medVoltar">Desfazer ponto</button><button id="medLimpar">Limpar</button><button id="medFim">Sair</button></div>
 <small>Medidas temporárias no modelo. Z é vertical. Arraste para girar.</small></div></div>`)
 const modo=$('medModo'),un=$('medUn'),snap=$('medSnap'),aviso=$('medAviso'),resultado=$('medResultado')
 const ns='http://www.w3.org/2000/svg'
 const svg=document.createElementNS(ns,'svg')
 svg.id='cotasIFC';svg.setAttribute('aria-hidden','true');canvas.after(svg)
 const pontos=[]
 let rotulo=''
 function projetar(v){
   const p=v.clone().project(cam)
   return [(1+p.x)*canvas.clientWidth/2,(1-p.y)*canvas.clientHeight/2,p.z]
 }
 function elemento(tag,attrs){
   const e=document.createElementNS(ns,tag)
   for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v)
   svg.append(e)
   return e
 }
 function desenhar(){
   if(!pontos.length)return
   svg.replaceChildren()
   const tela=pontos.map(projetar)
   if(tela.some(p=>Math.abs(p[2])>1))return
   const fechado=modo.value==='area'&&!!rotulo
   elemento(fechado?'polygon':'polyline',{points:tela.map(([x,y])=>x+','+y).join(' '),
     fill:fechado?'#007bee26':'none',stroke:'#0072d6','stroke-width':2})
   for(const [cx,cy] of tela)elemento('circle',{cx,cy,r:4,fill:'#0067cb',stroke:'white','stroke-width':1.5})
   if(rotulo){
     const media=i=>tela.reduce((s,p)=>s+p[i],0)/tela.length
     elemento('text',{x:media(0),y:media(1)-10,'text-anchor':'middle'}).textContent=rotulo
   }
 }
 function atualizar(){
   const area=modo.value==='area',n=pontos.length
   const fmt=(x,a=false)=>formatar(x,un.value,a)
   rotulo='';resultado.textContent=''
   $('medVoltar').disabled=$('medLimpar').disabled=!n
   aviso.textContent=(area?'Marque o contorno em ordem. Fechamento automático. ':n===2?'Clique para iniciar outra medida. ':'Marque dois pontos. ')+
     (snap.checked?'Clique perto de um vértice. ':'Clique na superfície. ')+n+' ponto(s).'
   try{
     if(n>=3&&area){
       const r=superficie(pontos,escala())
       rotulo=fmt(r.area,true)
       resultado.textContent='Área '+rotulo+'\nPerímetro '+fmt(r.perimetro)
     }else if(n===2&&!area){
       const d=deslocamento(pontos[0],pontos[1],escala())
       rotulo=fmt(d.total)
       resultado.textContent='Distância '+rotulo+'\nHorizontal '+fmt(d.horizontal)+' · Vertical '+fmt(d.vertical)+
        '\nΔX '+fmt(d.x)+' · ΔY '+fmt(d.y)+' · ΔZ '+fmt(d.z)
     }
   }catch(err){aviso.textContent=err.message}
   svg.replaceChildren();desenhar()
 }
 function limpar(){pontos.length=0;atualizar()}
 function sair(){
   modo.value='';$('medPainel').hidden=true;canvas.classList.remove('medindo');limpar()
 }
 modo.onchange=()=>{
   if(!modo.value||!disponivel())return sair()
   $('medPainel').hidden=false;canvas.classList.add('medindo');limpar()
 }
 $('medFim').onclick=sair
 $('medLimpar').onclick=limpar
 $('medVoltar').onclick=()=>{pontos.pop();atualizar()}
 un.onchange=snap.onchange=atualizar
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modo.value&&!document.querySelector('dialog[open]'))sair()})
 new ResizeObserver(desenhar).observe(canvas)
 function clicar(hit,e,b){
   if(!modo.value)return false
   if(!hit){aviso.textContent='Clique sobre uma peça visível.';return true}
   let ponto=hit.point.clone()
   if(snap.checked){
     let melhor=14,alvo=null
     for(const i of [hit.face.a,hit.face.b,hit.face.c]){
       const v=new Vector3().fromBufferAttribute(hit.object.geometry.attributes.position,i).applyMatrix4(hit.object.matrixWorld)
       const [x,y,z]=projetar(v),d=Math.hypot(x-e.clientX+b.left,y-e.clientY+b.top)
       if(aceita(v)&&Math.abs(z)<=1&&d<melhor){melhor=d;alvo=v}
     }
     if(!alvo){aviso.textContent='Aproxime o clique de um vértice ou desative a captura.';return true}
     ponto=alvo
   }
   if(modo.value==='dist'&&pontos.length===2)pontos.length=0
   if(pontos.some(p=>p.distanceTo(ponto)/escala()<1e-7)){
     aviso.textContent='Ponto já marcado. O contorno fecha automaticamente.';return true
   }
   pontos.push(ponto);atualizar()
   return true
 }
 return {clicar,desenhar,sair,limpar,ativo:()=>!!modo.value,iniciar(ifc){sair();$('medidor').hidden=!ifc}}
}

import {Plane,Vector3} from 'three'
import {completo,ajustar,inverter,limites,contem} from './limites.mjs'

export function caixaCorte({renderer,bloco,draw,preparar}){
 const $=id=>document.getElementById(id)
 $('bim').insertAdjacentHTML('afterbegin',`<details id="caixaIFC" hidden>
 <summary>Caixa de corte <small id="corteEstado"></small></summary>
 <div class="line"><button id="corteMeio">Horizontal a 50%</button><button id="corteReset">Restaurar</button></div>
 <div id="corteEixos"></div>
 <small>Limites em metros a partir da extremidade inferior de cada eixo local. Z é vertical. Para inverter, mova só um limite do eixo. O corte afeta apenas a vista.</small>
 </details>`)
 let box,escala,faixas=completo(),recorte=null
 const linhas=[]
 function pintar(){
   let ativo=false
   const planos=[]
   const lim=limites(box,faixas)
   for(const k of ['x','y','z']){
     const n=new Vector3();n[k]=1
     if(Number.isFinite(lim.min[k]))planos.push(new Plane(n.clone(),-lim.min[k]))
     if(Number.isFinite(lim.max[k]))planos.push(new Plane(n.clone().negate(),lim.max[k]))
   }
   ativo=planos.length>0
   recorte=ativo?lim:null
   renderer.clippingPlanes=planos
   bloco.cortar(recorte)
   renderer.shadowMap.enabled=!ativo
   $('corteEstado').textContent=ativo?'Ativa':''
   $('corteReset').disabled=!ativo
   for(const {e,k,inputs,out,flip} of linhas){
     const ext=(box.max[k]-box.min[k])/escala
     const par=faixas[e]
     const fmt=v=>(ext*v/1000).toLocaleString('pt-BR',{maximumFractionDigits:3})+' m'
     out.textContent=par.map(fmt).join(' – ')
     inputs.forEach((el,i)=>{
       el.value=par[i];el.disabled=ext<1e-8
       el.setAttribute('aria-valuetext',fmt(par[i]))
     })
     flip.disabled=!inverter(par)
   }
   $('corteMeio').disabled=box.max.y-box.min.y<1e-8
 }
 function alterar(fn){
   if(!preparar())return pintar()
   fn();pintar();draw()
 }
 for(const [e,k] of [['X','x'],['Y','z'],['Z','y']]){
   const linha=document.createElement('div')
   linha.innerHTML='<div class="line"><b>'+e+'</b><output></output><button>Inverter</button></div>'
   const flip=linha.querySelector('button'),out=linha.querySelector('output')
   flip.setAttribute('aria-label','Inverter corte '+e)
   flip.onclick=()=>alterar(()=>{faixas[e]=inverter(faixas[e])||faixas[e]})
   const inputs=['Mín.','Máx.'].map((nome,i)=>{
     const label=document.createElement('label'),el=document.createElement('input')
     label.textContent=nome
     el.type='range';el.min=0;el.max=1000;el.step=1;el.id='corte'+e+i
     el.setAttribute('aria-label',e+(i?' máximo':' mínimo'))
     el.oninput=()=>alterar(()=>{faixas[e]=ajustar(faixas[e],i,Number(el.value))})
     label.append(el);linha.append(label)
     return el
   })
   linhas.push({e,k,inputs,out,flip})
   $('corteEixos').append(linha)
 }
 $('corteMeio').onclick=()=>alterar(()=>{faixas.Z=[0,500]})
 $('corteReset').onclick=()=>alterar(()=>{faixas=completo()})
 function limpar(){
   if(!recorte)return
   faixas=completo();pintar()
 }
 return {
   iniciar(ifc,b,s){
     $('caixaIFC').hidden=!ifc
     $('caixaIFC').open=false
     box=b;escala=s;faixas=completo();pintar()
   },
   limpar,
   aceita:p=>contem(recorte,p),
   ativo:()=>!!recorte
 }
}

// a camera gira devagar em volta do modelo quando ninguem esta mexendo.
// ao mexer o mouse ela volta ao enquadramento que estava; se a pessoa pega a cena, fica onde esta.
export function giro(ctrl,tela,pode){
 const ESPERA=4000,VOLTA=48,cam=ctrl.object,marca=cam.position.clone()
 let ultimo=performance.now(),vel=0,antes=0,soma=0
 const toque=()=>{ultimo=performance.now();vel=0}
 for(const e of ['pointermove','pointerdown','wheel','keydown','input'])addEventListener(e,toque,{capture:true,passive:true})
 for(const e of ['pointerdown','wheel'])tela.addEventListener(e,()=>{soma=0},{capture:true,passive:true})
 const calmo=matchMedia('(prefers-reduced-motion:reduce)')
 function rodar(a){
 const p=cam.position,c=ctrl.target,x=p.x-c.x,z=p.z-c.z
 p.x=c.x+x*Math.cos(a)+z*Math.sin(a);p.z=c.z-x*Math.sin(a)+z*Math.cos(a)
 soma=Math.atan2(Math.sin(soma+a),Math.cos(soma+a))
 ctrl.update();marca.copy(p)
 }
 function voltar(){if(soma&&marca.distanceTo(cam.position)<1e-4)rodar(-soma);soma=0}
 // marcar vista e foto usam sempre o enquadramento da pessoa
 for(const id of ['start','end','still'])document.getElementById(id).addEventListener('click',voltar,true)
 function passo(t){
 requestAnimationFrame(passo)
 const dt=Math.min(.05,(t-antes)/1000||0);antes=t
 if(soma&&marca.distanceTo(cam.position)>1e-4)soma=0
 if(calmo.matches||document.hidden||!pode()){toque();if(soma)voltar();return}
 if(t-ultimo<ESPERA){if(soma)Math.abs(soma)<.004?voltar():rodar(-soma*Math.min(1,dt*7));return}
 vel=Math.min(1,vel+dt*.5);rodar(dt*vel*2*Math.PI/VOLTA)
 }
 requestAnimationFrame(passo)
}

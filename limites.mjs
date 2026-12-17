// Os limites são frações da extensão de cada eixo local, em milésimos.
export const eixos=['X','Y','Z']
export const completo=()=>({X:[0,1000],Y:[0,1000],Z:[0,1000]})
export function ajustar(par,lado,valor){
 const v=Math.max(0,Math.min(1000,Math.round(valor)))
 return lado===0?[Math.min(v,par[1]-1),par[1]]:[par[0],Math.max(v,par[0]+1)]
}
export function inverter([a,b]){
 if(a===0&&b<1000)return [b,1000]
 if(b===1000&&a>0)return [0,a]
 return null
}
export function limites(box,faixas){
 // IFC (X, Y, Z) corresponde a (x, -z, y) na cena.
 const min={},max={}
 for(const [e,k] of [['X','x'],['Y','z'],['Z','y']]){
   const [a,b]=faixas[e]
   const lo=box.min[k],d=(box.max[k]-lo)/1000
   const [u,v]=e==='Y'?[1000-b,1000-a]:[a,b]
   min[k]=u===0?-Infinity:lo+u*d
   max[k]=v===1000?Infinity:lo+v*d
 }
 return {min,max}
}
export function contem(box,p){
 return !box||['x','y','z'].every(k=>p[k]>=box.min[k]-1e-7&&p[k]<=box.max[k]+1e-7)
}
